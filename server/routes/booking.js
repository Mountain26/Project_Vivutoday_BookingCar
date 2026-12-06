const express = require("express");
const jwt = require("jsonwebtoken");
const { randomBytes } = require("node:crypto");
const { requireMongoReady } = require("../config/db");
const { authenticate, requireAdmin } = require("../middleware/auth");
const {
  Ticket,
  Payment,
  Order,
  cleanDoc,
  buildIdFilter,
} = require("../models/collections");
const {
  createBooking,
  transitionTicket,
  releaseExpiredHolds,
  fail,
} = require("../services/booking");
const capabilitySecret =
  process.env.JWT_SECRET || randomBytes(48).toString("hex");
const accessToken = (ticket) =>
  jwt.sign(
    { ticketId: ticket.id, purpose: "ticket-access" },
    capabilitySecret,
    { expiresIn: "7d" },
  );
const withAccess = (payload) => ({
  ...payload,
  ticket: { ...payload.ticket, accessToken: accessToken(payload.ticket) },
});
const handle = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (error) {
    next(error);
  }
};

async function ticketAccess(req, res, next) {
  try {
    const token = req.get("X-Ticket-Token");
    if (token) {
      const decoded = jwt.verify(token, capabilitySecret);
      if (
        decoded.purpose === "ticket-access" &&
        decoded.ticketId === req.params.ticketId
      )
        return next();
    }
  } catch {
    /* A logged-in owner may still access a ticket with an expired capability. */
  }
  return authenticate(req, res, async () => {
    try {
      const ticket = await Ticket.findOne(
        buildIdFilter(req.params.ticketId),
      ).lean();
      if (!ticket) fail(404, "Không tìm thấy vé.");
      if (
        req.authUser.role !== "admin" &&
        String(ticket.userId) !== String(req.authUser.id)
      )
        fail(403, "Bạn không có quyền truy cập vé này.");
      next();
    } catch (error) {
      next(error);
    }
  });
}

function createBookingRouter() {
  const router = express.Router();
  router.use(["/tickets", "/orders"], requireMongoReady);
  router.post(
    "/tickets",
    (req, res, next) =>
      req.get("Authorization") ? authenticate(req, res, next) : next(),
    handle(async (req, res) => {
      await releaseExpiredHolds();
      const result = await createBooking(req.body, {
        userId: req.authUser?.id,
        idempotencyKey: req.get("Idempotency-Key"),
      });
      res.status(201).json(withAccess(result));
    }),
  );
  router.get(
    "/tickets",
    (req, res, next) => {
      if (
        typeof req.query.ticketCode === "string" &&
        typeof req.query.phone === "string"
      )
        return next();
      return authenticate(req, res, () => requireAdmin(req, res, next));
    },
    handle(async (req, res) => {
      if (req.authUser?.role === "admin" && !req.query.ticketCode)
        return res.json((await Ticket.find().lean()).map(cleanDoc));
      if (
        typeof req.query.ticketCode !== "string" ||
        req.query.ticketCode.length > 80 ||
        typeof req.query.phone !== "string" ||
        !/^0[35789]\d{8}$/.test(req.query.phone.trim())
      )
        fail(400, "Vui lòng cung cấp mã vé và số điện thoại hợp lệ.");
      const tickets = await Ticket.find({
        ticketCode: req.query.ticketCode.trim().toUpperCase(),
        "passengerInfo.phone": req.query.phone.trim(),
      }).lean();
      await releaseExpiredHolds();
      const fresh = tickets.length
        ? await Ticket.find({ id: { $in: tickets.map((t) => t.id) } }).lean()
        : [];
      res.json(
        fresh.map((t) => ({ ...cleanDoc(t), accessToken: accessToken(t) })),
      );
    }),
  );
  router.get(
    "/tickets/:ticketId",
    ticketAccess,
    handle(async (req, res) => {
      await releaseExpiredHolds();
      const ticket = await Ticket.findOne(
        buildIdFilter(req.params.ticketId),
      ).lean();
      if (!ticket) fail(404, "Không tìm thấy vé.");
      const payment = await Payment.findOne(
        buildIdFilter(ticket.paymentId),
      ).lean();
      res.json(
        withAccess({ ticket: cleanDoc(ticket), payment: cleanDoc(payment) }),
      );
    }),
  );
  router.post(
    "/tickets/:ticketId/confirm-payment",
    ticketAccess,
    handle(async (req, res) => {
      if (req.body?.status && req.body.status !== "success")
        fail(400, "Trạng thái thanh toán không hợp lệ.");
      await releaseExpiredHolds();
      res.json(
        withAccess(await transitionTicket(req.params.ticketId, "submit")),
      );
    }),
  );
  router.post(
    "/tickets/:ticketId/cancel",
    ticketAccess,
    handle(async (req, res) => {
      await releaseExpiredHolds();
      res.json(
        withAccess(await transitionTicket(req.params.ticketId, "cancel")),
      );
    }),
  );
  router.post(
    "/tickets/:ticketId/review",
    authenticate,
    requireAdmin,
    handle(async (req, res) => {
      if (!["approve", "reject"].includes(req.body?.action))
        fail(400, "Hành động không hợp lệ.");
      res.json(await transitionTicket(req.params.ticketId, req.body.action));
    }),
  );
  router.get(
    "/orders",
    authenticate,
    requireAdmin,
    handle(async (req, res) =>
      res.json((await Order.find().lean()).map(cleanDoc)),
    ),
  );
  router.patch(
    "/orders/:id",
    authenticate,
    requireAdmin,
    handle(async (req, res) => {
      const order = await Order.findOne(buildIdFilter(req.params.id)).lean();
      if (!order) fail(404, "Không tìm thấy đơn hàng.");
      const ticket = await Ticket.findOne({
        ticketCode: order.orderCode,
      }).lean();
      if (!ticket)
        fail(
          409,
          "Đơn cũ chưa liên kết vé. Cần kiểm tra dữ liệu trước khi xử lý.",
        );
      const action = {
        confirmed: "approve",
        cancelled:
          ticket.status === "waiting_confirmation" ? "reject" : "cancel",
      }[req.body?.status];
      if (!action) fail(400, "Chỉ được xác nhận hoặc hủy đơn hàng.");
      await transitionTicket(ticket.id, action);
      res.json(cleanDoc(await Order.findOne({ _id: order._id }).lean()));
    }),
  );
  router.all(
    [
      "/tickets",
      "/tickets/:ticketId",
      "/orders",
      "/orders/:id",
      "/payments",
      "/payments/:id",
    ],
    (_req, res) =>
      res
        .status(405)
        .json({
          message: "Vui lòng sử dụng luồng đặt vé và xử lý thanh toán.",
        }),
  );
  return router;
}
module.exports = { createBookingRouter, accessToken };
