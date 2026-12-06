const mongoose = require("mongoose");
const { randomUUID, createHash } = require("node:crypto");
const {
  SeatMap,
  Schedule,
  Ticket,
  Payment,
  PaymentMethod,
  PaymentProvider,
  Order,
  Company,
  Vehicle,
  cleanDoc,
  buildIdFilter,
} = require("../models/collections");

function fail(statusCode, message) {
  throw Object.assign(new Error(message), { statusCode });
}

function validateBooking(input) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    fail(400, "Thông tin đặt vé không hợp lệ.");
  const { scheduleId, seatIds, passengerInfo: p, paymentMethodId } = input;
  if (
    !["string", "number"].includes(typeof scheduleId) ||
    !String(scheduleId).trim()
  )
    fail(400, "Vui lòng chọn chuyến xe.");
  if (
    !Array.isArray(seatIds) ||
    !seatIds.length ||
    seatIds.length > 4 ||
    seatIds.some((id) => typeof id !== "string" || !id.trim()) ||
    new Set(seatIds).size !== seatIds.length
  )
    fail(400, "Mỗi lần đặt từ 1 đến 4 ghế khác nhau.");
  if (
    !p ||
    typeof p.fullName !== "string" ||
    p.fullName.trim().length < 3 ||
    p.fullName.trim().length > 100
  )
    fail(400, "Họ tên phải có từ 3 đến 100 ký tự.");
  if (typeof p.phone !== "string" || !/^0[35789]\d{8}$/.test(p.phone.trim()))
    fail(400, "Số điện thoại Việt Nam không hợp lệ.");
  if (
    p.email &&
    (typeof p.email !== "string" ||
      p.email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim()))
  )
    fail(400, "Email không hợp lệ.");
  if (
    !["string", "number"].includes(typeof paymentMethodId) ||
    !String(paymentMethodId).trim()
  )
    fail(400, "Vui lòng chọn phương thức thanh toán.");
  const passengerInfo = {
    fullName: p.fullName.trim(),
    phone: p.phone.trim(),
    email: typeof p.email === "string" ? p.email.trim().toLowerCase() : "",
  };
  for (const key of [
    "pickUpStation",
    "dropOffStation",
    "pickUpStationId",
    "dropOffStationId",
    "note",
  ]) {
    if (p[key] != null) {
      if (typeof p[key] !== "string" || p[key].length > 500)
        fail(400, "Thông tin điểm đón/trả không hợp lệ.");
      passengerInfo[key] = p[key].trim();
    }
  }
  return {
    scheduleId: String(scheduleId),
    seatIds,
    passengerInfo,
    paymentMethodId: String(paymentMethodId),
  };
}

function priceSeats(schedule, seats) {
  const prices = seats.map((s) =>
    Number(
      schedule.seatPrices?.[s.type] ??
        (s.type === "vip"
          ? (schedule.vipPrice ?? schedule.standardPrice)
          : schedule.standardPrice),
    ),
  );
  if (prices.some((p) => !Number.isSafeInteger(p) || p <= 0))
    fail(409, "Chuyến xe chưa có giá vé hợp lệ.");
  return prices.reduce((a, b) => a + b, 0);
}

async function transaction(work) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}

const scheduleFilter = (id) => ({ scheduleId: buildIdFilter(id).id });
const holdMinutes = () => {
  const value = Number(process.env.HOLD_TIMEOUT_MINUTES ?? 10);
  return Number.isFinite(value) && value > 0 && value <= 60 ? value : 10;
};

async function createBooking(input, { userId, idempotencyKey } = {}) {
  const data = validateBooking(input);
  const requestHash = createHash("sha256")
    .update(
      JSON.stringify({
        ...data,
        seatIds: [...data.seatIds].sort(),
        userId: String(userId || ""),
      }),
    )
    .digest("hex");
  if (
    idempotencyKey &&
    (typeof idempotencyKey !== "string" ||
      !/^[\w-]{16,128}$/.test(idempotencyKey))
  )
    fail(400, "Mã yêu cầu không hợp lệ.");
  return transaction(async (session) => {
    if (idempotencyKey) {
      const previous = await Ticket.findOne({ idempotencyKey })
        .session(session)
        .lean();
      if (previous) {
        if (previous.requestHash !== requestHash)
          fail(409, "Mã yêu cầu đã được sử dụng cho nội dung khác.");
        if (
          previous.scheduleId !== data.scheduleId ||
          previous.passengerInfo.phone !== data.passengerInfo.phone ||
          JSON.stringify(previous.seats.map((s) => s.id).sort()) !==
            JSON.stringify([...data.seatIds].sort())
        )
          fail(409, "Mã yêu cầu đã được sử dụng cho nội dung khác.");
        return {
          ticket: cleanDoc(previous),
          payment: cleanDoc(
            await Payment.findOne(buildIdFilter(previous.paymentId))
              .session(session)
              .lean(),
          ),
        };
      }
    }
    const schedule = await Schedule.findOne(buildIdFilter(data.scheduleId))
      .session(session)
      .lean();
    if (!schedule || (schedule.status && schedule.status !== "active"))
      fail(404, "Chuyến xe không còn hoạt động.");
    for (const [Model, id] of [
      [Company, schedule.companyId],
      [Vehicle, schedule.vehicleId],
    ]) {
      if (id != null) {
        const record = await Model.findOne(buildIdFilter(id))
          .session(session)
          .lean();
        if (!record || (record.status && record.status !== "active"))
          fail(409, "Nhà xe hoặc phương tiện đang ngừng hoạt động.");
      }
    }
    const departure = Date.parse(
      `${schedule.date}T${schedule.departureTime}:00+07:00`,
    );
    if (!Number.isFinite(departure) || departure <= Date.now())
      fail(409, "Chuyến xe đã khởi hành hoặc chưa có giờ khởi hành hợp lệ.");
    await Schedule.updateOne(
      { _id: schedule._id },
      { $inc: { bookingRevision: 1 } },
      { session },
    );
    const map = await SeatMap.findOne(scheduleFilter(data.scheduleId))
      .session(session)
      .lean();
    if (!map) fail(404, "Không tìm thấy sơ đồ ghế.");
    const seats = data.seatIds.map((id) =>
      map.seatCatalog?.find((s) => s.id === id),
    );
    if (seats.some((s) => !s)) fail(400, "Ghế không tồn tại trong chuyến xe.");
    const totalAmount = priceSeats(schedule, seats);
    if (input.totalAmount != null && input.totalAmount !== totalAmount)
      fail(409, "Giá vé đã thay đổi. Vui lòng chọn lại chuyến xe.");
    let method = await PaymentProvider.findOne({
      $or: [
        buildIdFilter(data.paymentMethodId),
        { code: data.paymentMethodId },
      ],
      isActive: true,
    })
      .session(session)
      .lean();
    if (!method)
      method = await PaymentMethod.findOne({
        ...buildIdFilter(data.paymentMethodId),
        $or: [{ active: true }, { isActive: true }],
      })
        .session(session)
        .lean();
    if (!method) fail(400, "Phương thức thanh toán không còn hoạt động.");
    for (const [key, listKey] of [
      ["pickUpStationId", "pickUpStations"],
      ["dropOffStationId", "dropOffStations"],
    ]) {
      const options = schedule[listKey];
      if (Array.isArray(options) && options.length) {
        const selected = options.find(
          (s) => String(s.id) === data.passengerInfo[key],
        );
        if (!selected) fail(400, "Vui lòng chọn điểm đón/trả thuộc chuyến xe.");
        data.passengerInfo[key.replace("Id", "")] =
          selected.label ?? selected.name;
      }
    }
    const now = new Date().toISOString();
    const id = randomUUID();
    const paymentId = randomUUID();
    const holdExpiresAt = new Date(
      Date.now() + holdMinutes() * 60000,
    ).toISOString();
    // Each requested seat must still be available when MongoDB performs the write.
    const claimed = await SeatMap.updateOne(
      {
        _id: map._id,
        $and: data.seatIds.map((seatId) => ({
          seatCatalog: { $elemMatch: { id: seatId, status: "available" } },
        })),
      },
      {
        $set: {
          "seatCatalog.$[seat].status": "holding",
          "seatCatalog.$[seat].heldByTicketId": id,
          "seatCatalog.$[seat].holdExpiresAt": holdExpiresAt,
        },
      },
      { session, arrayFilters: [{ "seat.id": { $in: data.seatIds } }] },
    );
    if (claimed.modifiedCount !== 1)
      fail(
        409,
        "Ghế vừa được khách khác giữ hoặc đặt. Vui lòng chọn ghế khác.",
      );
    const ticket = {
      id,
      ticketCode: `VVT-${randomUUID().replaceAll("-", "").toUpperCase()}`,
      scheduleId: data.scheduleId,
      seats: seats.map(({ id, label, type }) => ({ id, label, type })),
      passengerInfo: data.passengerInfo,
      totalAmount,
      paymentId,
      status: "pending_payment",
      holdExpiresAt,
      createdAt: now,
      updatedAt: now,
      ...(userId ? { userId: String(userId) } : {}),
      ...(idempotencyKey ? { idempotencyKey, requestHash } : {}),
    };
    const payment = {
      id: paymentId,
      ticketId: id,
      paymentMethodId: data.paymentMethodId,
      status: "pending",
      amount: totalAmount,
      qrCodeUrl: method.qrCodeUrl ?? method.qrCode ?? null,
      instructions: method.paymentInstructions || "",
      accountNumber: method.accountNumber || "",
      accountName: method.accountName || "",
      bankName: method.bankName || "",
      createdAt: now,
      updatedAt: now,
    };
    await Ticket.create([ticket], { session });
    await Payment.create([payment], { session });
    await Order.create(
      [
        {
          id: randomUUID(),
          ticketId: id,
          orderCode: ticket.ticketCode,
          customerName: data.passengerInfo.fullName,
          customerPhone: data.passengerInfo.phone,
          routeName: schedule.routeName,
          companyName: schedule.companyName,
          departureDate: schedule.date,
          departureTime: schedule.departureTime,
          seatNumbers: seats.map((s) => s.label),
          totalPrice: totalAmount,
          paymentMethod: data.paymentMethodId,
          status: "pending",
          bookingDate: now,
        },
      ],
      { session },
    );
    return { ticket, payment };
  });
}

async function transitionTicket(ticketId, action) {
  return transaction(async (session) => {
    const ticket = await Ticket.findOne(buildIdFilter(ticketId))
      .session(session)
      .lean();
    if (!ticket) fail(404, "Không tìm thấy vé.");
    const payment = await Payment.findOne(buildIdFilter(ticket.paymentId))
      .session(session)
      .lean();
    if (!payment) fail(409, "Không tìm thấy giao dịch của vé.");
    const same =
      (action === "submit" &&
        ["waiting_confirmation", "paid"].includes(ticket.status)) ||
      (action === "approve" && ticket.status === "paid") ||
      (action === "cancel" &&
        ["cancelled", "expired"].includes(ticket.status)) ||
      (action === "expire" && ticket.status !== "pending_payment");
    if (same) return { ticket: cleanDoc(ticket), payment: cleanDoc(payment) };
    if (action === "expire" && Date.parse(ticket.holdExpiresAt) > Date.now())
      return { ticket: cleanDoc(ticket), payment: cleanDoc(payment) };
    if (
      action === "submit" &&
      (ticket.status !== "pending_payment" ||
        !Number.isFinite(Date.parse(ticket.holdExpiresAt)) ||
        Date.parse(ticket.holdExpiresAt) <= Date.now())
    )
      fail(409, "Vé đã hết hạn giữ chỗ hoặc không thể gửi thanh toán.");
    if (
      ["approve", "reject"].includes(action) &&
      ticket.status !== "waiting_confirmation"
    )
      fail(409, "Vé chưa chờ xác nhận thanh toán.");
    if (
      action === "cancel" &&
      !["pending_payment", "waiting_confirmation"].includes(ticket.status)
    )
      fail(409, "Vé đã thanh toán cần nhà xe xử lý đổi trả và hoàn tiền.");
    const release = ["cancel", "reject", "expire"].includes(action);
    const now = new Date().toISOString();
    const targetStatus = {
      submit: "waiting_confirmation",
      approve: "paid",
      reject: "cancelled",
      cancel: "cancelled",
      expire: "expired",
    }[action];
    if (!targetStatus) fail(400, "Hành động không hợp lệ.");
    const filter = { ...scheduleFilter(ticket.scheduleId) };
    if (!release)
      filter.$and = ticket.seats.map((s) => ({
        seatCatalog: {
          $elemMatch: {
            id: s.id,
            heldByTicketId: ticket.id,
            status: action === "submit" ? "holding" : "booked",
          },
        },
      }));
    const result = await SeatMap.updateOne(
      filter,
      {
        $set: {
          "seatCatalog.$[seat].status": release ? "available" : "booked",
          "seatCatalog.$[seat].heldByTicketId": release ? null : ticket.id,
          "seatCatalog.$[seat].holdExpiresAt": null,
        },
      },
      {
        session,
        arrayFilters: [
          {
            "seat.heldByTicketId": ticket.id,
            "seat.id": { $in: ticket.seats.map((s) => s.id) },
          },
        ],
      },
    );
    if (!release && result.matchedCount !== 1)
      fail(409, "Ghế không còn thuộc vé này. Vui lòng tra cứu lại vé.");
    const updatedTicket = await Ticket.findOneAndUpdate(
      { _id: ticket._id, status: ticket.status },
      { $set: { status: targetStatus, holdExpiresAt: null, updatedAt: now } },
      { returnDocument: "after", session },
    ).lean();
    const updatedPayment = await Payment.findOneAndUpdate(
      { _id: payment._id },
      {
        $set: {
          status: release
            ? "failed"
            : action === "approve"
              ? "success"
              : "pending",
          updatedAt: now,
        },
      },
      { returnDocument: "after", session },
    ).lean();
    await Order.updateOne(
      { orderCode: ticket.ticketCode },
      {
        $set: {
          status: release
            ? "cancelled"
            : action === "approve"
              ? "confirmed"
              : "pending",
          updatedAt: now,
        },
      },
      { session },
    );
    return {
      ticket: cleanDoc(updatedTicket),
      payment: cleanDoc(updatedPayment),
    };
  });
}

async function releaseExpiredHolds() {
  if (mongoose.connection.readyState !== 1) return;
  const expired = await Ticket.find({
    status: "pending_payment",
    holdExpiresAt: { $lte: new Date().toISOString() },
  })
    .select("id")
    .lean();
  for (const t of expired) await transitionTicket(t.id, "expire");
}

module.exports = {
  createBooking,
  transitionTicket,
  releaseExpiredHolds,
  validateBooking,
  priceSeats,
  fail,
};
