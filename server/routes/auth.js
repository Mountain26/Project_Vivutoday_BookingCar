const express = require("express");
const bcrypt = require("bcryptjs");
const { requireMongoReady } = require("../config/db");
const { User, toPublicUser } = require("../models/User");
const { authenticate, signToken } = require("../middleware/auth");

const OTP_TTL_MS = 5 * 60 * 1000;
const loginOtpStore = new Map();
const pendingRegistrations = new Map();

function isValidEmail(email) {
  if (typeof email !== "string") return false;
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  const dotIndex = trimmed.lastIndexOf(".");
  return atIndex > 0 && dotIndex > atIndex + 1 && dotIndex < trimmed.length - 1;
}

function isValidPhone(phone) {
  return typeof phone === "string" && /^\d{10}$/.test(phone.trim());
}

function generateOtp() {
  return String(Math.floor(Math.random() * 900000) + 100000);
}

function normalizeIdentifier(identifier) {
  if (typeof identifier !== "string") return "";
  const trimmed = identifier.trim();
  return trimmed.includes("@") ? trimmed.toLowerCase() : trimmed;
}

async function findUserByIdentifier(identifier, includePassword = false) {
  const normalized = normalizeIdentifier(identifier);
  if (!normalized) return null;
  const query = User.findOne({
    $or: [{ email: normalized.toLowerCase() }, { phone: normalized }],
  });
  if (includePassword) {
    query.select("+password");
  }
  return query;
}

function cleanupExpiredEntries() {
  const now = Date.now();
  for (const [key, entry] of loginOtpStore.entries()) {
    if (entry.expiresAt <= now) loginOtpStore.delete(key);
  }
  for (const [key, entry] of pendingRegistrations.entries()) {
    if (entry.expiresAt <= now) pendingRegistrations.delete(key);
  }
}

function clearPendingByPayload(payload) {
  if (!payload) return;
  if (payload.email) pendingRegistrations.delete(payload.email.toLowerCase());
  if (payload.phone) pendingRegistrations.delete(payload.phone);
}

function createAuthRouter() {
  const router = express.Router();

  router.use(requireMongoReady);

  router.post("/login", async (req, res) => {
    try {
      const identifier = normalizeIdentifier(req.body?.identifier);
      const password =
        typeof req.body?.password === "string" ? req.body.password.trim() : "";

      if (!identifier || !password) {
        return res
          .status(400)
          .json({ message: "Vui lòng nhập đầy đủ tài khoản và mật khẩu." });
      }

      const user = await findUserByIdentifier(identifier, true);
      if (!user) {
        return res.status(401).json({ message: "Tài khoản không tồn tại!" });
      }

      if (user.status === "locked" || user.status === "suspended") {
        return res.status(403).json({
          message: "Tài khoản của bạn hiện đang bị khóa hoặc tạm ngưng.",
        });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({ message: "Mật khẩu không đúng!" });
      }

      user.lastLogin = new Date();
      await user.save();

      const token = signToken(user);
      return res.json({
        success: true,
        user: toPublicUser(user),
        token,
      });
    } catch (error) {
      console.error("[Auth] Login error:", error);
      return res
        .status(500)
        .json({ message: "Có lỗi xảy ra khi đăng nhập." });
    }
  });

  router.post("/login/send-otp", async (req, res) => {
    try {
      cleanupExpiredEntries();
      const identifier = normalizeIdentifier(req.body?.identifier);
      if (!identifier) {
        return res
          .status(400)
          .json({ success: false, message: "Vui lòng cung cấp email hoặc số điện thoại." });
      }

      const user = await findUserByIdentifier(identifier, false);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy tài khoản với thông tin này.",
        });
      }

      if (user.status === "locked" || user.status === "suspended") {
        return res.status(403).json({
          success: false,
          message: "Tài khoản của bạn hiện đang bị khóa hoặc tạm ngưng.",
        });
      }

      const otp = generateOtp();
      loginOtpStore.set(identifier, {
        otp,
        userId: String(user._id),
        expiresAt: Date.now() + OTP_TTL_MS,
      });

      return res.json({
        success: true,
        mockOtp: otp,
      });
    } catch (error) {
      console.error("[Auth] Send login OTP error:", error);
      return res
        .status(500)
        .json({ success: false, message: "Không thể gửi mã OTP." });
    }
  });

  router.post("/login/verify-otp", async (req, res) => {
    try {
      cleanupExpiredEntries();
      const identifier = normalizeIdentifier(req.body?.identifier);
      const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";

      if (!identifier || !otp) {
        return res
          .status(400)
          .json({ success: false, message: "Thiếu thông tin xác thực OTP." });
      }

      const entry = loginOtpStore.get(identifier);
      if (!entry || entry.expiresAt <= Date.now()) {
        loginOtpStore.delete(identifier);
        return res.status(400).json({
          success: false,
          message: "OTP không hợp lệ hoặc đã hết hạn.",
        });
      }

      if (entry.otp !== otp) {
        return res.status(400).json({ success: false, message: "OTP không đúng." });
      }

      loginOtpStore.delete(identifier);

      const user = await User.findById(entry.userId);
      if (!user) {
        return res
          .status(404)
          .json({ success: false, message: "Không tìm thấy tài khoản." });
      }

      if (user.status === "locked" || user.status === "suspended") {
        return res.status(403).json({
          success: false,
          message: "Tài khoản của bạn hiện đang bị khóa hoặc tạm ngưng.",
        });
      }

      user.lastLogin = new Date();
      await user.save();

      const token = signToken(user);
      return res.json({
        success: true,
        user: toPublicUser(user),
        token,
      });
    } catch (error) {
      console.error("[Auth] Verify login OTP error:", error);
      return res
        .status(500)
        .json({ success: false, message: "Xác thực OTP thất bại." });
    }
  });

  router.post("/register/send-otp", async (req, res) => {
    try {
      cleanupExpiredEntries();
      const first_name =
        typeof req.body?.first_name === "string" ? req.body.first_name.trim() : "";
      const last_name =
        typeof req.body?.last_name === "string" ? req.body.last_name.trim() : "";
      const email =
        typeof req.body?.email === "string"
          ? req.body.email.trim().toLowerCase()
          : "";
      const phone =
        typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
      const password =
        typeof req.body?.password === "string" ? req.body.password.trim() : "";

      if (!first_name || !last_name || !email || !phone || !password) {
        return res
          .status(400)
          .json({ success: false, message: "Vui lòng điền đầy đủ thông tin đăng ký." });
      }
      if (!isValidEmail(email)) {
        return res
          .status(400)
          .json({ success: false, message: "Email không hợp lệ!" });
      }
      if (!isValidPhone(phone)) {
        return res.status(400).json({
          success: false,
          message: "Số điện thoại không hợp lệ (10 chữ số)!",
        });
      }
      if (password.length < 4) {
        return res.status(400).json({
          success: false,
          message: "Mật khẩu phải có ít nhất 4 ký tự.",
        });
      }

      const [existingEmail, existingPhone] = await Promise.all([
        User.findOne({ email }),
        User.findOne({ phone }),
      ]);

      if (existingEmail) {
        return res
          .status(409)
          .json({ success: false, message: "Email đã tồn tại." });
      }
      if (existingPhone) {
        return res
          .status(409)
          .json({ success: false, message: "Số điện thoại đã tồn tại." });
      }

      const otp = generateOtp();
      const entry = {
        otp,
        payload: { first_name, last_name, email, phone, password },
        expiresAt: Date.now() + OTP_TTL_MS,
      };
      pendingRegistrations.set(email, entry);
      pendingRegistrations.set(phone, entry);

      return res.json({
        success: true,
        mockOtp: otp,
      });
    } catch (error) {
      console.error("[Auth] Register send OTP error:", error);
      return res
        .status(500)
        .json({ success: false, message: "Lỗi khi tạo yêu cầu đăng ký." });
    }
  });

  router.post("/register/verify-otp", async (req, res) => {
    try {
      cleanupExpiredEntries();
      const identifier = normalizeIdentifier(req.body?.identifier);
      const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";

      if (!identifier || !otp) {
        return res
          .status(400)
          .json({ success: false, message: "Thiếu thông tin xác thực OTP." });
      }

      const entry = pendingRegistrations.get(identifier);
      if (!entry || entry.expiresAt <= Date.now()) {
        if (entry) clearPendingByPayload(entry.payload);
        return res.status(400).json({
          success: false,
          message: "OTP đăng ký không hợp lệ hoặc đã hết hạn.",
        });
      }

      if (entry.otp !== otp) {
        return res.status(400).json({ success: false, message: "OTP không đúng." });
      }

      const { payload } = entry;
      clearPendingByPayload(payload);

      const duplicate = await User.findOne({
        $or: [{ email: payload.email }, { phone: payload.phone }],
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Email hoặc số điện thoại đã được đăng ký.",
        });
      }

      const hashedPassword = await bcrypt.hash(payload.password, 10);
      const created = await User.create({
        first_name: payload.first_name,
        last_name: payload.last_name,
        email: payload.email,
        phone: payload.phone,
        password: hashedPassword,
        status: "active",
        role: "customer",
        avatar: "",
        lastLogin: new Date(),
      });

      const token = signToken(created);
      return res.status(201).json({
        success: true,
        user: toPublicUser(created),
        token,
      });
    } catch (error) {
      console.error("[Auth] Register verify OTP error:", error);
      return res
        .status(500)
        .json({ success: false, message: "Không thể hoàn tất đăng ký." });
    }
  });

  router.post("/register/cancel", (req, res) => {
    const identifier = normalizeIdentifier(req.body?.identifier);
    if (identifier) {
      const entry = pendingRegistrations.get(identifier);
      if (entry) {
        clearPendingByPayload(entry.payload);
      } else {
        pendingRegistrations.delete(identifier);
      }
    }
    return res.json({ success: true });
  });

  router.get("/me", authenticate, (req, res) => {
    return res.json({ user: req.authUser });
  });

  return router;
}

module.exports = { createAuthRouter };
