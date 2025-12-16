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
