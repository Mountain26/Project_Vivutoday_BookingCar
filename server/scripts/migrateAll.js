const path = require("node:path");
const fs = require("node:fs");
const { randomUUID } = require("node:crypto");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { connectMongoDB } = require("../config/db");
const { User } = require("../models/User");
const {
  COLLECTION_NAMES,
  MODELS_BY_RESOURCE,
  buildIdFilter,
} = require("../models/collections");

function isBcryptHash(value) {
  return typeof value === "string" && /^\$2[aby]\$\d{2}\$/.test(value);
}

async function migrateUsersFromRaw(raw) {
  const users = Array.isArray(raw.users) ? raw.users : [];
  const roles = Array.isArray(raw.roles) ? raw.roles : [];
  const userRoles = Array.isArray(raw.user_role) ? raw.user_role : [];

  const roleNameById = new Map();
  roles.forEach((r) => {
    if (r && r.id != null && r.role_name) {
      roleNameById.set(Number(r.id), String(r.role_name));
    }
  });

  const roleNameByUserId = new Map();
  userRoles.forEach((ur) => {
    if (ur && ur.user_id != null && ur.role_id != null) {
      const roleName = roleNameById.get(Number(ur.role_id));
      if (roleName) {
        roleNameByUserId.set(Number(ur.user_id), roleName);
      }
    }
  });

  let created = 0;
  let updated = 0;

  for (const item of users) {
    if (!item || !item.email) continue;

    const email = String(item.email).trim().toLowerCase();
    const phone = String(item.phone || "").trim();
    const rawPassword = String(item.password || "123456");
    const hashedPassword = isBcryptHash(rawPassword)
      ? rawPassword
      : await bcrypt.hash(rawPassword, 10);

    const role = roleNameByUserId.get(Number(item.id)) || "customer";
    const status = ["active", "locked", "suspended"].includes(item.status)
      ? item.status
      : "active";

    const existing = await User.findOne({ $or: [{ email }, { phone }] });

    if (existing) {
      existing.legacyId = Number(item.id) || existing.legacyId;
      existing.first_name = item.first_name || existing.first_name;
      existing.last_name = item.last_name || existing.last_name;
      existing.avatar = item.avatar ?? existing.avatar ?? "";
      existing.role = role;
      existing.status = status;
      await existing.save();
      updated += 1;
    } else {
      await User.create({
        legacyId: Number(item.id) || undefined,
        first_name: item.first_name || "User",
        last_name: item.last_name || "VivuToday",
        email,
        phone,
        password: hashedPassword,
        avatar: item.avatar || "",
        status,
        role,
        createdAt: item.created_at ? new Date(item.created_at) : new Date(),
        updatedAt: item.updated_at ? new Date(item.updated_at) : new Date(),
      });
      created += 1;
    }
  }

  console.log(`[Migrate: users] Thêm mới: ${created}, Cập nhật: ${updated}`);
}

async function migrateAllCollections() {
  const conn = await connectMongoDB();
  if (!conn) {
    console.error(
      "[Migrate] Không thể kết nối MongoDB. Hãy kiểm tra MONGODB_URI trong server/.env."
    );
    process.exit(1);
  }

  const dbPath = path.join(__dirname, "..", "db.json");
  const raw = JSON.parse(fs.readFileSync(dbPath, "utf8"));

  await migrateUsersFromRaw(raw);

  for (const collectionName of COLLECTION_NAMES) {
    const Model = MODELS_BY_RESOURCE[collectionName];
    const items = Array.isArray(raw[collectionName]) ? raw[collectionName] : [];

    let created = 0;
    let updated = 0;

    for (const item of items) {
      if (!item || typeof item !== "object") continue;
      const doc = { ...item };
      delete doc._id;

      if (doc.id === undefined || doc.id === null || doc.id === "") {
        doc.id = randomUUID();
      }

      const existing = await Model.findOne(buildIdFilter(doc.id)).lean();
      if (existing) {
        await Model.findOneAndReplace({ _id: existing._id }, doc);
        updated += 1;
      } else {
        await Model.create(doc);
        created += 1;
      }
    }

    console.log(
      `[Migrate: ${collectionName}] Thêm mới: ${created}, Cập nhật: ${updated}`
    );
  }

  console.log("[Migrate] Hoàn tất đẩy toàn bộ dữ liệu từ db.json lên MongoDB!");
  await mongoose.disconnect();
}

migrateAllCollections().catch(async (err) => {
  console.error("[Migrate] Lỗi migrate:", err);
  await mongoose.disconnect();
  process.exit(1);
});
