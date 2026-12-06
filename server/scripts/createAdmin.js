const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { User } = require("../models/User");
const { connectMongoDB } = require("../config/db");
(async () => {
  const email = String(process.env.ADMIN_EMAIL || "")
    .trim()
    .toLowerCase();
  const phone = String(process.env.ADMIN_PHONE || "").trim();
  const password = process.env.ADMIN_PASSWORD || "";
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !/^0[35789]\d{8}$/.test(phone) ||
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  )
    throw new Error(
      "Điền ADMIN_EMAIL, ADMIN_PHONE và ADMIN_PASSWORD (8 ký tự trở lên, tối đa 72 byte UTF-8) trong server/.env.",
    );
  if (!(await connectMongoDB())) throw new Error("Không kết nối được MongoDB.");
  await User.init();
  if (await User.exists({ $or: [{ email }, { phone }] }))
    throw new Error(
      "Email hoặc số điện thoại đã tồn tại. Không thay đổi tài khoản hiện có.",
    );
  await User.create({
    email,
    phone,
    password: await bcrypt.hash(password, 12),
    first_name: "Quản trị",
    last_name: "Hệ thống",
    role: "admin",
    status: "active",
  });
  console.log(
    "Đã tạo tài khoản quản trị. Đăng nhập bằng thông tin đã cấu hình.",
  );
})()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
