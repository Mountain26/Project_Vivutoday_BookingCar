const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    legacyId: {
      type: Number,
      index: true,
      sparse: true,
    },
    first_name: {
      type: String,
      required: true,
      trim: true,
    },
    last_name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    tokenVersion: { type: Number, default: 0, select: false },
    avatar: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["active", "locked", "suspended"],
      default: "active",
    },
    role: {
      type: String,
      enum: ["customer", "admin", "bus_company"],
      default: "customer",
    },
    lastLogin: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

function formatDateOnly(dateValue) {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function toPublicUser(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: String(obj._id),
    legacyId: obj.legacyId ?? null,
    first_name: obj.first_name || "",
    last_name: obj.last_name || "",
    email: obj.email || "",
    phone: obj.phone || "",
    avatar: obj.avatar || "",
    status: obj.status || "active",
    role: obj.role || "customer",
    lastLogin: obj.lastLogin ? new Date(obj.lastLogin).toISOString() : null,
    created_at: formatDateOnly(obj.createdAt),
    updated_at: formatDateOnly(obj.updatedAt),
  };
}

const User = mongoose.models.User || mongoose.model("User", userSchema);

module.exports = {
  User,
  toPublicUser,
};
