const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { User, toPublicUser } = require("../models/User");

let warnedMissingSecret = false;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET && process.env.JWT_SECRET.trim();
  if (secret) return secret;
  if (!warnedMissingSecret) {
    console.warn(
      "[Auth] Chưa đặt JWT_SECRET trong server/.env, đang dùng secret mặc định cho môi trường dev."
    );
    warnedMissingSecret = true;
  }
  return "vivutoday_dev_jwt_secret_change_in_env";
}

function signToken(user) {
  const payload = {
    sub: String(user._id || user.id),
    role: user.role || "customer",
    email: user.email,
  };
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

async function findUserByAnyId(idParam) {
  if (!idParam) return null;
  const raw = String(idParam).trim();
  if (mongoose.Types.ObjectId.isValid(raw)) {
    const byObjectId = await User.findById(raw);
    if (byObjectId) return byObjectId;
  }
  const num = Number(raw);
  if (Number.isInteger(num) && num > 0) {
    return User.findOne({ legacyId: num });
  }
  return null;
}

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ message: "Vui lòng đăng nhập để tiếp tục." });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.sub);
    if (!user) {
      return res.status(401).json({ message: "Phiên đăng nhập không hợp lệ." });
    }

    if (user.status === "locked" || user.status === "suspended") {
      return res.status(403).json({
        message: "Tài khoản của bạn hiện đang bị khóa hoặc tạm ngưng.",
      });
    }

    req.authUser = toPublicUser(user);
    req.authUserDoc = user;
    return next();
  } catch (error) {
    return res
      .status(401)
      .json({ message: "Phiên đăng nhập đã hết hạn hoặc không hợp lệ." });
  }
}

function requireAdmin(req, res, next) {
  if (!req.authUser || req.authUser.role !== "admin") {
    return res
      .status(403)
      .json({ message: "Bạn không có quyền thực hiện thao tác này." });
  }
  return next();
}

function requireSelfOrAdmin(req, res, next) {
  if (!req.authUser) {
    return res.status(401).json({ message: "Chưa xác thực." });
  }
  if (req.authUser.role === "admin") {
    return next();
  }
  const targetId = String(req.params.id || "").trim();
  const isSelfObjectId = req.authUser.id === targetId;
  const isSelfLegacyId =
    req.authUser.legacyId != null && String(req.authUser.legacyId) === targetId;

  if (!isSelfObjectId && !isSelfLegacyId) {
    return res
      .status(403)
      .json({ message: "Bạn không có quyền truy cập tài nguyên của người khác." });
  }
  return next();
}

module.exports = {
  signToken,
  findUserByAnyId,
  authenticate,
  requireAdmin,
  requireSelfOrAdmin,
};
