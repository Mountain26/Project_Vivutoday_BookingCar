const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const mongoose = require("mongoose");
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const {
  Schedule,
  SeatMap,
  Ticket,
  Payment,
  Order,
  PaymentProvider,
  Station,
  Company,
  Vehicle,
  Route,
} = require("../models/collections");
const {
  createBooking,
  transitionTicket,
  releaseExpiredHolds,
} = require("../services/booking");
let replica;
let httpServer;
let baseUrl;
before(
  async () => {
    replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    await mongoose.connect(replica.getUri());
    await Promise.all([
      Schedule.init(),
      SeatMap.init(),
      Ticket.init(),
      Payment.init(),
      Order.init(),
      PaymentProvider.init(),
    ]);
    const { server } = require("../index");
    httpServer = server.listen(0, "127.0.0.1");
    await new Promise((resolve) => httpServer.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
  },
  { timeout: 180000 },
);
after(async () => {
  if (httpServer) await new Promise((resolve) => httpServer.close(resolve));
  await mongoose.disconnect();
  if (replica) await replica.stop();
});
beforeEach(async () => {
  for (const model of [
    Schedule,
    SeatMap,
    Ticket,
    Payment,
    Order,
    PaymentProvider,
    Station,
    Company,
    Vehicle,
    Route,
  ])
    await model.deleteMany({});
  await Schedule.create({
    id: "trip",
    date: "2099-01-01",
    departureTime: "08:00",
    standardPrice: 200000,
    vipPrice: 300000,
    status: "active",
  });
  await SeatMap.create({
    id: "map",
    scheduleId: "trip",
    seatCatalog: ["A1", "A2", "A3", "A4"].map((id) => ({
      id,
      label: id,
      type: "normal",
      status: "available",
    })),
  });
  await PaymentProvider.create({
    id: "bank",
    name: "Bank",
    code: "bank",
    isActive: true,
  });
});
const input = (seatIds = ["A1"]) => ({
  scheduleId: "trip",
  seatIds,
  passengerInfo: {
    fullName: "Nguyễn Văn An",
    phone: "0901234567",
    email: "an@example.com",
  },
  paymentMethodId: "bank",
  totalAmount: seatIds.length * 200000,
});

test("twenty simultaneous requests for one seat produce one complete booking", async () => {
  const results = await Promise.allSettled(
    Array.from({ length: 20 }, () => createBooking(input())),
  );
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.ok(
    results
      .filter((r) => r.status === "rejected")
      .every((r) => r.reason.statusCode === 409),
  );
  assert.equal(await Ticket.countDocuments(), 1);
  assert.equal(await Payment.countDocuments(), 1);
  assert.equal(await Order.countDocuments(), 1);
});

test("overlapping groups claim all seats or none, independent seats remain intact", async () => {
  const results = await Promise.allSettled([
    createBooking(input(["A1", "A2"])),
    createBooking(input(["A2", "A3"])),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  const map = await SeatMap.findOne().lean();
  assert.equal(map.seatCatalog.filter((s) => s.status === "holding").length, 2);
  await createBooking(input(["A4"]));
  assert.equal(
    (await SeatMap.findOne().lean()).seatCatalog.filter(
      (s) => s.status === "holding",
    ).length,
    3,
  );
});

test("bad passenger, duplicate seats, excessive seats and forged price leave no writes", async () => {
  for (const payload of [
    { ...input(), seatIds: ["A1", "A1"] },
    { ...input(), totalAmount: 1 },
    { ...input(), passengerInfo: { fullName: "A", phone: "abc" } },
    { ...input(), seatIds: Array(5).fill("A1") },
  ])
    await assert.rejects(createBooking(payload), (e) =>
      [400, 409].includes(e.statusCode),
    );
  assert.equal(await Ticket.countDocuments(), 0);
  assert.ok(
    (await SeatMap.findOne().lean()).seatCatalog.every(
      (s) => s.status === "available",
    ),
  );
});

test("payment submission and admin review are idempotent and sync order, ticket and payment", async () => {
  const { ticket } = await createBooking(input());
  await transitionTicket(ticket.id, "submit");
  await transitionTicket(ticket.id, "submit");
  await transitionTicket(ticket.id, "approve");
  await transitionTicket(ticket.id, "approve");
  assert.equal((await Ticket.findOne().lean()).status, "paid");
  assert.equal((await Order.findOne().lean()).status, "confirmed");
  assert.equal((await Payment.findOne().lean()).status, "success");
  await assert.rejects(transitionTicket(ticket.id, "cancel"), {
    statusCode: 409,
  });
});

test("expiration frees only the expired tickets seats and a stale confirmation cannot reclaim them", async () => {
  const old = await createBooking(input(["A1"]));
  await createBooking(input(["A2"]));
  await Ticket.updateOne(
    { id: old.ticket.id },
    { $set: { holdExpiresAt: "2000-01-01T00:00:00.000Z" } },
  );
  await releaseExpiredHolds();
  const fresh = await createBooking(input(["A1"]));
  await assert.rejects(transitionTicket(old.ticket.id, "submit"), {
    statusCode: 409,
  });
  await transitionTicket(old.ticket.id, "cancel");
  const map = await SeatMap.findOne().lean();
  assert.equal(
    map.seatCatalog.find((s) => s.id === "A1").heldByTicketId,
    fresh.ticket.id,
  );
  assert.equal(map.seatCatalog.find((s) => s.id === "A2").status, "holding");
});

test("idempotent retry returns the same booking; mismatched content is rejected", async () => {
  const options = { idempotencyKey: "retry-request-123456" };
  const first = await createBooking(input(), options);
  const again = await createBooking(input(), options);
  assert.equal(first.ticket.id, again.ticket.id);
  await assert.rejects(createBooking(input(["A2"]), options), {
    statusCode: 409,
  });
  assert.equal(await Order.countDocuments(), 1);
});

test("database failure after seat claim rolls back seat, ticket and payment", async () => {
  const original = Order.create;
  Order.create = async () => {
    throw new Error("simulated storage failure");
  };
  try {
    await assert.rejects(createBooking(input()), /simulated storage failure/);
  } finally {
    Order.create = original;
  }
  assert.equal(await Ticket.countDocuments(), 0);
  assert.equal(await Payment.countDocuments(), 0);
  assert.ok(
    (await SeatMap.findOne().lean()).seatCatalog.every(
      (s) => s.status === "available",
    ),
  );
});

test("HTTP API protects customer data, checks ownership, and allows a verified lookup to cancel", async () => {
  assert.equal((await fetch(`${baseUrl}/tickets`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/orders`)).status, 401);
  assert.equal(
    (
      await fetch(`${baseUrl}/stations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })
    ).status,
    401,
  );
  const created = await fetch(`${baseUrl}/tickets`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input()),
  });
  assert.equal(created.status, 201);
  const { ticket } = await created.json();
  assert.ok(ticket.accessToken);
  assert.equal(
    (await fetch(`${baseUrl}/tickets/${ticket.id}/cancel`, { method: "POST" }))
      .status,
    401,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/tickets/${ticket.id}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: '{"action":"approve"}',
      })
    ).status,
    401,
  );
  const wrongPhone = await fetch(
    `${baseUrl}/tickets?ticketCode=${ticket.ticketCode}&phone=0909999999`,
  );
  assert.deepEqual(await wrongPhone.json(), []);
  const lookup = await fetch(
    `${baseUrl}/tickets?ticketCode=${ticket.ticketCode}&phone=0901234567`,
  );
  const found = await lookup.json();
  assert.equal(found.length, 1);
  const maps = await (await fetch(`${baseUrl}/seatMaps`)).json();
  assert.equal(maps[0].seatCatalog[0].heldByTicketId, undefined);
  const availability = await (await fetch(`${baseUrl}/seat-availability`)).json();
  assert.deepEqual(availability, [{ scheduleId: 'trip', availableSeats: 3 }]);
  const cancelled = await fetch(`${baseUrl}/tickets/${ticket.id}/cancel`, {
    method: "POST",
    headers: { "X-Ticket-Token": found[0].accessToken },
  });
  assert.equal(cancelled.status, 200);
  assert.equal((await cancelled.json()).ticket.status, "cancelled");
});

test("HTTP API redacts provider secrets and rejects malformed filters and client-controlled review approval", async () => {
  await PaymentProvider.updateOne(
    { id: "bank" },
    { $set: { apiKey: "private", secretKey: "secret" } },
  );
  const methods = await (await fetch(`${baseUrl}/paymentProviders`)).json();
  assert.equal(methods[0].secretKey, undefined);
  assert.equal(methods[0].apiKey, undefined);
  assert.equal(
    (await fetch(`${baseUrl}/stations?%24where=anything`)).status,
    400,
  );
  const review = await fetch(`${baseUrl}/customerReviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Nguyễn An",
      comment: "Chuyến đi thuận lợi",
      rating: 5,
      approved: true,
    }),
  });
  assert.equal(review.status, 201);
  assert.equal((await review.json()).approved, false);
  assert.deepEqual(
    await (await fetch(`${baseUrl}/customerReviews`)).json(),
    [],
  );
});

test("simultaneous confirmation and expiration cannot sell a seat to two tickets", async () => {
  const { ticket } = await createBooking(input());
  await Ticket.updateOne(
    { id: ticket.id },
    { $set: { holdExpiresAt: "2000-01-01T00:00:00.000Z" } },
  );
  const result = await Promise.allSettled([
    transitionTicket(ticket.id, "submit"),
    releaseExpiredHolds(),
  ]);
  assert.equal(result[0].status, "rejected");
  const next = await createBooking(input());
  assert.notEqual(next.ticket.id, ticket.id);
  assert.equal(
    (await Ticket.findOne({ id: ticket.id }).lean()).status,
    "expired",
  );
});

test("concurrent schedules for one vehicle cannot overlap and a new schedule gets a seat map", async () => {
  const { saveSchedule, deleteSchedule } = require("../services/schedules");
  await Company.create({ id: "company", name: "Test", status: "active" });
  await Vehicle.create({
    id: "vehicle",
    companyId: "company",
    plate: "29A-12345",
    name: "Bus",
    seatCount: 4,
    status: "active",
  });
  await Station.create([
    { id: "from", stations_name: "From", location: "A" },
    { id: "to", stations_name: "To", location: "B" },
  ]);
  await Route.create({
    id: "route",
    name: "A - B",
    fromStationId: "from",
    toStationId: "to",
  });
  const payload = {
    companyId: "company",
    vehicleId: "vehicle",
    routeId: "route",
    date: "2099-02-01",
    departureTime: "08:00",
    arrivalTime: "10:00",
    standardPrice: 200000,
    vipPrice: 300000,
    status: "active",
  };
  const outcomes = await Promise.allSettled([
    saveSchedule({ ...payload, id: "one" }),
    saveSchedule({ ...payload, id: "two", departureTime: "09:00" }),
  ]);
  assert.equal(outcomes.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(
    outcomes.find((r) => r.status === "rejected").reason.statusCode,
    409,
  );
  const saved = outcomes.find((r) => r.status === "fulfilled").value;
  const map = await SeatMap.findOne({ scheduleId: saved.id }).lean();
  assert.equal(map.seatCatalog.length, 4);
  assert.equal(saved.routeName, "A - B");
  await deleteSchedule(saved.id);
  assert.equal(await SeatMap.countDocuments({ scheduleId: saved.id }), 0);
});

test("an administrator cannot alter a departure or seat map that has an active booking", async () => {
  const { validateResource } = require("../services/resourceValidation");
  const { ticket } = await createBooking(input());
  const map = await SeatMap.findOne().lean();
  const counterfeit = {
    ...map,
    seatLayout: [["A1", "A2", "A3", "A4"]],
    seatCatalog: map.seatCatalog.map((s) => ({
      ...s,
      status: "available",
      heldByTicketId: null,
    })),
  };
  await assert.rejects(validateResource("seatMaps", counterfeit, map), {
    statusCode: 409,
  });
  assert.equal(
    (await Ticket.findOne({ id: ticket.id }).lean()).status,
    "pending_payment",
  );
});

test("changing password revokes previous tokens and login uses the new token version", async () => {
  const { User } = require("../models/User");
  const { signToken } = require("../middleware/auth");
  const bcrypt = require("bcryptjs");
  const user = await User.create({
    email: "version-test@example.com",
    phone: "0901234568",
    first_name: "Test",
    last_name: "User",
    password: await bcrypt.hash("old-password", 10),
    role: "customer",
  });
  const oldToken = signToken(user);
  const changed = await fetch(`${baseUrl}/users/${user._id}/change-password`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${oldToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      oldPassword: "old-password",
      newPassword: "new-password",
    }),
  });
  assert.equal(changed.status, 200);
  const { token } = await changed.json();
  assert.equal(
    (
      await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${oldToken}` },
      })
    ).status,
    401,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    ).status,
    200,
  );
  const login = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: user.email, password: "new-password" }),
  });
  const session = await login.json();
  assert.equal(
    (
      await fetch(`${baseUrl}/auth/me`, {
        headers: { Authorization: `Bearer ${session.token}` },
      })
    ).status,
    200,
  );
});

test("OTP development codes require opt-in and verification attempts are bounded", async () => {
  const { User } = require("../models/User");
  await User.create({
    email: "otp-test@example.com",
    phone: "0901234569",
    first_name: "Test",
    last_name: "User",
    password: "unused-hash",
    role: "customer",
  });
  const previous = process.env.OTP_DEV_MODE;
  process.env.OTP_DEV_MODE = "true";
  try {
    const request = (body) => ({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const response = await fetch(
      `${baseUrl}/auth/login/send-otp`,
      request({ identifier: "otp-test@example.com" }),
    );
    const { mockOtp } = await response.json();
    assert.match(mockOtp, /^\d{6}$/);
    for (let i = 0; i < 5; i++)
      assert.equal(
        (
          await fetch(
            `${baseUrl}/auth/login/verify-otp`,
            request({ identifier: "otp-test@example.com", otp: "wrong" }),
          )
        ).status,
        400,
      );
    assert.equal(
      (
        await fetch(
          `${baseUrl}/auth/login/verify-otp`,
          request({ identifier: "otp-test@example.com", otp: mockOtp }),
        )
      ).status,
      429,
    );
  } finally {
    if (previous === undefined) delete process.env.OTP_DEV_MODE;
    else process.env.OTP_DEV_MODE = previous;
  }
});

test("admin can save nested seat layouts, and cannot reset a concurrent customers hold", async () => {
  const { User } = require("../models/User");
  const { signToken } = require("../middleware/auth");
  const user = await User.create({
    email: "map-admin@example.com",
    phone: "0901234570",
    first_name: "Admin",
    last_name: "Test",
    password: "unused-hash",
    role: "admin",
  });
  const headers = {
    Authorization: `Bearer ${signToken(user)}`,
    "Content-Type": "application/json",
  };
  const map = await SeatMap.findOne().lean();
  const payload = {
    id: map.id,
    scheduleId: "trip",
    seatCatalog: map.seatCatalog,
    seatLayout: [
      ["A1", "A2"],
      ["A3", "A4"],
    ],
  };
  assert.equal(
    (
      await fetch(`${baseUrl}/seatMaps/map`, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
      })
    ).status,
    200,
  );
  const { ticket } = await createBooking(input());
  assert.equal(
    (
      await fetch(`${baseUrl}/seatMaps/map`, {
        method: "PUT",
        headers,
        body: JSON.stringify(payload),
      })
    ).status,
    409,
  );
  assert.equal(
    (await SeatMap.findOne().lean()).seatCatalog.find((s) => s.id === "A1")
      .heldByTicketId,
    ticket.id,
  );
});
