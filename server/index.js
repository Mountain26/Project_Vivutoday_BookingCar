const path = require("node:path");
const { randomUUID } = require("node:crypto");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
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

const HOLD_TIMEOUT_MINUTES = Number(process.env.HOLD_TIMEOUT_MINUTES ?? 10);
const HOLD_TIMEOUT_MS = HOLD_TIMEOUT_MINUTES * 60 * 1000;

const server = express();

server.use(
  cors({
    origin: true,
    credentials: true,
    exposedHeaders: ["X-Total-Count"],
  })
);
server.use(express.json({ limit: "10mb" }));

const RELEASE_LOCK = { active: false };

async function releaseExpiredHolds() {
  if (!isMongoReady() || RELEASE_LOCK.active) {
    return;
  }

  RELEASE_LOCK.active = true;
  try {
    const now = Date.now();
    const nowIso = new Date(now).toISOString();

    const [tickets, seatMaps] = await Promise.all([
      Ticket.find().lean(),
      SeatMap.find().lean(),
    ]);

    const ticketsById = tickets.reduce((map, ticket) => {
      map[String(ticket.id)] = ticket;
      return map;
    }, {});

    for (const seatMap of seatMaps) {
      let mutated = false;
      const catalog = Array.isArray(seatMap.seatCatalog) ? seatMap.seatCatalog : [];

      catalog.forEach((seat) => {
        if (seat.status === "holding") {
          const holdExpired =
            seat.holdExpiresAt && Date.parse(seat.holdExpiresAt) <= now;
          const relatedTicket = seat.heldByTicketId
            ? ticketsById[String(seat.heldByTicketId)]
            : undefined;
          const ticketInactive =
            !relatedTicket ||
            ["cancelled", "expired"].includes(relatedTicket.status);

          if (holdExpired || ticketInactive) {
            seat.status = "available";
            seat.heldByTicketId = null;
            seat.holdExpiresAt = null;
            mutated = true;
          }
        }

        if (seat.status === "booked" && seat.heldByTicketId) {
          const relatedTicket = ticketsById[String(seat.heldByTicketId)];
          if (
            !relatedTicket ||
            !["paid", "waiting_confirmation"].includes(relatedTicket.status)
          ) {
            seat.status = "available";
            seat.heldByTicketId = null;
            seat.holdExpiresAt = null;
            mutated = true;
          }
        }
      });

      if (mutated) {
        await SeatMap.updateOne(
          { _id: seatMap._id },
          { $set: { seatCatalog: catalog } }
        );
      }
    }

    const expiredTicketIds = tickets
      .filter(
        (ticket) =>
          ticket.status === "pending_payment" &&
          ticket.holdExpiresAt &&
          Date.parse(ticket.holdExpiresAt) <= now
      )
      .map((ticket) => ticket._id);

    if (expiredTicketIds.length) {
      await Ticket.updateMany(
        { _id: { $in: expiredTicketIds } },
        { $set: { status: "expired", updatedAt: nowIso } }
      );
    }
  } finally {
    RELEASE_LOCK.active = false;
  }
}

function ensureArray(value) {
  return Array.isArray(value) ? value : [];
}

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
  return Number.isNaN(timestamp) === false;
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

server.post("/tickets", requireMongoReady, async (req, res) => {
  try {
    const { scheduleId, seatIds, passengerInfo, totalAmount, paymentMethodId } =
      req.body ?? {};

    if (!scheduleId || !seatIds || !Array.isArray(seatIds) || !seatIds.length) {
      return res
        .status(400)
        .json({ message: "Thiếu thông tin lịch trình hoặc ghế." });
    }

    if (!paymentMethodId) {
      return res
        .status(400)
        .json({ message: "Vui lòng chọn phương thức thanh toán." });
    }

    await releaseExpiredHolds();

    const scheduleCandidates = [String(scheduleId)];
    if (!Number.isNaN(Number(scheduleId))) {
      scheduleCandidates.push(Number(scheduleId));
    }

    const seatMap = await SeatMap.findOne({
      scheduleId: { $in: scheduleCandidates },
    }).lean();
    if (!seatMap) {
      return res.status(404).json({ message: "Không tìm thấy sơ đồ ghế." });
    }

    const paymentMethodDoc = await PaymentMethod.findOne({
      ...buildIdFilter(paymentMethodId),
      $or: [{ active: true }, { isActive: true }],
    }).lean();
    if (!paymentMethodDoc) {
      return res
        .status(404)
        .json({ message: "Phương thức thanh toán không hợp lệ." });
    }
    const paymentMethod = cleanDoc(paymentMethodDoc);

    const catalog = Array.isArray(seatMap.seatCatalog) ? seatMap.seatCatalog : [];
    const targetedSeats = ensureArray(seatIds).map((seatId) =>
      catalog.find((seat) => seat.id === seatId)
    );

    if (targetedSeats.some((seat) => !seat)) {
      return res
        .status(400)
        .json({ message: "Một hoặc nhiều ghế không tồn tại." });
    }

    const unavailableSeats = targetedSeats.filter(
      (seat) => seat.status !== "available"
    );
    if (unavailableSeats.length) {
      const labels = unavailableSeats.map((seat) => seat.label).join(", ");
      return res
        .status(409)
        .json({ message: `Ghế ${labels} hiện không còn trống.` });
    }

    const now = new Date();
    const holdExpiresAt = new Date(
      now.getTime() + HOLD_TIMEOUT_MS
    ).toISOString();

    const ticketId = randomUUID();
    const paymentId = randomUUID();
    const ticketCode = `VVT-${now.getTime()}`;

    targetedSeats.forEach((seat) => {
      seat.status = "holding";
      seat.heldByTicketId = ticketId;
      seat.holdExpiresAt = holdExpiresAt;
    });

    await SeatMap.updateOne(
      { _id: seatMap._id },
      { $set: { seatCatalog: catalog } }
    );

    const seatSummary = targetedSeats.map(({ id, label, type }) => ({
      id,
      label,
      type,
    }));

    const ticketRecord = {
      id: ticketId,
      ticketCode,
      scheduleId: String(scheduleId),
      seats: seatSummary,
      totalAmount: Number(totalAmount ?? 0),
      passengerInfo,
      status: "pending_payment",
      holdExpiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      paymentId,
    };

    const paymentRecord = {
      id: paymentId,
      ticketId,
      paymentMethodId,
      status: "pending",
      amount: Number(totalAmount ?? 0),
      qrCodeUrl: paymentMethod.qrCodeUrl ?? null,
      providerResult: null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };

    await Promise.all([
      Ticket.create(ticketRecord),
      Payment.create(paymentRecord),
    ]);

    return res.status(201).json({
      ticket: ticketRecord,
      payment: paymentRecord,
      paymentMethod,
    });
  } catch (error) {
    console.error("Create ticket error", error);
    return res
      .status(500)
      .json({ message: "Không thể tạo vé.", detail: error.message });
  }
});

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

server.post("/banners", requireMongoReady, async (req, res) => {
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

server.patch("/banners/:id", requireMongoReady, async (req, res) => {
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
      { new: true }
    ).lean();

    return res.json(cleanDoc(saved));
  } catch (error) {
    console.error("Failed to update banner", error);
    return res.status(500).json({ message: "Không thể cập nhật banner." });
  }
});

server.delete("/banners/:id", requireMongoReady, async (req, res) => {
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

server.post(
  "/tickets/:ticketId/confirm-payment",
  requireMongoReady,
  async (req, res) => {
    try {
      const { ticketId } = req.params;
      const { providerResult, status: paymentStatus } = req.body ?? {};

      await releaseExpiredHolds();

      const ticket = await Ticket.findOne(buildIdFilter(ticketId)).lean();
      if (!ticket) {
        return res.status(404).json({ message: "Không tìm thấy vé." });
      }

      const payment = await Payment.findOne(
        buildIdFilter(ticket.paymentId)
      ).lean();
      if (!payment) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy giao dịch thanh toán." });
      }

      const scheduleCandidates = [String(ticket.scheduleId)];
      if (!Number.isNaN(Number(ticket.scheduleId))) {
        scheduleCandidates.push(Number(ticket.scheduleId));
      }

      const seatMap = await SeatMap.findOne({
        scheduleId: { $in: scheduleCandidates },
      }).lean();
      if (!seatMap) {
        return res.status(404).json({ message: "Không tìm thấy sơ đồ ghế." });
      }

      const now = new Date();
      const nowIso = now.toISOString();

      const catalog = Array.isArray(seatMap.seatCatalog)
        ? seatMap.seatCatalog
        : [];
      const seatRecords = ensureArray(ticket.seats)
        .map(({ id }) => catalog.find((seat) => seat.id === id))
        .filter(Boolean);

      if (!seatRecords.length) {
        return res
          .status(400)
          .json({ message: "Không xác định được ghế để cập nhật." });
      }

      const holdExpired =
        ticket.holdExpiresAt &&
        Date.parse(ticket.holdExpiresAt) <= now.getTime();

      let nextTicketUpdate;
      let nextPaymentUpdate;

      if ((paymentStatus ?? "success") === "success") {
        if (holdExpired) {
          return res.status(409).json({ message: "Vé đã hết hạn giữ chỗ." });
        }

        seatRecords.forEach((seat) => {
          if (
            seat.heldByTicketId &&
            seat.heldByTicketId !== ticket.id &&
            seat.status !== "booked"
          ) {
            throw new Error(`Ghế ${seat.label} đã giữ cho vé khác.`);
          }
          seat.status = "booked";
          seat.heldByTicketId = ticket.id;
          seat.holdExpiresAt = null;
        });

        nextTicketUpdate = {
          status: "waiting_confirmation",
          holdExpiresAt: null,
          updatedAt: nowIso,
        };
        nextPaymentUpdate = {
          status: "pending",
          providerResult: providerResult ?? payment.providerResult,
          updatedAt: nowIso,
        };
      } else {
        seatRecords.forEach((seat) => {
          if (seat.heldByTicketId === ticket.id) {
            seat.status = "available";
            seat.heldByTicketId = null;
            seat.holdExpiresAt = null;
          }
        });

        nextTicketUpdate = {
          status: "cancelled",
          holdExpiresAt: null,
          updatedAt: nowIso,
        };
        nextPaymentUpdate = {
          status: "failed",
          providerResult: providerResult ?? payment.providerResult,
          updatedAt: nowIso,
        };
      }

      const [, updatedTicket, updatedPayment] = await Promise.all([
        SeatMap.updateOne(
          { _id: seatMap._id },
          { $set: { seatCatalog: catalog } }
        ),
        Ticket.findOneAndUpdate(
          { _id: ticket._id },
          { $set: nextTicketUpdate },
          { new: true }
        ).lean(),
        Payment.findOneAndUpdate(
          { _id: payment._id },
          { $set: nextPaymentUpdate },
          { new: true }
        ).lean(),
      ]);

      return res.json({
        ticket: cleanDoc(updatedTicket),
        payment: cleanDoc(updatedPayment),
      });
    } catch (error) {
      console.error("Confirm payment error", error);
      return res.status(500).json({
        message: "Không thể cập nhật thanh toán.",
        detail: error.message,
      });
    }
  }
);

server.post(
  "/tickets/:ticketId/review",
  requireMongoReady,
  async (req, res) => {
    try {
      const { ticketId } = req.params;
      const { action, providerResult } = req.body ?? {};

      if (!action || !["approve", "reject"].includes(action)) {
        return res.status(400).json({ message: "Hành động không hợp lệ." });
      }

      await releaseExpiredHolds();

      const ticket = await Ticket.findOne(buildIdFilter(ticketId)).lean();
      if (!ticket) {
        return res.status(404).json({ message: "Không tìm thấy vé." });
      }

      if (["cancelled", "expired"].includes(ticket.status)) {
        return res
          .status(409)
          .json({ message: "Vé đã không còn hiệu lực." });
      }

      const payment = await Payment.findOne(
        buildIdFilter(ticket.paymentId)
      ).lean();
      if (!payment) {
        return res
          .status(404)
          .json({ message: "Không tìm thấy giao dịch thanh toán." });
      }

      const scheduleCandidates = [String(ticket.scheduleId)];
      if (!Number.isNaN(Number(ticket.scheduleId))) {
        scheduleCandidates.push(Number(ticket.scheduleId));
      }

      const seatMap = await SeatMap.findOne({
        scheduleId: { $in: scheduleCandidates },
      }).lean();
      if (!seatMap) {
        return res.status(404).json({ message: "Không tìm thấy sơ đồ ghế." });
      }

      const catalog = Array.isArray(seatMap.seatCatalog)
        ? seatMap.seatCatalog
        : [];
      const seatRecords = ensureArray(ticket.seats)
        .map(({ id }) => catalog.find((seat) => seat.id === id))
        .filter(Boolean);

      if (!seatRecords.length) {
        return res
          .status(400)
          .json({ message: "Không xác định được ghế để cập nhật." });
      }

      if (ticket.status !== "waiting_confirmation") {
        return res
          .status(409)
          .json({ message: "Vé chưa gửi yêu cầu xác nhận." });
      }

      const nowIso = new Date().toISOString();
      let nextTicketUpdate;
      let nextPaymentUpdate;

      if (action === "approve") {
        seatRecords.forEach((seat) => {
          seat.status = "booked";
          seat.heldByTicketId = ticket.id;
          seat.holdExpiresAt = null;
        });
        nextTicketUpdate = { status: "paid", updatedAt: nowIso };
        nextPaymentUpdate = {
          status: "success",
          providerResult: providerResult ?? payment.providerResult,
          updatedAt: nowIso,
        };
      } else {
        seatRecords.forEach((seat) => {
          if (seat.heldByTicketId === ticket.id) {
            seat.status = "available";
            seat.heldByTicketId = null;
            seat.holdExpiresAt = null;
          }
        });
        nextTicketUpdate = { status: "cancelled", updatedAt: nowIso };
        nextPaymentUpdate = {
          status: "failed",
          providerResult: providerResult ?? payment.providerResult,
          updatedAt: nowIso,
        };
      }

      const [, updatedTicket, updatedPayment] = await Promise.all([
        SeatMap.updateOne(
          { _id: seatMap._id },
          { $set: { seatCatalog: catalog } }
        ),
        Ticket.findOneAndUpdate(
          { _id: ticket._id },
          { $set: nextTicketUpdate },
          { new: true }
        ).lean(),
        Payment.findOneAndUpdate(
          { _id: payment._id },
          { $set: nextPaymentUpdate },
          { new: true }
        ).lean(),
      ]);

      return res.json({
        ticket: cleanDoc(updatedTicket),
        payment: cleanDoc(updatedPayment),
      });
    } catch (error) {
      console.error("Review ticket error", error);
      return res.status(500).json({
        message: "Không thể cập nhật trạng thái vé.",
        detail: error.message,
      });
    }
  }
);

server.post(
  "/tickets/:ticketId/cancel",
  requireMongoReady,
  async (req, res) => {
    try {
      const { ticketId } = req.params;

      await releaseExpiredHolds();

      const ticket = await Ticket.findOne(buildIdFilter(ticketId)).lean();
      if (!ticket) {
        return res.status(404).json({ message: "Không tìm thấy vé." });
      }

      if (["cancelled", "expired"].includes(ticket.status)) {
        return res.json({ ticket: cleanDoc(ticket) });
      }

      const scheduleCandidates = [String(ticket.scheduleId)];
      if (!Number.isNaN(Number(ticket.scheduleId))) {
        scheduleCandidates.push(Number(ticket.scheduleId));
      }

      const seatMap = await SeatMap.findOne({
        scheduleId: { $in: scheduleCandidates },
      }).lean();

      if (seatMap) {
        let mutated = false;
        const catalog = Array.isArray(seatMap.seatCatalog)
          ? seatMap.seatCatalog
          : [];
        catalog.forEach((seat) => {
          if (seat.heldByTicketId === ticket.id) {
            seat.status = "available";
            seat.heldByTicketId = null;
            seat.holdExpiresAt = null;
            mutated = true;
          }
        });

        if (mutated) {
          await SeatMap.updateOne(
            { _id: seatMap._id },
            { $set: { seatCatalog: catalog } }
          );
        }
      }

      const nowIso = new Date().toISOString();

      const [updatedTicket] = await Promise.all([
        Ticket.findOneAndUpdate(
          { _id: ticket._id },
          {
            $set: {
              status: "cancelled",
              holdExpiresAt: null,
              updatedAt: nowIso,
            },
          },
          { new: true }
        ).lean(),
        ticket.paymentId
          ? Payment.updateOne(buildIdFilter(ticket.paymentId), {
              $set: { status: "failed", updatedAt: nowIso },
            })
          : Promise.resolve(),
      ]);

      return res.json({ ticket: cleanDoc(updatedTicket) });
    } catch (error) {
      console.error("Cancel ticket error", error);
      return res
        .status(500)
        .json({ message: "Không thể hủy vé.", detail: error.message });
    }
  }
);

server.post(
  "/maintenance/release-expired-holds",
  requireMongoReady,
  async (_req, res) => {
    try {
      await releaseExpiredHolds();
      return res.json({ success: true });
    } catch (error) {
      console.error("Maintenance release error", error);
      return res.status(500).json({
        message: "Không thể thu hồi ghế hết hạn.",
        detail: error.message,
      });
    }
  }
);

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

server.use(createResourceRouter());

const PORT = Number(process.env.PORT ?? 8080);

connectMongoDB().finally(() => {
  server.listen(PORT, () => {
    console.log(
      `Express server with MongoDB Atlas running on port ${PORT}`
    );
  });
});
