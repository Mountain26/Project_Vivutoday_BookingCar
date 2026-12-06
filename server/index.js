const path = require("node:path");
const { randomUUID } = require("node:crypto");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const { rateLimit } = require('express-rate-limit');
const { connectMongoDB, isMongoReady, requireMongoReady } = require("./config/db");
const {
  Station,
  SeatMap,
  Ticket,
  Payment,
  PaymentMethod,
  Banner,
  cleanDoc,
  buildIdFilter,
} = require("./models/collections");
const { createAuthRouter } = require("./routes/auth");
const { createUsersRouter } = require("./routes/users");
const { createChatRouter } = require("./routes/chat");
const { createResourceRouter } = require("./routes/resource");

const server = express();
server.disable('x-powered-by');

server.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',').map(value => value.trim()) : true,
    credentials: true,
    exposedHeaders: ["X-Total-Count"],
  })
);
server.use(express.json({ limit: '1mb' }));
server.use('/auth', rateLimit({ windowMs: 60000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau một phút.' } }));
server.use(['/tickets', '/contacts', '/customerReviews'], rateLimit({ windowMs: 60000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false, message: { message: 'Quá nhiều yêu cầu. Vui lòng thử lại sau một phút.' } }));
server.get('/health', (_req, res) => res.status(isMongoReady() ? 200 : 503).json({ status: isMongoReady() ? 'ok' : 'database_unavailable' }));

const { releaseExpiredHolds } = require('./services/booking');
const { createBookingRouter } = require('./routes/booking');
const { authenticate, requireAdmin } = require('./middleware/auth');

function parseBooleanInput(value, fallback = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes", "y", "on"].includes(normalized)) return true;
    if (["false", "0", "no", "n", "off"].includes(normalized)) return false;
  }
  return fallback;
}

function normalizePosition(input, fallback = 1) {
  const value = Number.parseInt(input, 10);
  if (Number.isFinite(value) && value > 0) {
    return value;
  }
  return fallback;
}

function sortBanners(data, sortKey, order = "asc") {
  if (!sortKey) return data;
  const factor = order.toLowerCase() === "desc" ? -1 : 1;
  return [...data].sort((a, b) => {
    const av = a?.[sortKey];
    const bv = b?.[sortKey];
    if (av == null && bv == null) return 0;
    if (av == null) return -1 * factor;
    if (bv == null) return 1 * factor;
    if (typeof av === "number" && typeof bv === "number") {
      return (av - bv) * factor;
    }
    return (
      String(av).localeCompare(String(bv), "vi", { sensitivity: "accent" }) *
      factor
    );
  });
}

function isValidResourcePath(value) {
  if (typeof value !== "string") return false;
  const normalized = value.trim();
  if (!normalized) return false;
  if (
    normalized.startsWith("http://") ||
    normalized.startsWith("https://") ||
    normalized.startsWith("data:")
  ) {
    return true;
  }
  if (normalized.startsWith("/")) return true;
  if (normalized.startsWith("./") || normalized.startsWith("../")) return true;
  return false;
}

function isValidDateString(value) {
  if (typeof value !== "string") return false;
  const normalized = value.trim();
  if (!normalized) return false;
  const isoPattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!isoPattern.test(normalized)) return false;
  const timestamp = Date.parse(`${normalized}T00:00:00Z`);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === normalized;
}

function validateBannerPayload(payload) {
  const requiredFields = ["title", "subtitle", "imageUrl", "startDate"];
  for (const field of requiredFields) {
    if (typeof payload[field] !== "string" || !payload[field].trim()) {
      return { ok: false, message: `Trường ${field} không hợp lệ.` };
    }
  }

  if (!isValidResourcePath(payload.imageUrl)) {
    return { ok: false, message: "URL hình ảnh không hợp lệ." };
  }

  if (
    typeof payload.position !== "number" ||
    !Number.isInteger(payload.position) ||
    payload.position <= 0
  ) {
    return { ok: false, message: "Vị trí phải là số nguyên dương." };
  }

  if (!isValidDateString(payload.startDate)) {
    return { ok: false, message: "Ngày bắt đầu không hợp lệ." };
  }

  const hasEndDate =
    typeof payload.endDate === "string" && payload.endDate.trim().length > 0;
  if (hasEndDate) {
    if (!isValidDateString(payload.endDate)) {
      return { ok: false, message: "Ngày kết thúc không hợp lệ." };
    }

    const startMs = Date.parse(`${payload.startDate}T00:00:00Z`);
    const endMs = Date.parse(`${payload.endDate}T00:00:00Z`);
    if (endMs < startMs) {
      return {
        ok: false,
        message: "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.",
      };
    }
  }

  return { ok: true };
}

function buildBannerRecord(base, existing = {}) {
  return {
    ...existing,
    title:
      typeof base.title === "string"
        ? base.title.trim()
        : existing.title ?? "",
    subtitle:
      typeof base.subtitle === "string"
        ? base.subtitle.trim()
        : existing.subtitle ?? "",
    imageUrl:
      typeof base.imageUrl === "string"
        ? base.imageUrl.trim()
        : existing.imageUrl ?? "",
    link:
      typeof base.link === "string" ? base.link.trim() : existing.link ?? "",
    position: normalizePosition(
      base.position,
      normalizePosition(existing.position, 1)
    ),
    isActive: parseBooleanInput(
      Object.prototype.hasOwnProperty.call(base, "isActive")
        ? base.isActive
        : existing.isActive,
      existing.isActive ?? true
    ),
    startDate:
      typeof base.startDate === "string" && base.startDate.trim()
        ? base.startDate.trim()
        : typeof existing.startDate === "string"
        ? existing.startDate
        : "",
    endDate:
      typeof base.endDate === "string" && base.endDate.trim()
        ? base.endDate.trim()
        : typeof existing.endDate === "string"
        ? existing.endDate
        : "",
  };
}

server.use("/auth", createAuthRouter());
server.use("/users", createUsersRouter());
server.use("/chat", createChatRouter({ releaseExpiredHolds }));

server.get("/locations", requireMongoReady, async (_req, res) => {
  try {
    const stations = await Station.find().lean();
    const locations = new Set();

    stations.forEach((station) => {
      const value =
        station && typeof station.location === "string"
          ? station.location.trim()
          : "";
      if (value) {
        locations.add(value);
      }
    });

    const sorted = Array.from(locations).sort((a, b) =>
      a.localeCompare(b, "vi", { sensitivity: "accent" })
    );

    return res.json({
      departures: sorted,
      destinations: sorted,
    });
  } catch (error) {
    console.error("Failed to build locations", error);
    return res
      .status(500)
      .json({ message: "Không thể tải danh sách địa điểm." });
  }
});

server.use(createBookingRouter());

server.get("/banners", requireMongoReady, async (req, res) => {
  try {
    const rawBanners = await Banner.find().lean();
    let banners = rawBanners.map(cleanDoc);

    if (Object.prototype.hasOwnProperty.call(req.query, "isActive")) {
      const desired = parseBooleanInput(req.query.isActive, true);
      banners = banners.filter(
        (banner) => parseBooleanInput(banner.isActive, true) === desired
      );
    }

    const sortKey = req.query._sort;
    const order = req.query._order || "asc";
    const sorted = sortBanners(banners, sortKey, order);

    return res.json(sorted);
  } catch (error) {
    console.error("Failed to list banners", error);
    return res.status(500).json({ message: "Không thể tải banner." });
  }
});

server.post("/banners", requireMongoReady, authenticate, requireAdmin, async (req, res) => {
  try {
    const payload = req.body ?? {};
    const record = buildBannerRecord(payload, {});
    const validation = validateBannerPayload(record);
    if (!validation.ok) {
      return res.status(400).json({ message: validation.message });
    }

    const id = payload.id ? String(payload.id) : randomUUID();
    const created = await Banner.create({ ...record, id });

    return res.status(201).json(cleanDoc(created));
  } catch (error) {
    console.error("Failed to create banner", error);
    return res.status(500).json({ message: "Không thể lưu banner." });
  }
});

server.patch("/banners/:id", requireMongoReady, authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body ?? {};

    const existingDoc = await Banner.findOne(buildIdFilter(id)).lean();
    if (!existingDoc) {
      return res.status(404).json({ message: "Không tìm thấy banner." });
    }

    const existing = cleanDoc(existingDoc);
    const updated = buildBannerRecord({ ...existing, ...payload }, existing);
    const validation = validateBannerPayload(updated);
    if (!validation.ok) {
      return res.status(400).json({ message: validation.message });
    }

    const saved = await Banner.findOneAndUpdate(
      { _id: existingDoc._id },
      { $set: updated },
      { returnDocument: 'after' }
    ).lean();

    return res.json(cleanDoc(saved));
  } catch (error) {
    console.error("Failed to update banner", error);
    return res.status(500).json({ message: "Không thể cập nhật banner." });
  }
});

server.delete("/banners/:id", requireMongoReady, authenticate, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Banner.findOneAndDelete(buildIdFilter(id)).lean();
    if (!deleted) {
      return res.status(404).json({ message: "Không tìm thấy banner." });
    }

    return res.status(204).end();
  } catch (error) {
    console.error("Failed to delete banner", error);
    return res.status(500).json({ message: "Không thể xoá banner." });
  }
});

server.use(async (req, _res, next) => {
  if (req.method === "GET") {
    try {
      await releaseExpiredHolds();
    } catch (error) {
      console.warn("releaseExpiredHolds warning:", error.message);
    }
  }
  next();
});

server.get('/seat-availability', requireMongoReady, async (_req, res, next) => {
  try {
    const availability = await SeatMap.aggregate([{ $project: {
      _id: 0, scheduleId: 1,
      availableSeats: { $size: { $filter: { input: { $ifNull: ['$seatCatalog', []] }, as: 'seat', cond: { $eq: ['$$seat.status', 'available'] } } } },
    } }]);
    return res.json(availability);
  } catch (error) { next(error); }
});

server.use(createResourceRouter());

server.use((error, _req, res, _next) => {
  if (error.code === 11000) return res.status(409).json({ message: 'Thông tin đã tồn tại hoặc yêu cầu đã được xử lý. Vui lòng tải lại dữ liệu.' });
  if (error.code === 20) return res.status(503).json({ message: 'Đặt vé cần MongoDB replica set hoặc Atlas để đảm bảo giao dịch an toàn.' });
  if (!error.statusCode) console.error(error);
  res.status(error.statusCode || (error.type === 'entity.parse.failed' ? 400 : 500)).json({ message: error.statusCode ? error.message : 'Không thể xử lý yêu cầu. Vui lòng thử lại.' });
});

const PORT = Number(process.env.PORT ?? 8080);
if (require.main === module) {
  connectMongoDB().then(() => {
    server.listen(PORT, () => console.log(`API running on port ${PORT}`));
    const timer = setInterval(() => releaseExpiredHolds().catch(console.error), 30000);
    timer.unref();
  });
}
module.exports = { server };
