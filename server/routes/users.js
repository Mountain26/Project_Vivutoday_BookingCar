const express = require("express");
const bcrypt = require("bcryptjs");
const { requireMongoReady } = require("../config/db");
const { User, toPublicUser } = require("../models/User");
const { Order, Ticket } = require("../models/collections");
const {
  authenticate,
  requireAdmin,
  requireSelfOrAdmin,
  findUserByAnyId,
  signToken,
} = require("../middleware/auth");

function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  const dotIndex = trimmed.lastIndexOf(".");
  return atIndex > 0 && dotIndex > atIndex + 1 && dotIndex < trimmed.length - 1;
}

function isValidPhone(phone) {
  return typeof phone === "string" && /^0[35789]\d{8}$/.test(phone.trim());
}

async function buildUserStatsMap() {
  const statsByPhone = new Map();
  const statsByEmail = new Map();

  const bump = (map, rawKey, amount) => {
    if (!rawKey) return;
    const key = String(rawKey).trim().toLowerCase();
    if (!key) return;
    const prev = map.get(key) || { totalOrders: 0, totalSpent: 0 };
    prev.totalOrders += 1;
    prev.totalSpent += Number(amount || 0);
    map.set(key, prev);
  };

  try {
    const [orders, tickets] = await Promise.all([
      Order.find({ status: { $in: ["confirmed", "completed"] } }).lean(),
      Ticket.find({ status: "paid" }).lean(),
    ]);

    const ticketCodes = new Set(tickets.map(t => t.ticketCode));
    orders.forEach((order) => {
      if (order && !ticketCodes.has(order.orderCode)) {
        bump(statsByPhone, order.customerPhone, order.totalPrice);
      }
    });

    tickets.forEach((ticket) => {
      if (ticket && ticket.passengerInfo) {
        const info = ticket.passengerInfo;
        bump(statsByEmail, info.email, ticket.totalAmount);
        if (!info.email && info.phone) {
          bump(statsByPhone, info.phone, ticket.totalAmount);
        }
      }
    });
  } catch (error) {
    console.warn("[Users] Không thể tổng hợp thống kê đơn hàng từ MongoDB:", error.message);
  }

  return { statsByPhone, statsByEmail };
}

function createUsersRouter() {
  const router = express.Router();

  router.use(requireMongoReady);

  router.get("/", authenticate, requireAdmin, async (_req, res) => {
    try {
      const [users, { statsByPhone, statsByEmail }] = await Promise.all([
        User.find().sort({ createdAt: -1 }),
        buildUserStatsMap(),
      ]);

      const result = users.map((doc) => {
        const pub = toPublicUser(doc);
        const phoneStats = pub.phone
          ? statsByPhone.get(pub.phone.trim().toLowerCase())
          : null;
        const emailStats = pub.email
          ? statsByEmail.get(pub.email.trim().toLowerCase())
          : null;

        const totalOrders =
          (phoneStats?.totalOrders || 0) + (emailStats?.totalOrders || 0);
        const totalSpent =
          (phoneStats?.totalSpent || 0) + (emailStats?.totalSpent || 0);

        return {
          ...pub,
          totalOrders,
          totalSpent,
          type: totalOrders >= 5 ? "loyal" : "new",
        };
      });

      return res.json(result);
    } catch (error) {
      console.error("[Users] List users error:", error);
      return res
        .status(500)
        .json({ message: "Không thể tải danh sách người dùng." });
    }
  });

  router.get("/:id", authenticate, requireSelfOrAdmin, async (req, res) => {
    try {
      const user = await findUserByAnyId(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "Không tìm thấy người dùng." });
      }
      return res.json(toPublicUser(user));
    } catch (error) {
      console.error("[Users] Get user error:", error);
      return res
        .status(500)
        .json({ message: "Không thể tải thông tin người dùng." });
    }
  });

  async function handleUpdateUser(req, res) {
    try {
      const user = await findUserByAnyId(req.params.id);
      if (!user) {
        return res.status(404).json({ message: "Không tìm thấy người dùng." });
      }

      const body = req.body || {};

      if (typeof body.first_name === "string") {
        const trimmed = body.first_name.trim();
        if (!trimmed) {
          return res.status(400).json({ message: "First name không được để trống." });
        }
        user.first_name = trimmed;
      }

      if (typeof body.last_name === "string") {
        const trimmed = body.last_name.trim();
        if (!trimmed) {
          return res.status(400).json({ message: "Last name không được để trống." });
        }
        user.last_name = trimmed;
      }

      if (typeof body.email === "string") {
        const nextEmail = body.email.trim().toLowerCase();
        if (!isValidEmail(nextEmail)) {
          return res.status(400).json({ message: "Email không hợp lệ!" });
        }
        if (nextEmail !== user.email) {
          const exists = await User.findOne({
            email: nextEmail,
            _id: { $ne: user._id },
          });
          if (exists) {
            return res.status(409).json({ message: "Email đã được sử dụng!" });
          }
          user.email = nextEmail;
        }
      }

      if (typeof body.phone === "string") {
        const nextPhone = body.phone.trim();
        if (!isValidPhone(nextPhone)) {
          return res.status(400).json({
            message: "Số điện thoại không hợp lệ (10 chữ số)!",
          });
        }
        if (nextPhone !== user.phone) {
          const exists = await User.findOne({
            phone: nextPhone,
            _id: { $ne: user._id },
          });
          if (exists) {
            return res
              .status(409)
              .json({ message: "Số điện thoại đã được sử dụng!" });
          }
          user.phone = nextPhone;
        }
      }

      if (typeof body.avatar === "string") {
        user.avatar = body.avatar.trim();
      }

      if (req.authUser.role === "admin") {
        if (
          typeof body.status === "string" &&
          ["active", "locked", "suspended"].includes(body.status)
        ) {
          user.status = body.status;
        }
        if (
          typeof body.role === "string" &&
          ["customer", "admin", "bus_company"].includes(body.role)
        ) {
          user.role = body.role;
        }
      }

      await user.save();
      return res.json(toPublicUser(user));
    } catch (error) {
      console.error("[Users] Update user error:", error);
      return res
        .status(500)
        .json({ message: "Cập nhật thông tin người dùng thất bại." });
    }
  }

  router.put("/:id", authenticate, requireSelfOrAdmin, handleUpdateUser);
  router.patch("/:id", authenticate, requireSelfOrAdmin, handleUpdateUser);

  router.post(
    "/:id/change-password",
    authenticate,
    requireSelfOrAdmin,
    async (req, res) => {
      try {
        const oldPassword =
          typeof req.body?.oldPassword === "string"
            ? req.body.oldPassword
            : "";
        const newPassword =
          typeof req.body?.newPassword === "string"
            ? req.body.newPassword
            : "";

        if (!oldPassword || !newPassword) {
          return res.status(400).json({
            message: "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.",
          });
        }

        if (newPassword.length < 8 || newPassword.length > 72) {
          return res.status(400).json({
            message: "Mật khẩu mới phải có từ 8 đến 72 ký tự!",
          });
        }

        if (newPassword === oldPassword) {
          return res.status(400).json({
            message: "Mật khẩu mới không được trùng mật khẩu cũ!",
          });
        }

        const existing = await findUserByAnyId(req.params.id);
        if (!existing) {
          return res.status(404).json({ message: "Không tìm thấy người dùng." });
        }

        const userWithPassword = await User.findById(existing._id).select(
          "+password +tokenVersion"
        );
        const isOldMatch = await bcrypt.compare(
          oldPassword,
          userWithPassword.password
        );
        if (!isOldMatch) {
          return res
            .status(400)
            .json({ message: "Mật khẩu hiện tại không đúng!" });
        }

        userWithPassword.password = await bcrypt.hash(newPassword, 10);
        userWithPassword.tokenVersion = (userWithPassword.tokenVersion || 0) + 1;
        await userWithPassword.save();

        return res.json({ success: true, token: signToken(userWithPassword), message: "Đổi mật khẩu thành công!" });
      } catch (error) {
        console.error("[Users] Change password error:", error);
        return res.status(500).json({ message: "Đổi mật khẩu thất bại!" });
      }
    }
  );

  router.patch(
    "/:id/status",
    authenticate,
    requireAdmin,
    async (req, res) => {
      try {
        const nextStatus = req.body?.status;
        if (!["active", "locked", "suspended"].includes(nextStatus)) {
          return res.status(400).json({ message: "Trạng thái không hợp lệ." });
        }

        const user = await findUserByAnyId(req.params.id);
        if (!user) {
          return res.status(404).json({ message: "Không tìm thấy người dùng." });
        }

        user.status = nextStatus;
        await user.save();

        return res.json(toPublicUser(user));
      } catch (error) {
        console.error("[Users] Update status error:", error);
        return res
          .status(500)
          .json({ message: "Không thể cập nhật trạng thái tài khoản." });
      }
    }
  );

  return router;
}

module.exports = { createUsersRouter };
