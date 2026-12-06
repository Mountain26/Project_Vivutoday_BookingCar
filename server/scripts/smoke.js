// Runs against an isolated MongoDB replica set, never the configured database.
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const express = require("express");
const path = require("node:path");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
process.env.JWT_SECRET = "isolated-browser-test-secret-only";
process.env.OTP_DEV_MODE = "true";
const { server } = require("../index");
const {
  Station,
  Route,
  Company,
  Vehicle,
  Schedule,
  SeatMap,
  Ticket,
  Order,
  PaymentProvider,
  Contact,
} = require("../models/collections");
const { User } = require("../models/User");
const { signToken } = require("../middleware/auth");

(async () => {
  let replica, api, web, browser;
  const errors = [];
  try {
    replica = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    await mongoose.connect(replica.getUri());
    await Promise.all([
      Station.init(),
      Route.init(),
      Company.init(),
      Vehicle.init(),
      Schedule.init(),
      SeatMap.init(),
      Ticket.init(),
      Order.init(),
      PaymentProvider.init(),
      User.init(),
      Contact.init(),
    ]);
    await Station.create([
      {
        id: "1",
        stations_name: "Bến xe Hà Nội",
        location: "Hà Nội",
        address: "Điểm đón thử nghiệm",
      },
      {
        id: "2",
        stations_name: "Bến xe Hải Phòng",
        location: "Hải Phòng",
        address: "Điểm trả thử nghiệm",
      },
    ]);
    await Company.create({
      id: "1",
      name: "Nhà xe kiểm thử",
      status: "active",
      address: "Địa chỉ kiểm thử",
      phone: "0901234567",
    });
    await Vehicle.create({
      id: "1",
      name: "Xe ghế ngồi",
      plate: "29A-12345",
      companyId: "1",
      status: "active",
      seatCount: 4,
    });
    await Route.create({
      id: "1",
      name: "Hà Nội - Hải Phòng",
      fromStationId: "1",
      toStationId: "2",
      distance: 120,
      estimatedTime: "2 giờ",
      status: "active",
    });
    await Schedule.create({
      id: "1",
      routeId: "1",
      companyId: "1",
      vehicleId: "1",
      date: "2099-01-01",
      departureTime: "08:00",
      arrivalTime: "10:00",
      routeName: "Hà Nội - Hải Phòng",
      companyName: "Nhà xe kiểm thử",
      vehiclePlate: "29A-12345",
      standardPrice: 200000,
      vipPrice: 300000,
      status: "active",
    });
    await SeatMap.create({
      id: "map",
      scheduleId: "1",
      seatLayout: [
        ["A1", "A2"],
        ["B1", "B2"],
      ],
      seatCatalog: ["A1", "A2", "B1", "B2"].map((id) => ({
        id,
        label: id,
        type: "normal",
        status: "available",
      })),
    });
    await PaymentProvider.create({
      id: "bank",
      code: "bank",
      name: "Chuyển khoản kiểm thử",
      isActive: true,
      accountNumber: "TEST-ACCOUNT-ONLY",
      bankName: "Ngân hàng kiểm thử",
      accountName: "TEST RECIPIENT",
    });
    const admin = await User.create({
      first_name: "Quản trị",
      last_name: "Kiểm thử",
      email: "admin@test.invalid",
      phone: "0909999999",
      password: "unused-hashed-test-value",
      role: "admin",
      status: "active",
    });
    const token = signToken(admin);
    api = server.listen(0, "127.0.0.1");
    await new Promise((resolve) => api.once("listening", resolve));
    const apiUrl = `http://127.0.0.1:${api.address().port}`;
    const staticApp = express();
    staticApp.use(express.static(path.join(__dirname, "../../client/dist")));
    staticApp.get("/{*path}", (_req, res) =>
      res.sendFile(path.join(__dirname, "../../client/dist/index.html")),
    );
    web = staticApp.listen(0, "127.0.0.1");
    await new Promise((resolve) => web.once("listening", resolve));
    const base = `http://127.0.0.1:${web.address().port}`;
    browser = await chromium.launch({ headless: true, channel: "chrome" });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    await context.route("http://localhost:8080/**", async (route) => {
      const url = new URL(route.request().url());
      const response = await route.fetch({
        url: `${apiUrl}${url.pathname}${url.search}`,
      });
      await route.fulfill({ response });
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`${base}/ticket`);
    await page
      .getByRole("button", { name: "Chọn xe", exact: true })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Ghế A1, còn trống", exact: true })
      .click();
    await page
      .getByPlaceholder("Nhập số điện thoại", { exact: true })
      .fill("0901234567");
    await page
      .getByPlaceholder("Nhập họ tên", { exact: true })
      .fill("Nguyễn Văn An");
    await page
      .getByPlaceholder("Nhập email", { exact: true })
      .fill("an@example.com");
    await page.getByRole("button", { name: "Thanh toán", exact: true }).click();
    await page
      .getByRole("button", { name: "Giữ ghế & thanh toán", exact: true })
      .click();
    await page.getByRole("button", { name: "Đóng", exact: true }).click();
    await page.reload();
    await page
      .getByRole("button", { name: "Tôi đã thanh toán", exact: true })
      .click();
    await page.getByRole("button", { name: "Đóng", exact: true }).click();
    const ticket = await Ticket.findOne().lean();
    assert.equal(ticket.status, "waiting_confirmation");
    const approved = await fetch(`${apiUrl}/tickets/${ticket.id}/review`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: '{"action":"approve"}',
    });
    assert.equal(approved.status, 200);
    await page.getByText("Nhà xe đã xác nhận", { exact: true }).waitFor();
    assert.equal(await Ticket.countDocuments(), 1);
    await page.getByRole("button", { name: "Xem vé", exact: true }).click();
    await page
      .getByRole("heading", { name: "Vé đã được xác nhận", exact: true })
      .waitFor();
    console.log(
      "PASS: search -> select seat -> hold -> submit payment -> admin approve -> poll",
    );
    await page.goto(`${base}/check-ticket`);
    await page.getByLabel("Mã vé", { exact: true }).fill(ticket.ticketCode);
    await page.getByLabel("Số điện thoại", { exact: true }).fill("0901234567");
    await page
      .getByRole("button", { name: "Kiểm tra vé", exact: true })
      .click();
    await page
      .getByText("Đã thanh toán, vé đã xác nhận", { exact: true })
      .waitFor();
    console.log("PASS: private ticket lookup");
    for (const [route, heading] of [
      ["/stations/1", "Bến xe Hà Nội"],
      ["/post-route/1", "Hà Nội - Hải Phòng"],
      ["/news/huong-dan-dat-ve", "Hướng dẫn đặt vé và kiểm tra trạng thái"],
      ["/policies/thanh-toan", "Thanh toán và xác nhận giao dịch"],
    ]) {
      await page.goto(`${base}${route}`);
      await page
        .getByRole("heading", { level: 1, name: heading, exact: true })
        .waitFor();
    }
    console.log("PASS: station, route, article and policy details");
    await page.goto(`${base}/contact`);
    await page.getByLabel("Họ tên", { exact: true }).fill("Nguyễn Văn An");
    await page.getByLabel("Email", { exact: true }).fill("an@example.com");
    await page.getByLabel("Số điện thoại", { exact: true }).fill("0901234567");
    await page
      .getByLabel("Nội dung", { exact: true })
      .fill("Tôi muốn kiểm tra lại thông tin hành trình.");
    await page
      .getByRole("button", { name: "Gửi yêu cầu", exact: true })
      .click();
    await page.getByText(/Yêu cầu đã được lưu/).waitFor();
    assert.equal(await Contact.countDocuments(), 1);
    console.log("PASS: support request persisted");
    await page.evaluate(
      (value) => localStorage.setItem("authToken", value),
      token,
    );
    await page.goto(`${base}/admin?tab=dashboard`);
    await page
      .getByRole("heading", { name: "Doanh thu theo ngày", exact: true })
      .waitFor();
    await page
      .getByRole("button", { name: "Yêu cầu hỗ trợ", exact: true })
      .click();
    await page
      .getByText("Tôi muốn kiểm tra lại thông tin hành trình.", { exact: true })
      .waitFor();
    console.log("PASS: authenticated admin dashboard and support inbox");
    const output = path.join(__dirname, "../../artifacts");
    fs.mkdirSync(output, { recursive: true });
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [route, label] of [
        ["/news/huong-dan-dat-ve", "article"],
        ["/check-ticket", "lookup"],
        ["/stations/1", "station"],
        ["/ticket", "search"],
        ["/", "homepage"],
      ]) {
        await page.goto(`${base}${route}`);
        await page.locator("h1,h2,h3").first().waitFor();
        await page.screenshot({
          path: path.join(output, `${label}-${width}.png`),
          fullPage: true,
        });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        );
        assert.equal(
          overflow,
          false,
          `Horizontal overflow on ${route} at ${width}px`,
        );
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS: desktop/mobile screenshots, no horizontal overflow or browser runtime errors",
    );
  } finally {
    if (browser) await browser.close();
    if (web) await new Promise((resolve) => web.close(resolve));
    if (api) await new Promise((resolve) => api.close(resolve));
    await mongoose.disconnect();
    if (replica) await replica.stop();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
