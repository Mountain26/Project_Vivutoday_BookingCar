const path = require("node:path");
const { randomUUID } = require("node:crypto");
const jsonServer = require("json-server");

const HOLD_TIMEOUT_MINUTES = Number(process.env.HOLD_TIMEOUT_MINUTES ?? 10);
const HOLD_TIMEOUT_MS = HOLD_TIMEOUT_MINUTES * 60 * 1000;

const server = jsonServer.create();
const router = jsonServer.router(path.join(__dirname, "db.json"));
const middlewares = jsonServer.defaults();

server.use(middlewares);
server.use(jsonServer.bodyParser);

const RELEASE_LOCK = { active: false };

server.get("/locations", (req, res) => {
  try {
    const db = router.db;
    const stations = db.get("stations").value() ?? [];
    const locations = new Set();

    stations.forEach((station) => {
      const value = station && typeof station.location === "string" ? station.location.trim() : "";
      if (value) {
        locations.add(value);
      }
    });

    const sorted = Array.from(locations).sort((a, b) => a.localeCompare(b, "vi", { sensitivity: "accent" }));

    return res.json({
      departures: sorted,
      destinations: sorted
    });
  } catch (error) {
    console.error("Failed to build locations", error);
    return res.status(500).json({ message: "Không thể tải danh sách địa điểm." });
  }
});

async function releaseExpiredHolds() {
  if (RELEASE_LOCK.active) {
    return;
  }

  RELEASE_LOCK.active = true;
  try {
    const db = router.db;
    const now = Date.now();
    const nowIso = new Date(now).toISOString();

    const tickets = db.get("tickets").value();
    const ticketsById = tickets.reduce((map, ticket) => {
      map[ticket.id] = ticket;
      return map;
    }, {});

    const seatMaps = db.get("seatMaps").value();

    seatMaps.forEach((seatMap) => {
      let mutated = false;

      seatMap.seatCatalog.forEach((seat) => {
        if (seat.status === "holding") {
          const holdExpired = seat.holdExpiresAt && Date.parse(seat.holdExpiresAt) <= now;
          const relatedTicket = seat.heldByTicketId ? ticketsById[seat.heldByTicketId] : undefined;
          const ticketInactive = !relatedTicket || ["cancelled", "expired"].includes(relatedTicket.status);

          if (holdExpired || ticketInactive) {
            seat.status = "available";
            seat.heldByTicketId = null;
            seat.holdExpiresAt = null;
            mutated = true;
          }
        }

        if (seat.status === "booked" && seat.heldByTicketId) {
          const relatedTicket = ticketsById[seat.heldByTicketId];
          if (!relatedTicket || !["paid", "waiting_confirmation"].includes(relatedTicket.status)) {
            seat.status = "available";
            seat.heldByTicketId = null;
            seat.holdExpiresAt = null;
            mutated = true;
          }
        }
      });

      if (mutated) {
        db.get("seatMaps").find({ id: seatMap.id }).assign({ seatCatalog: seatMap.seatCatalog }).value();
      }
    });

    db.get("tickets")
      .filter((ticket) => ticket.status === "pending_payment")
      .value()
      .forEach((ticket) => {
        if (ticket.holdExpiresAt && Date.parse(ticket.holdExpiresAt) <= now) {
          db.get("tickets")
            .find({ id: ticket.id })
            .assign({ status: "expired", updatedAt: nowIso })
            .value();
        }
      });

    await db.write();
  } finally {
    RELEASE_LOCK.active = false;
  }
}

function ensureArray(value) {
  return Array.isArray(value) ? value : [];
}

function ensureBannerCollection(db) {
  if (!db.has("banners").value()) {
    db.set("banners", []).value();
  }
  return db.get("banners");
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
    return String(av).localeCompare(String(bv), "vi", { sensitivity: "accent" }) * factor;
  });
}

function isValidResourcePath(value) {
  if (typeof value !== "string") return false;
  const normalized = value.trim();
  if (!normalized) return false;
  if (normalized.startsWith("http://") || normalized.startsWith("https://") || normalized.startsWith("data:")) {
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

  if (typeof payload.position !== "number" || !Number.isInteger(payload.position) || payload.position <= 0) {
    return { ok: false, message: "Vị trí phải là số nguyên dương." };
  }

  if (!isValidDateString(payload.startDate)) {
    return { ok: false, message: "Ngày bắt đầu không hợp lệ." };
  }

  const hasEndDate = typeof payload.endDate === "string" && payload.endDate.trim().length > 0;
  if (hasEndDate) {
    if (!isValidDateString(payload.endDate)) {
      return { ok: false, message: "Ngày kết thúc không hợp lệ." };
    }

    const startMs = Date.parse(`${payload.startDate}T00:00:00Z`);
    const endMs = Date.parse(`${payload.endDate}T00:00:00Z`);
    if (endMs < startMs) {
      return { ok: false, message: "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu." };
    }
  }

  return { ok: true };
}

function buildBannerRecord(base, existing = {}) {
  const record = {
    ...existing,
    title: typeof base.title === "string" ? base.title.trim() : existing.title ?? "",
    subtitle: typeof base.subtitle === "string" ? base.subtitle.trim() : existing.subtitle ?? "",
    imageUrl: typeof base.imageUrl === "string" ? base.imageUrl.trim() : existing.imageUrl ?? "",
    link: typeof base.link === "string" ? base.link.trim() : existing.link ?? "",
    position: normalizePosition(base.position, normalizePosition(existing.position, 1)),
    isActive: parseBooleanInput(
      Object.prototype.hasOwnProperty.call(base, "isActive") ? base.isActive : existing.isActive,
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
  return record;
}

server.post("/tickets", async (req, res) => {
  try {
    const { scheduleId, seatIds, passengerInfo, totalAmount, paymentMethodId } = req.body ?? {};

    if (!scheduleId || !seatIds || !Array.isArray(seatIds) || !seatIds.length) {
      return res.status(400).json({ message: "Thiếu thông tin lịch trình hoặc ghế." });
    }

    if (!paymentMethodId) {
      return res.status(400).json({ message: "Vui lòng chọn phương thức thanh toán." });
    }

    await releaseExpiredHolds();

    const db = router.db;

    const seatMap = db.get("seatMaps").find({ scheduleId }).value();
    if (!seatMap) {
      return res.status(404).json({ message: "Không tìm thấy sơ đồ ghế." });
    }

    const paymentMethod = db.get("paymentMethods").find({ id: paymentMethodId, active: true }).value();
    if (!paymentMethod) {
      return res.status(404).json({ message: "Phương thức thanh toán không hợp lệ." });
    }

    const targetedSeats = ensureArray(seatIds).map((seatId) => {
      return seatMap.seatCatalog.find((seat) => seat.id === seatId);
    });

    if (targetedSeats.some((seat) => !seat)) {
      return res.status(400).json({ message: "Một hoặc nhiều ghế không tồn tại." });
    }

    const unavailableSeats = targetedSeats.filter((seat) => seat.status !== "available");
    if (unavailableSeats.length) {
      const labels = unavailableSeats.map((seat) => seat.label).join(", ");
      return res.status(409).json({ message: `Ghế ${labels} hiện không còn trống.` });
    }

    const now = new Date();
    const holdExpiresAt = new Date(now.getTime() + HOLD_TIMEOUT_MS).toISOString();

    const ticketId = randomUUID();
    const paymentId = randomUUID();
    const ticketCode = `VVT-${now.getTime()}`;

    targetedSeats.forEach((seat) => {
      seat.status = "holding";
      seat.heldByTicketId = ticketId;
      seat.holdExpiresAt = holdExpiresAt;
    });

    db.get("seatMaps").find({ id: seatMap.id }).assign({ seatCatalog: seatMap.seatCatalog }).value();

    const seatSummary = targetedSeats.map(({ id, label, type }) => ({ id, label, type }));

    const ticketRecord = {
      id: ticketId,
      ticketCode,
      scheduleId,
      seats: seatSummary,
      totalAmount: Number(totalAmount ?? 0),
      passengerInfo,
      status: "pending_payment",
      holdExpiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      paymentId
    };

    db.get("tickets").push(ticketRecord).value();

    const paymentRecord = {
      id: paymentId,
      ticketId,
      paymentMethodId,
      status: "pending",
      amount: Number(totalAmount ?? 0),
      qrCodeUrl: paymentMethod.qrCodeUrl ?? null,
      providerResult: null,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    db.get("payments").push(paymentRecord).value();

    await db.write();

    return res.status(201).json({ ticket: ticketRecord, payment: paymentRecord, paymentMethod });
  } catch (error) {
    console.error("Create ticket error", error);
    return res.status(500).json({ message: "Không thể tạo vé.", detail: error.message });
  }
});

server.get("/banners", (req, res) => {
  try {
    const db = router.db;
    const collection = ensureBannerCollection(db);
    let banners = collection.value();

    if (Object.prototype.hasOwnProperty.call(req.query, "isActive")) {
      const desired = parseBooleanInput(req.query.isActive, true);
      banners = banners.filter((banner) => parseBooleanInput(banner.isActive, true) === desired);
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

server.post("/banners", async (req, res) => {
  try {
    const payload = req.body ?? {};
    const db = router.db;
    const collection = ensureBannerCollection(db);

    const record = buildBannerRecord(payload, {});
    const validation = validateBannerPayload(record);
    if (!validation.ok) {
      return res.status(400).json({ message: validation.message });
    }

    const id = payload.id ? String(payload.id) : randomUUID();
    const newBanner = { ...record, id };

    collection.push(newBanner).value();
    await db.write();

    return res.status(201).json(newBanner);
  } catch (error) {
    console.error("Failed to create banner", error);
    return res.status(500).json({ message: "Không thể lưu banner." });
  }
});

server.patch("/banners/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body ?? {};
    const db = router.db;
    const collection = ensureBannerCollection(db);

    const existing = collection.find({ id }).value();
    if (!existing) {
      return res.status(404).json({ message: "Không tìm thấy banner." });
    }

    const updated = buildBannerRecord({ ...existing, ...payload }, existing);
    const validation = validateBannerPayload(updated);
    if (!validation.ok) {
      return res.status(400).json({ message: validation.message });
    }

    collection.find({ id }).assign(updated).value();
    await db.write();

    return res.json(updated);
  } catch (error) {
    console.error("Failed to update banner", error);
    return res.status(500).json({ message: "Không thể cập nhật banner." });
  }
});

server.delete("/banners/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const db = router.db;
    const collection = ensureBannerCollection(db);

    const existing = collection.find({ id }).value();
    if (!existing) {
      return res.status(404).json({ message: "Không tìm thấy banner." });
    }

    collection.remove({ id }).value();
    await db.write();

    return res.status(204).end();
  } catch (error) {
    console.error("Failed to delete banner", error);
    return res.status(500).json({ message: "Không thể xoá banner." });
  }
});

server.post("/tickets/:ticketId/confirm-payment", async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { providerResult, status: paymentStatus } = req.body ?? {};

    await releaseExpiredHolds();

    const db = router.db;

    const ticket = db.get("tickets").find({ id: ticketId }).value();
    if (!ticket) {
      return res.status(404).json({ message: "Không tìm thấy vé." });
    }

    const payment = db.get("payments").find({ id: ticket.paymentId }).value();
    if (!payment) {
      return res.status(404).json({ message: "Không tìm thấy giao dịch thanh toán." });
    }

    const seatMap = db.get("seatMaps").find({ scheduleId: ticket.scheduleId }).value();
    if (!seatMap) {
      return res.status(404).json({ message: "Không tìm thấy sơ đồ ghế." });
    }

    const now = new Date();
    const nowIso = now.toISOString();

    const seatRecords = ticket.seats.map(({ id }) => seatMap.seatCatalog.find((seat) => seat.id === id)).filter(Boolean);

    if (!seatRecords.length) {
      return res.status(400).json({ message: "Không xác định được ghế để cập nhật." });
    }

    const holdExpired = ticket.holdExpiresAt && Date.parse(ticket.holdExpiresAt) <= now.getTime();

    if ((paymentStatus ?? "success") === "success") {
      if (holdExpired) {
        return res.status(409).json({ message: "Vé đã hết hạn giữ chỗ." });
      }

      seatRecords.forEach((seat) => {
        if (seat.heldByTicketId && seat.heldByTicketId !== ticket.id && seat.status !== "booked") {
          throw new Error(`Ghế ${seat.label} đã giữ cho vé khác.`);
        }
        seat.status = "booked";
        seat.heldByTicketId = ticket.id;
        seat.holdExpiresAt = null;
      });

      db.get("seatMaps").find({ id: seatMap.id }).assign({ seatCatalog: seatMap.seatCatalog }).value();

      db.get("tickets")
        .find({ id: ticket.id })
        .assign({ status: "waiting_confirmation", holdExpiresAt: null, updatedAt: nowIso })
        .value();

      db.get("payments")
        .find({ id: payment.id })
        .assign({
          status: "pending",
          providerResult: providerResult ?? payment.providerResult,
          updatedAt: nowIso
        })
        .value();
    } else {
      seatRecords.forEach((seat) => {
        if (seat.heldByTicketId === ticket.id) {
          seat.status = "available";
          seat.heldByTicketId = null;
          seat.holdExpiresAt = null;
        }
      });

      db.get("seatMaps").find({ id: seatMap.id }).assign({ seatCatalog: seatMap.seatCatalog }).value();

      const nextTicketStatus = paymentStatus === "cancelled" ? "cancelled" : "cancelled";

      db.get("tickets")
        .find({ id: ticket.id })
        .assign({ status: nextTicketStatus, holdExpiresAt: null, updatedAt: nowIso })
        .value();

      db.get("payments")
        .find({ id: payment.id })
        .assign({ status: "failed", providerResult: providerResult ?? payment.providerResult, updatedAt: nowIso })
        .value();
    }

    await db.write();

    const updatedTicket = db.get("tickets").find({ id: ticket.id }).value();
    const updatedPayment = db.get("payments").find({ id: payment.id }).value();

    return res.json({ ticket: updatedTicket, payment: updatedPayment });
  } catch (error) {
    console.error("Confirm payment error", error);
    return res.status(500).json({ message: "Không thể cập nhật thanh toán.", detail: error.message });
  }
});

server.post("/tickets/:ticketId/review", async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { action, providerResult } = req.body ?? {};

    if (!action || !["approve", "reject"].includes(action)) {
      return res.status(400).json({ message: "Hành động không hợp lệ." });
    }

    await releaseExpiredHolds();

    const db = router.db;
    const ticket = db.get("tickets").find({ id: ticketId }).value();
    if (!ticket) {
      return res.status(404).json({ message: "Không tìm thấy vé." });
    }

    if (["cancelled", "expired"].includes(ticket.status)) {
      return res.status(409).json({ message: "Vé đã không còn hiệu lực." });
    }

    const payment = db.get("payments").find({ id: ticket.paymentId }).value();
    if (!payment) {
      return res.status(404).json({ message: "Không tìm thấy giao dịch thanh toán." });
    }

    const seatMap = db.get("seatMaps").find({ scheduleId: ticket.scheduleId }).value();
    if (!seatMap) {
      return res.status(404).json({ message: "Không tìm thấy sơ đồ ghế." });
    }

    const seatRecords = ticket.seats
      .map(({ id }) => seatMap.seatCatalog.find((seat) => seat.id === id))
      .filter(Boolean);

    if (!seatRecords.length) {
      return res.status(400).json({ message: "Không xác định được ghế để cập nhật." });
    }

    const nowIso = new Date().toISOString();

    if (action === "approve") {
      if (ticket.status !== "waiting_confirmation") {
        return res.status(409).json({ message: "Vé chưa gửi yêu cầu xác nhận." });
      }

      seatRecords.forEach((seat) => {
        seat.status = "booked";
        seat.heldByTicketId = ticket.id;
        seat.holdExpiresAt = null;
      });

      db.get("seatMaps").find({ id: seatMap.id }).assign({ seatCatalog: seatMap.seatCatalog }).value();

      db.get("tickets")
        .find({ id: ticket.id })
        .assign({ status: "paid", updatedAt: nowIso })
        .value();

      db.get("payments")
        .find({ id: payment.id })
        .assign({ status: "success", providerResult: providerResult ?? payment.providerResult, updatedAt: nowIso })
        .value();
    } else {
      if (ticket.status !== "waiting_confirmation") {
        return res.status(409).json({ message: "Vé chưa gửi yêu cầu xác nhận." });
      }

      seatRecords.forEach((seat) => {
        if (seat.heldByTicketId === ticket.id) {
          seat.status = "available";
          seat.heldByTicketId = null;
          seat.holdExpiresAt = null;
        }
      });

      db.get("seatMaps").find({ id: seatMap.id }).assign({ seatCatalog: seatMap.seatCatalog }).value();

      db.get("tickets")
        .find({ id: ticket.id })
        .assign({ status: "cancelled", updatedAt: nowIso })
        .value();

      db.get("payments")
        .find({ id: payment.id })
        .assign({ status: "failed", providerResult: providerResult ?? payment.providerResult, updatedAt: nowIso })
        .value();
    }

    await db.write();

    const updatedTicket = db.get("tickets").find({ id: ticket.id }).value();
    const updatedPayment = db.get("payments").find({ id: payment.id }).value();

    return res.json({ ticket: updatedTicket, payment: updatedPayment });
  } catch (error) {
    console.error("Review ticket error", error);
    return res.status(500).json({ message: "Không thể cập nhật trạng thái vé.", detail: error.message });
  }
});

server.post("/tickets/:ticketId/cancel", async (req, res) => {
  try {
    const { ticketId } = req.params;

    await releaseExpiredHolds();

    const db = router.db;
    const ticket = db.get("tickets").find({ id: ticketId }).value();

    if (!ticket) {
      return res.status(404).json({ message: "Không tìm thấy vé." });
    }

    if (["cancelled", "expired"].includes(ticket.status)) {
      return res.json({ ticket });
    }

    const seatMap = db.get("seatMaps").find({ scheduleId: ticket.scheduleId }).value();
    if (seatMap) {
      let mutated = false;
      seatMap.seatCatalog.forEach((seat) => {
        if (seat.heldByTicketId === ticket.id) {
          seat.status = "available";
          seat.heldByTicketId = null;
          seat.holdExpiresAt = null;
          mutated = true;
        }
      });

      if (mutated) {
        db.get("seatMaps").find({ id: seatMap.id }).assign({ seatCatalog: seatMap.seatCatalog }).value();
      }
    }

    const nowIso = new Date().toISOString();

    db.get("tickets")
      .find({ id: ticket.id })
      .assign({ status: "cancelled", holdExpiresAt: null, updatedAt: nowIso })
      .value();

    db.get("payments")
      .find({ id: ticket.paymentId })
      .assign({ status: "failed", updatedAt: nowIso })
      .value();

    await db.write();

    const updatedTicket = db.get("tickets").find({ id: ticket.id }).value();

    return res.json({ ticket: updatedTicket });
  } catch (error) {
    console.error("Cancel ticket error", error);
    return res.status(500).json({ message: "Không thể hủy vé.", detail: error.message });
  }
});

server.post("/maintenance/release-expired-holds", async (_req, res) => {
  try {
    await releaseExpiredHolds();
    return res.json({ success: true });
  } catch (error) {
    console.error("Maintenance release error", error);
    return res.status(500).json({ message: "Không thể thu hồi ghế hết hạn.", detail: error.message });
  }
});

server.use(async (req, _res, next) => {
  if (req.method === "GET") {
    await releaseExpiredHolds();
  }
  next();
});

server.use(router);

const PORT = Number(process.env.PORT ?? 8080);

server.listen(PORT, () => {
  console.log(`JSON Server with seat management running on port ${PORT}`);
});
