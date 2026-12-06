const { randomUUID } = require("node:crypto");
const {
  Route,
  Schedule,
  SeatMap,
  Ticket,
  Order,
  Company,
  Station,
  Payment,
  PaymentMethod,
  cleanDoc,
  buildIdFilter,
} = require("../models/collections");
const { normalizeVi, getVietnamTimeContext } = require("./promptManager");

const MAX_SEATS_PER_BOOKING = 4;

const ChatToolNames = {
  GET_ALL_ROUTES: "getAllRoutes",
  SEARCH_AVAILABLE_TRIPS: "searchAvailableTrips",
  GET_SCHEDULE_DETAILS: "getScheduleDetails",
  GET_BOOKING_QUOTE: "getBookingQuote",
  PREPARE_BOOKING: "prepareBooking",
  LOOKUP_TICKET: "lookupTicket",
  GET_COMPANIES_AND_STATIONS: "getCompaniesAndStations",
};

const ALLOWED_TOOLS = new Set(Object.values(ChatToolNames));

function normalizePhone(input) {
  return String(input || "")
    .replace(/\D/g, "")
    .replace(/^84/, "0");
}

function getTicketStatusLabel(status, isEnglish = false) {
  if (isEnglish) {
    switch (status) {
      case "paid":
        return "Paid";
      case "confirmed":
        return "Confirmed";
      case "waiting_confirmation":
        return "Waiting Confirmation";
      case "pending_payment":
      case "pending":
        return "Pending Payment";
      case "cancelled":
        return "Cancelled";
      case "expired":
        return "Expired";
      default:
        return status || "Processing";
    }
  }
  switch (status) {
    case "paid":
      return "Đã thanh toán";
    case "confirmed":
      return "Đã xác nhận";
    case "waiting_confirmation":
      return "Chờ xác nhận thanh toán";
    case "pending_payment":
    case "pending":
      return "Chờ thanh toán";
    case "cancelled":
      return "Đã hủy";
    case "expired":
      return "Đã hết hạn giữ chỗ";
    default:
      return status || "Đang xử lý";
  }
}

function matchesLocationKeywords(textNorm, queryNorm) {
  if (!queryNorm) return true;
  if (textNorm.includes(queryNorm)) return true;
  const aliases = {
    hn: "ha noi",
    hanoi: "ha noi",
    hp: "hai phong",
    haiphong: "hai phong",
    hcm: "ho chi minh",
    tphcm: "ho chi minh",
    saigon: "ho chi minh",
    "sai gon": "ho chi minh",
    quynhon: "quy nhon",
    vungtau: "vung tau",
    danang: "da nang",
    dalat: "da lat",
  };
  const mapped = aliases[queryNorm] || queryNorm;
  return textNorm.includes(mapped);
}

function buildSeatSummary(seatMap) {
  const catalog = Array.isArray(seatMap?.seatCatalog)
    ? seatMap.seatCatalog
    : [];
  const availableNormal = [];
  const availableVip = [];
  let holdingCount = 0;
  let bookedCount = 0;

  for (const seat of catalog) {
    if (seat.status === "available") {
      if (seat.type === "vip") {
        availableVip.push({ id: seat.id, label: seat.label || seat.id });
      } else {
        availableNormal.push({ id: seat.id, label: seat.label || seat.id });
      }
    } else if (seat.status === "holding") {
      holdingCount += 1;
    } else if (seat.status === "booked") {
      bookedCount += 1;
    }
  }

  return {
    totalSeats: catalog.length,
    availableNormalCount: availableNormal.length,
    availableVipCount: availableVip.length,
    totalAvailableCount: availableNormal.length + availableVip.length,
    holdingCount,
    bookedCount,
    availableNormalSeats: availableNormal,
    availableVipSeats: availableVip,
    availableNormalLabels: availableNormal.slice(0, 12).map((s) => s.label),
    availableVipLabels: availableVip.slice(0, 12).map((s) => s.label),
  };
}

class ChatToolAdapterService {
  constructor({ draftManager, releaseExpiredHolds } = {}) {
    this.draftManager = draftManager;
    this.releaseExpiredHolds = releaseExpiredHolds;
  }

  async ensureFreshHolds() {
    if (typeof this.releaseExpiredHolds === "function") {
      await this.releaseExpiredHolds();
    }
  }

  async getAllRoutes() {
    const [routesRaw, stationsRaw, paymentMethodsRaw] = await Promise.all([
      Route.find().lean(),
      Station.find().lean(),
      PaymentMethod.find().lean(),
    ]);

    const routes = routesRaw
      .map(cleanDoc)
      .filter((r) => !r.status || r.status === "active")
      .map((r) => ({
        id: String(r.id),
        name: r.name,
        distance: r.distance,
        estimatedTime: r.estimatedTime,
        price: r.price,
        image: r.image || "",
      }));

    const locations = Array.from(
      new Set(
        stationsRaw
          .map(cleanDoc)
          .filter((s) => (!s.status || s.status === "active") && s.location)
          .map((s) => String(s.location).trim())
      )
    ).sort((a, b) => a.localeCompare(b, "vi"));

    const paymentMethods = paymentMethodsRaw
      .map(cleanDoc)
      .filter((pm) => pm.active || pm.isActive)
      .map((pm) => pm.label || pm.id);

    return {
      success: true,
      cardType: "NONE",
      cardData: null,
      data: { routes, locations, paymentMethods },
    };
  }

  async searchAvailableTrips(args = {}) {
    await this.ensureFreshHolds();

    const fromNorm = normalizeVi(args.from);
    const toNorm = normalizeVi(args.to);
    const dateFilter = String(args.date || "").trim();
    const companyNorm = normalizeVi(args.companyName);

    const [schedulesRaw, routesRaw, seatMapsRaw] = await Promise.all([
      Schedule.find().lean(),
      Route.find().lean(),
      SeatMap.find().lean(),
    ]);

    const routesById = new Map();
    routesRaw.forEach((r) => {
      const cleaned = cleanDoc(r);
      routesById.set(String(cleaned.id), cleaned);
    });

    const seatMapsBySchedule = new Map();
    seatMapsRaw.forEach((sm) => {
      const cleaned = cleanDoc(sm);
      seatMapsBySchedule.set(String(cleaned.scheduleId), cleaned);
    });

    const matchedAll = schedulesRaw
      .map(cleanDoc)
      .filter((s) => {
        if (s.status && s.status !== "active") return false;
        const route = routesById.get(String(s.routeId));
        const routeText = normalizeVi(s.routeName || route?.name || "");
        const compText = normalizeVi(s.companyName || "");

        if (fromNorm && !matchesLocationKeywords(routeText, fromNorm)) {
          return false;
        }
        if (toNorm && !matchesLocationKeywords(routeText, toNorm)) {
          return false;
        }
        if (dateFilter && String(s.date || "").trim() !== dateFilter) {
          return false;
        }
        if (companyNorm && !compText.includes(companyNorm)) {
          return false;
        }
        return true;
      });

    let matched = matchedAll;
    if (fromNorm && toNorm) {
      const directed = matchedAll.filter((s) => {
        const route = routesById.get(String(s.routeId));
        const routeText = normalizeVi(s.routeName || route?.name || "");
        const fromIdx = routeText.indexOf(fromNorm);
        const toIdx = routeText.indexOf(toNorm);
        return fromIdx !== -1 && toIdx !== -1 && fromIdx < toIdx;
      });
      if (directed.length > 0) {
        matched = directed;
      }
    }

    const items = matched.slice(0, 6).map((s) => {
      const route = routesById.get(String(s.routeId));
      const seatMap = seatMapsBySchedule.get(String(s.id));
      const seatSummary = buildSeatSummary(seatMap);
      return {
        scheduleId: String(s.id),
        routeName: s.routeName || route?.name || "",
        companyName: s.companyName || "",
        date: s.date || "",
        departureTime: s.departureTime || "",
        arrivalTime: s.arrivalTime || "",
        vehiclePlate: s.vehiclePlate || "",
        standardPrice: Number(s.standardPrice || 0),
        vipPrice: Number(s.vipPrice || 0),
        totalAvailableSeats: seatSummary.totalAvailableCount,
        availableNormalCount: seatSummary.availableNormalCount,
        availableVipCount: seatSummary.availableVipCount,
        image: route?.image || "",
      };
    });

    return {
      success: true,
      cardType: items.length > 0 ? "TRIP_OPTIONS" : "NONE",
      cardData: items.length > 0 ? items.slice(0, 3) : null,
      data: {
        totalMatched: matched.length,
        schedules: items,
      },
    };
  }

  async getScheduleDetails(args = {}) {
    await this.ensureFreshHolds();
    const scheduleId = String(args.scheduleId || "").trim();
    const candidates = [scheduleId];
    if (!Number.isNaN(Number(scheduleId))) {
      candidates.push(Number(scheduleId));
    }

    const [scheduleDoc, seatMapDoc] = await Promise.all([
      Schedule.findOne({ id: { $in: candidates } }).lean(),
      SeatMap.findOne({ scheduleId: { $in: candidates } }).lean(),
    ]);

    if (!scheduleDoc || !seatMapDoc) {
      return {
        success: false,
        cardType: "NONE",
        cardData: null,
        error: `Không tìm thấy lịch trình hoặc sơ đồ ghế cho scheduleId=${scheduleId}.`,
      };
    }

    const schedule = cleanDoc(scheduleDoc);
    const seatMap = cleanDoc(seatMapDoc);
    const summary = buildSeatSummary(seatMap);

    const tripOption = {
      scheduleId: String(schedule.id),
      routeName: schedule.routeName || "",
      companyName: schedule.companyName || "",
      date: schedule.date || "",
      departureTime: schedule.departureTime || "",
      arrivalTime: schedule.arrivalTime || "",
      vehiclePlate: schedule.vehiclePlate || "",
      standardPrice: Number(schedule.standardPrice || 0),
      vipPrice: Number(schedule.vipPrice || 0),
      totalAvailableSeats: summary.totalAvailableCount,
      availableNormalCount: summary.availableNormalCount,
      availableVipCount: summary.availableVipCount,
    };

    return {
      success: true,
      cardType: "TRIP_OPTIONS",
      cardData: [tripOption],
      data: {
        ...tripOption,
        availableNormalLabels: summary.availableNormalLabels,
        availableVipLabels: summary.availableVipLabels,
        holdingCount: summary.holdingCount,
        bookedCount: summary.bookedCount,
      },
    };
  }

  async getBookingQuote(args = {}) {
    await this.ensureFreshHolds();
    const scheduleId = String(args.scheduleId || "").trim();
    const seatType = args.seatType === "vip" ? "vip" : "normal";
    const quantity = Number(args.quantity || 1);
    const requestedSeatIds = Array.isArray(args.seatIds)
      ? args.seatIds.map((id) => String(id).trim()).filter(Boolean)
      : [];

    const candidates = [scheduleId];
    if (!Number.isNaN(Number(scheduleId))) {
      candidates.push(Number(scheduleId));
    }

    const [scheduleDoc, seatMapDoc] = await Promise.all([
      Schedule.findOne({ id: { $in: candidates } }).lean(),
      SeatMap.findOne({ scheduleId: { $in: candidates } }).lean(),
    ]);

    if (!scheduleDoc || !seatMapDoc) {
      return {
        success: false,
        cardType: "NONE",
        cardData: null,
        error: `Không tìm thấy lịch trình ${scheduleId}.`,
      };
    }

    const schedule = cleanDoc(scheduleDoc);
    const seatMap = cleanDoc(seatMapDoc);
    const catalog = Array.isArray(seatMap.seatCatalog)
      ? seatMap.seatCatalog
      : [];

    let pickedSeats = [];
    if (requestedSeatIds.length > 0) {
      if (requestedSeatIds.length > MAX_SEATS_PER_BOOKING) {
        return {
          success: false,
          cardType: "NONE",
          cardData: null,
          error: `Mỗi lần đặt tối đa ${MAX_SEATS_PER_BOOKING} ghế.`,
        };
      }
      for (const reqId of requestedSeatIds) {
        const found = catalog.find(
          (s) =>
            String(s.id).toUpperCase() === reqId.toUpperCase() ||
            String(s.label).toUpperCase() === reqId.toUpperCase()
        );
        if (!found || found.status !== "available") {
          return {
            success: false,
            cardType: "NONE",
            cardData: null,
            error: `Ghế ${reqId} hiện không còn trống.`,
          };
        }
        pickedSeats.push(found);
      }
    } else {
      const pool = catalog.filter(
        (s) => s.status === "available" && (s.type || "normal") === seatType
      );
      const fallbackPool =
        pool.length >= quantity
          ? pool
          : catalog.filter((s) => s.status === "available");

      if (fallbackPool.length < quantity) {
        return {
          success: false,
          cardType: "NONE",
          cardData: null,
          error: `Chuyến ${schedule.routeName} (${schedule.departureTime}) hiện chỉ còn ${fallbackPool.length} ghế trống, không đủ ${quantity} ghế.`,
        };
      }
      pickedSeats = fallbackPool.slice(0, quantity);
    }

    const unitPriceFor = (seat) =>
      seat.type === "vip"
        ? Number(schedule.vipPrice || schedule.standardPrice || 0)
        : Number(schedule.standardPrice || 0);

    const totalPrice = pickedSeats.reduce(
      (sum, s) => sum + unitPriceFor(s),
      0
    );
    const seatSnapshots = pickedSeats.map((s) => ({
      id: String(s.id),
      label: String(s.label || s.id),
      type: s.type === "vip" ? "vip" : "normal",
      unitPrice: unitPriceFor(s),
    }));

    const quote = this.draftManager.createQuote({
      scheduleId: String(schedule.id),
      routeName: schedule.routeName || "",
      companyName: schedule.companyName || "",
      date: schedule.date || "",
      departureTime: schedule.departureTime || "",
      arrivalTime: schedule.arrivalTime || "",
      vehiclePlate: schedule.vehiclePlate || "",
      seats: seatSnapshots,
      seatLabels: seatSnapshots.map((s) => s.label),
      quantity: seatSnapshots.length,
      seatType: seatSnapshots[0]?.type || seatType,
      pricePerSeat: seatSnapshots[0]?.unitPrice || Number(schedule.standardPrice || 0),
      totalPrice,
      note: "Giá đã bao gồm thuế phí theo niêm yết của nhà xe.",
    });

    return {
      success: true,
      cardType: "BOOKING_QUOTE",
      cardData: quote,
      data: quote,
    };
  }

  async prepareBooking(args = {}, authUser) {
    await this.ensureFreshHolds();
    const quoteId = String(args.quoteId || "").trim();
    const specialRequests =
      typeof args.specialRequests === "string"
        ? args.specialRequests.trim().slice(0, 300)
        : "";

    const quote = this.draftManager.getValidQuote(quoteId);
    if (!quote) {
      return {
        success: false,
        cardType: "NONE",
        cardData: null,
        error: "Báo giá không tồn tại hoặc đã hết hạn 15 phút. Vui lòng lấy báo giá mới.",
      };
    }

    const seatIds = quote.seats.map((s) => s.id);
    if (!authUser) {
      const loginCard = {
        message: "Vui lòng đăng nhập để giữ ghế nhanh trong chat, hoặc chuyển sang trang chọn ghế đặt trực tiếp.",
        quoteId: quote.quoteId,
        scheduleId: quote.scheduleId,
        routeName: quote.routeName,
        companyName: quote.companyName,
        date: quote.date,
        departureTime: quote.departureTime,
        seatLabels: quote.seatLabels,
        quantity: quote.quantity,
        totalPrice: quote.totalPrice,
        checkoutUrl: "/seat-selection",
        checkoutState: {
          scheduleId: quote.scheduleId,
          selectedSeatIds: seatIds,
        },
      };
      return {
        success: true,
        cardType: "LOGIN_REQUIRED",
        cardData: loginCard,
        data: loginCard,
      };
    }

    // Re-check SeatMap live availability
    const candidates = [quote.scheduleId];
    if (!Number.isNaN(Number(quote.scheduleId))) {
      candidates.push(Number(quote.scheduleId));
    }
    const seatMapDoc = await SeatMap.findOne({
      scheduleId: { $in: candidates },
    }).lean();
    const catalog = Array.isArray(seatMapDoc?.seatCatalog)
      ? seatMapDoc.seatCatalog
      : [];

    for (const reqSeat of quote.seats) {
      const live = catalog.find((s) => String(s.id) === String(reqSeat.id));
      if (!live || live.status !== "available") {
        return {
          success: false,
          cardType: "NONE",
          cardData: null,
          error: `Ghế ${reqSeat.label} vừa có người khác giữ/đặt. Vui lòng chọn ghế khác.`,
        };
      }
    }

    const draft = this.draftManager.createDraft({
      quoteId: quote.quoteId,
      scheduleId: quote.scheduleId,
      routeName: quote.routeName,
      companyName: quote.companyName,
      date: quote.date,
      departureTime: quote.departureTime,
      arrivalTime: quote.arrivalTime,
      vehiclePlate: quote.vehiclePlate,
      seats: quote.seats,
      seatLabels: quote.seatLabels,
      quantity: quote.quantity,
      pricePerSeat: quote.pricePerSeat,
      totalPrice: quote.totalPrice,
      specialRequests,
      userEmail: authUser.email,
      userPhone: authUser.phone || "",
      userFullName:
        `${authUser.last_name || ""} ${authUser.first_name || ""}`.trim() ||
        authUser.email,
    });

    return {
      success: true,
      cardType: "BOOKING_DRAFT",
      cardData: draft,
      data: draft,
    };
  }

  async lookupTicket(args = {}, authUser, isEnglish = false) {
    const code = String(args.code || "").trim().toUpperCase();
    const phone = normalizePhone(args.phone);

    if (!code) {
      return {
        success: false,
        cardType: "NONE",
        cardData: null,
        error: isEnglish
          ? "Please provide your ticket/order code (e.g. VVT-...)."
          : "Cần cung cấp mã vé / mã đơn hàng (ví dụ VVT-...) để tra cứu.",
      };
    }

    if (!phone && !authUser) {
      return {
        success: false,
        cardType: "NONE",
        cardData: null,
        error: isEnglish
          ? "For passenger privacy, please provide both your ticket code and booking phone number."
          : "Để bảo mật thông tin hành khách, vui lòng cung cấp kèm số điện thoại đặt vé.",
      };
    }

    await this.ensureFreshHolds();

    const [ticketsRaw, ordersRaw, schedulesRaw] = await Promise.all([
      Ticket.find({ ticketCode: { $exists: true, $ne: null } }).lean(),
      Order.find().lean(),
      Schedule.find().lean(),
    ]);

    const schedulesById = new Map();
    schedulesRaw.forEach((s) => {
      const cleaned = cleanDoc(s);
      schedulesById.set(String(cleaned.id), cleaned);
    });

    const userPhone = normalizePhone(authUser?.phone);
    const userEmail = String(authUser?.email || "").trim().toLowerCase();

    const matchesPhoneOrOwner = (recordPhone, recordEmail) => {
      const recPhone = normalizePhone(recordPhone);
      const recEmail = String(recordEmail || "").trim().toLowerCase();
      if (phone && recPhone && recPhone === phone) return true;
      if (!phone && authUser) {
        if (userPhone && recPhone && userPhone === recPhone) return true;
        if (userEmail && recEmail && userEmail === recEmail) return true;
      }
      return false;
    };

    const matchedTickets = ticketsRaw
      .map(cleanDoc)
      .filter((t) => {
        if (!t.ticketCode || String(t.ticketCode).toUpperCase() !== code) {
          return false;
        }
        return matchesPhoneOrOwner(
          t.passengerInfo?.phone,
          t.passengerInfo?.email
        );
      })
      .map((t) => {
        const sch = schedulesById.get(String(t.scheduleId));
        return {
          source: "tickets",
          code: t.ticketCode,
          routeName: sch?.routeName || "Đang cập nhật",
          companyName: sch?.companyName || "Đang cập nhật",
          departureDate: sch?.date || "",
          departureTime: sch?.departureTime || "",
          passengerName: t.passengerInfo?.fullName || "-",
          seats: Array.isArray(t.seats)
            ? t.seats.map((s) => s.label || s.id)
            : [],
          totalAmount: t.totalAmount,
          status: t.status,
          statusLabel: getTicketStatusLabel(t.status, isEnglish),
        };
      });

    const matchedOrders = ordersRaw
      .map(cleanDoc)
      .filter((o) => {
        if (!o.orderCode || String(o.orderCode).toUpperCase() !== code) {
          return false;
        }
        return matchesPhoneOrOwner(o.customerPhone, null);
      })
      .map((o) => ({
        source: "orders",
        code: o.orderCode,
        routeName: o.routeName || "Đang cập nhật",
        companyName: o.companyName || "Đang cập nhật",
        departureDate: o.departureDate || "",
        departureTime: o.departureTime || "",
        passengerName: o.customerName || "-",
        seats: Array.isArray(o.seatNumbers) ? o.seatNumbers : [],
        totalAmount: o.totalPrice,
        status: o.status,
        statusLabel: getTicketStatusLabel(o.status, isEnglish),
      }));

    const seen = new Set();
    const results = [];
    for (const item of [...matchedTickets, ...matchedOrders]) {
      const k = String(item.code || "").toUpperCase();
      if (seen.has(k)) continue;
      seen.add(k);
      results.push(item);
    }

    return {
      success: true,
      cardType: "NONE",
      cardData: null,
      data: {
        found: results.length > 0,
        results: results.slice(0, 3),
      },
    };
  }

  async getCompaniesAndStations(args = {}) {
    const queryNorm = normalizeVi(args.query);
    const type = args.type || "all";
    const result = {};

    if (type === "all" || type === "companies") {
      const companiesRaw = await Company.find().lean();
      let companies = companiesRaw
        .map(cleanDoc)
        .filter((c) => !c.status || c.status === "active");
      if (queryNorm) {
        const filtered = companies.filter((c) => {
          const cName = normalizeVi(c.name);
          const cAddr = normalizeVi(c.address);
          return (
            cName.includes(queryNorm) ||
            cAddr.includes(queryNorm) ||
            (cName.length >= 3 && queryNorm.includes(cName)) ||
            (cAddr.length >= 3 && queryNorm.includes(cAddr))
          );
        });
        if (filtered.length > 0) companies = filtered;
      }
      result.totalCompanies = companies.length;
      result.companies = companies.slice(0, 8).map((c) => ({
        id: String(c.id),
        name: c.name,
        phone: c.phone || "",
        email: c.email || "",
        address: c.address || "",
        description: c.description || "",
      }));
    }

    if (type === "all" || type === "stations") {
      const stationsRaw = await Station.find().lean();
      let stations = stationsRaw
        .map(cleanDoc)
        .filter((s) => !s.status || s.status === "active");
      if (queryNorm) {
        const filtered = stations.filter((s) => {
          const sName = normalizeVi(s.stations_name || s.name);
          const sLoc = normalizeVi(s.location);
          const sAddr = normalizeVi(s.address);
          return (
            sName.includes(queryNorm) ||
            sLoc.includes(queryNorm) ||
            sAddr.includes(queryNorm) ||
            (sName.length >= 4 && queryNorm.includes(sName)) ||
            (sLoc.length >= 3 && queryNorm.includes(sLoc))
          );
        });
        if (filtered.length > 0) stations = filtered;
      }
      result.totalStations = stations.length;
      result.stations = stations.slice(0, 8).map((s) => ({
        id: String(s.id),
        name: s.stations_name || s.name || "",
        location: s.location || "",
        address: s.address || "",
        phone: s.phone || "",
      }));
    }

    return {
      success: true,
      cardType: "NONE",
      cardData: null,
      data: result,
    };
  }
}

class ChatToolDispatcher {
  constructor(adapter) {
    this.adapter = adapter;
  }

  validateArgs(toolName, rawArgs = {}) {
    if (!ALLOWED_TOOLS.has(toolName)) {
      return { valid: false, error: `Tool '${toolName}' không nằm trong allowlist.` };
    }
    const args = rawArgs && typeof rawArgs === "object" ? rawArgs : {};

    switch (toolName) {
      case ChatToolNames.GET_ALL_ROUTES:
        return { valid: true, args: {} };

      case ChatToolNames.SEARCH_AVAILABLE_TRIPS: {
        const date = args.date ? String(args.date).trim() : "";
        if (date) {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
            return { valid: false, error: "Định dạng ngày phải là YYYY-MM-DD." };
          }
          const today = getVietnamTimeContext().todayIso;
          if (date < today && args.enforceFutureDate) {
            return { valid: false, error: "Ngày khởi hành không được ở trong quá khứ." };
          }
        }
        return {
          valid: true,
          args: {
            from: args.from ? String(args.from).trim().slice(0, 80) : "",
            to: args.to ? String(args.to).trim().slice(0, 80) : "",
            date,
            companyName: args.companyName
              ? String(args.companyName).trim().slice(0, 80)
              : "",
          },
        };
      }

      case ChatToolNames.GET_SCHEDULE_DETAILS: {
        const scheduleId = String(args.scheduleId || "").trim();
        if (!scheduleId) {
          return { valid: false, error: "Thiếu scheduleId." };
        }
        return { valid: true, args: { scheduleId } };
      }

      case ChatToolNames.GET_BOOKING_QUOTE: {
        const scheduleId = String(args.scheduleId || "").trim();
        if (!scheduleId) {
          return { valid: false, error: "Thiếu scheduleId để báo giá." };
        }
        const quantity =
          args.quantity !== undefined ? Number(args.quantity) : 1;
        if (
          !Number.isInteger(quantity) ||
          quantity < 1 ||
          quantity > MAX_SEATS_PER_BOOKING
        ) {
          return {
            valid: false,
            error: `Số lượng ghế phải từ 1 đến ${MAX_SEATS_PER_BOOKING}.`,
          };
        }
        const seatType =
          args.seatType && String(args.seatType).toLowerCase() === "vip"
            ? "vip"
            : "normal";
        const seatIds = Array.isArray(args.seatIds)
          ? args.seatIds.slice(0, MAX_SEATS_PER_BOOKING)
          : undefined;
        return {
          valid: true,
          args: { scheduleId, quantity, seatType, seatIds },
        };
      }

      case ChatToolNames.PREPARE_BOOKING: {
        const quoteId = String(args.quoteId || "").trim();
        if (!quoteId) {
          return { valid: false, error: "Thiếu quoteId để tạo bản nháp đặt vé." };
        }
        return {
          valid: true,
          args: {
            quoteId,
            specialRequests: args.specialRequests
              ? String(args.specialRequests).trim().slice(0, 300)
              : "",
          },
        };
      }

      case ChatToolNames.LOOKUP_TICKET: {
        const code = String(args.code || "").trim();
        if (!code) {
          return { valid: false, error: "Thiếu mã vé để tra cứu." };
        }
        return {
          valid: true,
          args: {
            code,
            phone: args.phone ? String(args.phone).trim().slice(0, 20) : "",
          },
        };
      }

      case ChatToolNames.GET_COMPANIES_AND_STATIONS: {
        const type = ["all", "companies", "stations"].includes(args.type)
          ? args.type
          : "all";
        return {
          valid: true,
          args: {
            query: args.query ? String(args.query).trim().slice(0, 80) : "",
            type,
          },
        };
      }

      default:
        return { valid: false, error: "Tool không được hỗ trợ." };
    }
  }

  async dispatch(toolName, rawArgs, context = {}) {
    const check = this.validateArgs(toolName, rawArgs);
    if (!check.valid) {
      return {
        success: false,
        cardType: "NONE",
        cardData: null,
        error: check.error,
      };
    }

    switch (toolName) {
      case ChatToolNames.GET_ALL_ROUTES:
        return this.adapter.getAllRoutes();
      case ChatToolNames.SEARCH_AVAILABLE_TRIPS:
        return this.adapter.searchAvailableTrips(check.args);
      case ChatToolNames.GET_SCHEDULE_DETAILS:
        return this.adapter.getScheduleDetails(check.args);
      case ChatToolNames.GET_BOOKING_QUOTE:
        return this.adapter.getBookingQuote(check.args);
      case ChatToolNames.PREPARE_BOOKING:
        return this.adapter.prepareBooking(check.args, context.authUser);
      case ChatToolNames.LOOKUP_TICKET:
        return this.adapter.lookupTicket(
          check.args,
          context.authUser,
          context.isEnglish
        );
      case ChatToolNames.GET_COMPANIES_AND_STATIONS:
        return this.adapter.getCompaniesAndStations(check.args);
      default:
        return {
          success: false,
          cardType: "NONE",
          cardData: null,
          error: "Tool bị từ chối.",
        };
    }
  }
}

async function confirmBookingDraft({
  draftId,
  idempotencyKey,
  paymentMethod = "momo",
  note = "",
  authUser,
  draftManager,
  releaseExpiredHolds,
}) {
  if (!authUser) {
    const err = new Error("Vui lòng đăng nhập để xác nhận đặt vé.");
    err.statusCode = 401;
    throw err;
  }

  const cleanDraftId = String(draftId || "").trim();
  const cleanIdempotency = String(idempotencyKey || "").trim();
  if (!cleanDraftId || !cleanIdempotency) {
    const err = new Error("Thiếu draftId hoặc idempotencyKey.");
    err.statusCode = 400;
    throw err;
  }

  const existing = draftManager.getIdempotentResult(cleanIdempotency);
  if (existing) {
    return existing;
  }

  const draft = draftManager.getDraft(cleanDraftId);
  if (!draft) {
    const err = new Error("Bản nháp đặt vé không tồn tại hoặc đã bị dọn dẹp.");
    err.statusCode = 404;
    throw err;
  }

  if (
    draft.status === "EXPIRED" ||
    Date.parse(draft.expiresAt) <= Date.now()
  ) {
    draft.status = "EXPIRED";
    const err = new Error("Bản nháp đặt vé đã hết hạn 15 phút. Vui lòng tạo lại báo giá mới.");
    err.statusCode = 409;
    throw err;
  }

  if (draft.status === "CONFIRMED") {
    const err = new Error("Bản nháp này đã được xác nhận trước đó.");
    err.statusCode = 409;
    throw err;
  }

  if (
    String(draft.userEmail || "").toLowerCase() !==
    String(authUser.email || "").toLowerCase()
  ) {
    const err = new Error("Bạn không có quyền xác nhận bản nháp của người khác.");
    err.statusCode = 403;
    throw err;
  }

  const quote = draftManager.getValidQuote(draft.quoteId);
  if (!quote) {
    const err = new Error("Báo giá gốc đã hết hạn. Vui lòng tạo lại yêu cầu mới.");
    err.statusCode = 409;
    throw err;
  }

  if (typeof releaseExpiredHolds === "function") {
    await releaseExpiredHolds();
  }

  const candidates = [draft.scheduleId];
  if (!Number.isNaN(Number(draft.scheduleId))) {
    candidates.push(Number(draft.scheduleId));
  }

  const [scheduleDoc, seatMapDoc, paymentMethodsRaw] = await Promise.all([
    Schedule.findOne({ id: { $in: candidates } }).lean(),
    SeatMap.findOne({ scheduleId: { $in: candidates } }).lean(),
    PaymentMethod.find().lean(),
  ]);

  if (!scheduleDoc || !seatMapDoc) {
    const err = new Error("Không tìm thấy lịch trình hoặc sơ đồ ghế.");
    err.statusCode = 404;
    throw err;
  }

  const schedule = cleanDoc(scheduleDoc);
  // Price Tamper Guard
  const expectedTotal = draft.seats.reduce((sum, s) => {
    const liveUnit =
      s.type === "vip"
        ? Number(schedule.vipPrice || schedule.standardPrice || 0)
        : Number(schedule.standardPrice || 0);
    return sum + liveUnit;
  }, 0);

  if (expectedTotal !== Number(draft.totalPrice)) {
    const err = new Error(
      "Giá vé của chuyến xe vừa thay đổi trên hệ thống. Vui lòng lấy báo giá mới."
    );
    err.statusCode = 409;
    throw err;
  }

  const catalog = Array.isArray(seatMapDoc.seatCatalog)
    ? seatMapDoc.seatCatalog
    : [];
  const targetedSeats = draft.seats.map((ds) =>
    catalog.find((s) => String(s.id) === String(ds.id))
  );

  if (targetedSeats.some((s) => !s || s.status !== "available")) {
    const err = new Error(
      "Một hoặc nhiều ghế trong bản nháp vừa được khách khác giữ/đặt. Vui lòng chọn ghế khác."
    );
    err.statusCode = 409;
    throw err;
  }

  const methodNorm = normalizeVi(paymentMethod);
  const activeMethods = paymentMethodsRaw
    .map(cleanDoc)
    .filter((pm) => pm.active || pm.isActive);
  const matchedMethod =
    activeMethods.find(
      (pm) =>
        normalizeVi(pm.id) === methodNorm ||
        normalizeVi(pm.label).includes(methodNorm)
    ) || activeMethods[0];

  const holdMinutes = Number(process.env.HOLD_TIMEOUT_MINUTES ?? 10);
  const now = new Date();
  const holdExpiresAt = new Date(
    now.getTime() + holdMinutes * 60 * 1000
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
    { _id: seatMapDoc._id },
    { $set: { seatCatalog: catalog } }
  );

  const passengerInfo = {
    fullName: draft.userFullName,
    phone: draft.userPhone,
    email: draft.userEmail,
    pickUpStation: schedule.routeName?.split("-")[0]?.trim() || "Bến xuất phát",
    dropOffStation: schedule.routeName?.split("-")[1]?.trim() || "Bến đến",
    note: note || draft.specialRequests || "",
  };

  const seatSummary = targetedSeats.map((s) => ({
    id: s.id,
    label: s.label || s.id,
    type: s.type === "vip" ? "vip" : "normal",
  }));

  const ticketRecord = {
    id: ticketId,
    ticketCode,
    scheduleId: String(draft.scheduleId),
    seats: seatSummary,
    totalAmount: expectedTotal,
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
    paymentMethodId: matchedMethod ? matchedMethod.id : String(paymentMethod),
    status: "pending",
    amount: expectedTotal,
    qrCodeUrl: matchedMethod?.qrCodeUrl || null,
    providerResult: null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };

  const orderRecord = {
    id: randomUUID().slice(0, 8),
    orderCode: ticketCode,
    customerName: passengerInfo.fullName,
    customerPhone: passengerInfo.phone,
    routeName: draft.routeName,
    companyName: draft.companyName || draft.vehiclePlate,
    departureDate: `${draft.departureTime} • ${draft.date}`,
    departureTime: `${draft.departureTime} • ${draft.date}`,
    seatNumbers: seatSummary.map((s) => s.label),
    totalPrice: expectedTotal,
    paymentMethod: matchedMethod ? matchedMethod.id : String(paymentMethod),
    status: "pending",
    bookingDate: now.toISOString(),
  };

  await Promise.all([
    Ticket.create(ticketRecord),
    Payment.create(paymentRecord),
    Order.create(orderRecord),
  ]);

  draftManager.markDraftConfirmed(cleanDraftId);

  const responsePayload = {
    bookingCode: ticketCode,
    ticketId,
    paymentId,
    status: "pending_payment",
    totalAmount: expectedTotal,
    paymentMethod: matchedMethod?.label || String(paymentMethod),
    qrCodeUrl: paymentRecord.qrCodeUrl,
    holdExpiresAt,
    seatLabels: seatSummary.map((s) => s.label),
    routeName: draft.routeName,
    departureTime: draft.departureTime,
    date: draft.date,
  };

  draftManager.saveIdempotentResult(cleanIdempotency, responsePayload);
  return responsePayload;
}

const GEMINI_TOOL_DECLARATIONS = [
  {
    functionDeclarations: [
      {
        name: ChatToolNames.GET_ALL_ROUTES,
        description:
          "Lấy danh sách tất cả tuyến đường, địa điểm hiện có và phương thức thanh toán đang mở bán trong MongoDB.",
        parameters: { type: "OBJECT", properties: {} },
      },
      {
        name: ChatToolNames.SEARCH_AVAILABLE_TRIPS,
        description:
          "Tìm kiếm lịch trình chuyến xe đang mở bán trong MongoDB theo điểm đi, điểm đến, ngày (YYYY-MM-DD) hoặc tên nhà xe, kèm giá và số ghế trống.",
        parameters: {
          type: "OBJECT",
          properties: {
            from: { type: "STRING", description: "Điểm đi, ví dụ: Hà Nội" },
            to: { type: "STRING", description: "Điểm đến, ví dụ: Quy Nhơn" },
            date: { type: "STRING", description: "Ngày đi YYYY-MM-DD" },
            companyName: { type: "STRING", description: "Tên nhà xe" },
          },
        },
      },
      {
        name: ChatToolNames.GET_SCHEDULE_DETAILS,
        description:
          "Lấy chi tiết lịch trình, giá vé và danh sách mã ghế thường/VIP còn trống theo scheduleId.",
        parameters: {
          type: "OBJECT",
          properties: {
            scheduleId: { type: "STRING", description: "ID lịch trình" },
          },
          required: ["scheduleId"],
        },
      },
      {
        name: ChatToolNames.GET_BOOKING_QUOTE,
        description:
          "Tính báo giá vé chi tiết (giữ hiệu lực 15 phút) cho một lịch trình theo số lượng ghế (1-4) và loại ghế (normal/vip) hoặc danh sách mã ghế cụ thể.",
        parameters: {
          type: "OBJECT",
          properties: {
            scheduleId: { type: "STRING", description: "ID lịch trình" },
            quantity: {
              type: "INTEGER",
              description: "Số lượng ghế muốn đặt (tối đa 4)",
            },
            seatType: {
              type: "STRING",
              description: "normal hoặc vip",
            },
            seatIds: {
              type: "ARRAY",
              items: { type: "STRING" },
              description: "Danh sách mã ghế cụ thể nếu khách chỉ định (VD: ['A1', 'A2'])",
            },
          },
          required: ["scheduleId"],
        },
      },
      {
        name: ChatToolNames.PREPARE_BOOKING,
        description:
          "Tạo bản nháp đặt vé (hạn 15 phút) từ quoteId để khách kiểm tra và bấm xác nhận thanh toán. Nếu khách chưa đăng nhập sẽ trả về LOGIN_REQUIRED.",
        parameters: {
          type: "OBJECT",
          properties: {
            quoteId: { type: "STRING", description: "Mã báo giá từ getBookingQuote" },
            specialRequests: { type: "STRING", description: "Ghi chú thêm của hành khách" },
          },
          required: ["quoteId"],
        },
      },
      {
        name: ChatToolNames.LOOKUP_TICKET,
        description:
          "Tra cứu vé đã đặt trong cả collection tickets và orders. Bắt buộc cần mã vé (code) và số điện thoại (phone) để bảo mật (trừ khi đã đăng nhập đúng chủ vé).",
        parameters: {
          type: "OBJECT",
          properties: {
            code: { type: "STRING", description: "Mã vé VVT-..." },
            phone: { type: "STRING", description: "Số điện thoại đặt vé" },
          },
          required: ["code"],
        },
      },
      {
        name: ChatToolNames.GET_COMPANIES_AND_STATIONS,
        description: "Tìm thông tin nhà xe và bến xe đang hoạt động trong MongoDB.",
        parameters: {
          type: "OBJECT",
          properties: {
            query: { type: "STRING", description: "Tên nhà xe, bến xe hoặc thành phố" },
            type: { type: "STRING", description: "all | companies | stations" },
          },
        },
      },
    ],
  },
];

module.exports = {
  ChatToolNames,
  ALLOWED_TOOLS,
  ChatToolAdapterService,
  ChatToolDispatcher,
  GEMINI_TOOL_DECLARATIONS,
  confirmBookingDraft,
  buildSeatSummary,
  normalizePhone,
  getTicketStatusLabel,
};

