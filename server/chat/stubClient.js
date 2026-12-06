const { ChatToolNames } = require("./tools");
const {
  normalizeVi,
  isBookingIntent,
  getVietnamTimeContext,
} = require("./promptManager");

function formatVND(value) {
  if (typeof value !== "number" || Number.isNaN(value)) return "Liên hệ";
  return `${new Intl.NumberFormat("vi-VN").format(value)} đ`;
}

function addDaysIso(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function buildValidIso(year, month, day) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(
    d
  ).padStart(2, "0")}`;
}

/**
 * Natural Vietnamese & ISO date extractor (mirrors Blueprint priority order).
 */
function extractDates(rawText, todayIso) {
  const today = todayIso || getVietnamTimeContext().todayIso;
  const currentYear = Number(today.slice(0, 4));
  const text = String(rawText || "");
  const norm = normalizeVi(text);

  // 1. Relative Vietnamese keywords
  if (norm.includes("hom nay") || norm.includes("today")) {
    return { date: today };
  }
  if (norm.includes("ngay mai") || norm.includes("tomorrow")) {
    return { date: addDaysIso(today, 1) };
  }
  if (norm.includes("ngay kia") || norm.includes("ngay mot")) {
    return { date: addDaysIso(today, 2) };
  }

  // 2. ISO YYYY-MM-DD
  const isoMatch = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const iso = buildValidIso(isoMatch[1], isoMatch[2], isoMatch[3]);
    if (iso) return { date: iso };
  }

  // 3. Vietnamese text "ngay DD thang MM (nam YYYY)"
  const vnMatch = norm.match(
    /ngay\s*(\d{1,2})\s*thang\s*(\d{1,2})(?:\s*nam\s*(\d{4}))?/
  );
  if (vnMatch) {
    let year = vnMatch[3] ? Number(vnMatch[3]) : currentYear;
    let iso = buildValidIso(year, vnMatch[2], vnMatch[1]);
    if (iso && !vnMatch[3] && iso < today) {
      iso = buildValidIso(year + 1, vnMatch[2], vnMatch[1]);
    }
    if (iso) return { date: iso };
  }

  // 4. dd/MM/yyyy or dd/MM
  const slashMatch = text.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/);
  if (slashMatch) {
    let year = slashMatch[3] ? Number(slashMatch[3]) : currentYear;
    let iso = buildValidIso(year, slashMatch[2], slashMatch[1]);
    if (iso && !slashMatch[3] && iso < today) {
      iso = buildValidIso(year + 1, slashMatch[2], slashMatch[1]);
    }
    if (iso) return { date: iso };
  }

  return { date: "" };
}

function detectQuantity(rawText) {
  const norm = normalizeVi(rawText);
  const match = norm.match(/\b([1-4])\s*(?:ve|ghe|cho|ticket|tickets|seat|seats)\b/);
  if (match) return Number(match[1]);
  return 1;
}

function detectSeatType(rawText) {
  const norm = normalizeVi(rawText);
  if (norm.includes("vip")) return "vip";
  return "normal";
}

function detectScheduleId(rawText) {
  const norm = normalizeVi(rawText);
  const match = norm.match(/(?:chuyen|ma chuyen|scheduleid|schedule)\s*[:#]?\s*(\d+)/);
  if (match) return match[1];
  return "";
}

class GeminiStubClient {
  async generate({ userMessage, toolDispatcher, toolContext = {} }) {
    const text = String(userMessage || "").trim();
    const norm = normalizeVi(text);
    const isEnglish = Boolean(toolContext.isEnglish);
    const toolLog = [];

    // 1. Greeting
    if (
      /^(xin chao|chao|hello|hi|hey|alo|chao ban|chao shop)/.test(norm) &&
      norm.length < 30
    ) {
      const routeRes = await toolDispatcher.dispatch(
        ChatToolNames.GET_ALL_ROUTES,
        {},
        toolContext
      );
      toolLog.push({ name: ChatToolNames.GET_ALL_ROUTES, result: routeRes });
      const firstRoute =
        routeRes.data?.routes?.[0]?.name || "Hà Nội - Quy Nhơn";

      return {
        reply: isEnglish
          ? `Hello! I am the **Vivutoday Bus Assistant** 🚌\nI can help you search routes, check real-time seat availability, quote fares, reserve seats, or look up your ticket. Which route are you looking for?`
          : `Chào bạn! Mình là **Trợ lý ảo Vivutoday** 🚌\nMình có thể tìm chuyến xe, kiểm tra ghế trống theo thời gian thực, báo giá, giữ ghế nhanh hoặc tra cứu vé ngay trên hệ thống. Bạn đang muốn đi tuyến nào?`,
        cardType: "NONE",
        cardData: null,
        provider: "stub",
        model: "offline-stub",
        suggestions: isEnglish
          ? [`Find bus ${firstRoute}`, "Available routes", "Check my ticket"]
          : [
              `Tìm chuyến ${firstRoute}`,
              "Các tuyến đường đang có",
              "Danh sách nhà xe",
              "Tra cứu vé",
            ],
        toolLog,
      };
    }

    // 2. Ticket Lookup
    const codeMatch = text.match(/VVT-[A-Z0-9-]+/i);
    const phoneMatch = text.match(/(?:0|\+84)\d{8,10}/);
    if (
      codeMatch ||
      norm.includes("kiem tra ve") ||
      norm.includes("tra cuu") ||
      norm.includes("don hang") ||
      norm.includes("ma ve") ||
      norm.includes("check ticket") ||
      norm.includes("my booking")
    ) {
      if (!codeMatch || (!phoneMatch && !toolContext.authUser)) {
        return {
          reply: isEnglish
            ? "For passenger privacy, please provide **both your Ticket Code** (e.g. `VVT-...`) **and booking Phone Number**, or open the Check Ticket page directly."
            : "Để bảo mật thông tin vé, bạn vui lòng cung cấp **đồng thời cả Mã vé** (ví dụ `VVT-...`) **và Số điện thoại đặt vé** nhé! Hoặc bạn có thể kiểm tra trực tiếp tại trang Kiểm tra vé.",
          cardType: "NONE",
          cardData: null,
          provider: "stub",
          model: "offline-stub",
          toolLog,
        };
      }

      const lookupRes = await toolDispatcher.dispatch(
        ChatToolNames.LOOKUP_TICKET,
        {
          code: codeMatch[0],
          phone: phoneMatch ? phoneMatch[0] : "",
        },
        toolContext
      );
      toolLog.push({ name: ChatToolNames.LOOKUP_TICKET, result: lookupRes });

      if (lookupRes.success && lookupRes.data?.found) {
        const lines = lookupRes.data.results.map((item) =>
          isEnglish
            ? [
                `🎫 **Ticket:** ${item.code}`,
                `• Route: ${item.routeName} (${item.companyName})`,
                `• Departure: ${item.departureTime} ${item.departureDate}`.trim(),
                `• Seats: ${item.seats.join(", ") || "-"} | Total: **${formatVND(item.totalAmount)}**`,
                `• Status: **${item.statusLabel}**`,
              ].join("\n")
            : [
                `🎫 **Mã vé:** ${item.code}`,
                `• Tuyến: ${item.routeName} (${item.companyName})`,
                `• Hành khách: ${item.passengerName}`,
                `• Khởi hành: ${item.departureTime} ${item.departureDate}`.trim(),
                `• Ghế: ${item.seats.join(", ") || "-"} | Tổng: **${formatVND(item.totalAmount)}**`,
                `• Trạng thái: **${item.statusLabel}**`,
              ].join("\n")
        );
        return {
          reply: isEnglish
            ? `Here is your ticket information:\n\n${lines.join("\n\n")}`
            : `Mình tìm thấy thông tin vé khớp với yêu cầu của bạn:\n\n${lines.join("\n\n")}`,
          cardType: "NONE",
          cardData: null,
          provider: "stub",
          model: "offline-stub",
          toolLog,
        };
      }

      return {
        reply: isEnglish
          ? "No ticket matched the code and phone number provided. Please double-check and try again."
          : "Không tìm thấy vé khớp với mã vé và số điện thoại bạn vừa nhập. Bạn kiểm tra lại giúp mình nhé!",
        cardType: "NONE",
        cardData: null,
        provider: "stub",
        model: "offline-stub",
        toolLog,
      };
    }

    // 3. Cancellation / Refund FAQ (Bilingual)
    if (
      norm.includes("huy ve") ||
      norm.includes("hoan tien") ||
      norm.includes("doi tra") ||
      norm.includes("phi huy") ||
      norm.includes("cancel") ||
      norm.includes("refund")
    ) {
      return {
        reply: isEnglish
          ? [
              "📋 **Vivutoday Cancellation & Refund Policy:**",
              "• Cancel **more than 24 hours** before departure: eligible for refund according to operator policy.",
              "• Cancel **within 24 hours** before departure: cancellation fee up to 100% may apply.",
              "• You can cancel online at **Check Ticket** or call **1900 0152**.",
            ].join("\n")
          : [
              "📋 **Chính sách hủy vé & hoàn tiền tại Vivutoday:**",
              "• Hủy **trước 24 giờ** so với giờ khởi hành: hỗ trợ hoàn tiền theo quy định nhà xe.",
              "• Hủy **trong vòng 24 giờ** trước giờ chạy: phí hủy có thể lên đến 100% giá vé gốc.",
              "• Bạn có thể tự hủy trực tuyến tại mục **Kiểm tra vé** hoặc gọi **1900 0152**.",
            ].join("\n"),
        cardType: "NONE",
        cardData: null,
        provider: "stub",
        model: "offline-stub",
        toolLog,
      };
    }

    // 4. Booking Guide & Payment Methods
    if (
      norm.includes("cach dat") ||
      norm.includes("huong dan") ||
      norm.includes("thanh toan") ||
      norm.includes("momo") ||
      norm.includes("vnpay") ||
      norm.includes("how to book") ||
      norm.includes("payment")
    ) {
      const routeRes = await toolDispatcher.dispatch(
        ChatToolNames.GET_ALL_ROUTES,
        {},
        toolContext
      );
      toolLog.push({ name: ChatToolNames.GET_ALL_ROUTES, result: routeRes });
      const methods =
        routeRes.data?.paymentMethods?.join(" / ") ||
        "MoMo / VNPay / Chuyển khoản";

      return {
        reply: isEnglish
          ? [
              "🧾 **How to book on Vivutoday (4 steps):**",
              "1. Choose **Departure**, **Destination**, and search trips.",
              "2. Pick your preferred bus operator and departure time.",
              "3. Select seats (max **4 seats/booking**) and enter passenger details.",
              `4. Pay via **${methods}** to receive your e-ticket code.`,
            ].join("\n")
          : [
              "🧾 **Hướng dẫn đặt vé nhanh trên Vivutoday (4 bước):**",
              "1. Chọn **Điểm đi**, **Điểm đến** và bấm **Tìm chuyến xe**.",
              "2. Chọn nhà xe & khung giờ phù hợp.",
              "3. Chọn vị trí ghế trên sơ đồ (tối đa **4 ghế/lần đặt**) và nhập thông tin hành khách.",
              `4. Thanh toán qua **${methods}** để nhận mã vé điện tử.`,
            ].join("\n"),
        cardType: "NONE",
        cardData: null,
        provider: "stub",
        model: "offline-stub",
        toolLog,
      };
    }

    // 5. Contact / Hotline
    if (
      norm.includes("hotline") ||
      norm.includes("lien he") ||
      norm.includes("tong dai") ||
      norm.includes("contact")
    ) {
      return {
        reply: isEnglish
          ? [
              "📞 **Vivutoday Support Contacts:**",
              "• Customer Support: **1900 0152** (3,000 VND/min)",
              "• Ticket Hotline: **1900.996.678** | 24/7: **1900.0179**",
              "• Email: **info.vivutoday@gmail.com**",
            ].join("\n")
          : [
              "📞 **Thông tin liên hệ Vivutoday:**",
              "• Hotline CSKH: **1900 0152** (3.000đ/phút)",
              "• Hotline đặt vé: **1900.996.678** | 24/7: **1900.0179**",
              "• Email: **info.vivutoday@gmail.com**",
            ].join("\n"),
        cardType: "NONE",
        cardData: null,
        provider: "stub",
        model: "offline-stub",
        toolLog,
      };
    }

    // 6. Stations
    if (norm.includes("ben xe") || norm.includes("station")) {
      const res = await toolDispatcher.dispatch(
        ChatToolNames.GET_COMPANIES_AND_STATIONS,
        { query: text, type: "stations" },
        toolContext
      );
      toolLog.push({
        name: ChatToolNames.GET_COMPANIES_AND_STATIONS,
        result: res,
      });
      const list = (res.data?.stations || []).slice(0, 5);
      const formatted = list
        .map(
          (s) =>
            `• **${s.name}** (${s.location || "Việt Nam"})${
              s.address ? ` — ${s.address}` : ""
            }${s.phone ? ` | ☎ ${s.phone}` : ""}`
        )
        .join("\n");
      return {
        reply: isEnglish
          ? `🚉 **Active Bus Stations (${res.data?.totalStations || 0}):**\n\n${formatted}`
          : `🚉 **Thông tin bến xe trên hệ thống (${res.data?.totalStations || 0} bến):**\n\n${formatted}`,
        cardType: "NONE",
        cardData: null,
        provider: "stub",
        model: "offline-stub",
        toolLog,
      };
    }

    // 7. Companies
    if (
      norm.includes("nha xe") ||
      norm.includes("hang xe") ||
      norm.includes("bus operator") ||
      norm.includes("company")
    ) {
      const res = await toolDispatcher.dispatch(
        ChatToolNames.GET_COMPANIES_AND_STATIONS,
        { query: text, type: "companies" },
        toolContext
      );
      toolLog.push({
        name: ChatToolNames.GET_COMPANIES_AND_STATIONS,
        result: res,
      });
      const list = (res.data?.companies || []).slice(0, 6);
      const formatted = list
        .map(
          (c) =>
            `• **${c.name}**${c.phone ? ` — ☎ ${c.phone}` : ""}${
              c.address ? ` (${c.address})` : ""
            }`
        )
        .join("\n");
      return {
        reply: isEnglish
          ? `🚌 **Partner Bus Operators (${res.data?.totalCompanies || 0}):**\n\n${formatted}`
          : `🚌 **Các nhà xe đang hoạt động (${res.data?.totalCompanies || 0} nhà xe):**\n\n${formatted}`,
        cardType: "NONE",
        cardData: null,
        provider: "stub",
        model: "offline-stub",
        toolLog,
      };
    }

    // 8. Schedule details / Quote / Booking by scheduleId or dynamic location search
    const routeRes = await toolDispatcher.dispatch(
      ChatToolNames.GET_ALL_ROUTES,
      {},
      toolContext
    );
    toolLog.push({ name: ChatToolNames.GET_ALL_ROUTES, result: routeRes });

    const locations = routeRes.data?.locations || [];
    const matchedLocations = locations
      .map((loc) => ({ loc, idx: norm.indexOf(normalizeVi(loc)) }))
      .filter((item) => item.idx !== -1)
      .sort((a, b) => a.idx - b.idx)
      .map((item) => item.loc);

    const scheduleId = detectScheduleId(text);
    const { date } = extractDates(text);
    const quantity = detectQuantity(text);
    const seatType = detectSeatType(text);
    const wantsQuote =
      norm.includes("bao gia") ||
      norm.includes("tinh tien") ||
      norm.includes("quote") ||
      isBookingIntent(text);

    if (scheduleId && wantsQuote) {
      const quoteRes = await toolDispatcher.dispatch(
        ChatToolNames.GET_BOOKING_QUOTE,
        { scheduleId, quantity, seatType },
        toolContext
      );
      toolLog.push({ name: ChatToolNames.GET_BOOKING_QUOTE, result: quoteRes });
      if (quoteRes.success) {
        const q = quoteRes.data;
        return {
          reply: isEnglish
            ? `Here is your fare quote for **${q.routeName}** (${q.departureTime} on ${q.date}): **${q.quantity}** ${q.seatType.toUpperCase()} seat(s) (${q.seatLabels.join(", ")}), total **${formatVND(q.totalPrice)}**.`
            : `Mình đã tính báo giá cho chuyến **${q.routeName}** (${q.departureTime} ngày ${q.date}): **${q.quantity}** ghế ${q.seatType === "vip" ? "VIP" : "thường"} (**${q.seatLabels.join(", ")}**), tổng cộng **${formatVND(q.totalPrice)}**.`,
          cardType: quoteRes.cardType,
          cardData: quoteRes.cardData,
          provider: "stub",
          model: "offline-stub",
          toolLog,
        };
      }
      return {
        reply: quoteRes.error || "Không thể tạo báo giá cho chuyến này.",
        cardType: "NONE",
        cardData: null,
        provider: "stub",
        model: "offline-stub",
        toolLog,
      };
    }

    if (scheduleId) {
      const detailRes = await toolDispatcher.dispatch(
        ChatToolNames.GET_SCHEDULE_DETAILS,
        { scheduleId },
        toolContext
      );
      toolLog.push({
        name: ChatToolNames.GET_SCHEDULE_DETAILS,
        result: detailRes,
      });
      if (detailRes.success) {
        const d = detailRes.data;
        return {
          reply: isEnglish
            ? `Schedule **#${d.scheduleId}** (${d.routeName} — ${d.companyName}, ${d.departureTime}): **${d.totalAvailableSeats}** seats available (Normal: ${d.availableNormalLabels.join(", ") || "none"}; VIP: ${d.availableVipLabels.join(", ") || "none"}).`
            : `Thông tin chuyến **#${d.scheduleId}** (**${d.routeName}** — **${d.companyName}**, ${d.departureTime} ngày ${d.date}):\n• Còn **${d.totalAvailableSeats}** ghế trống\n• Ghế thường (${formatVND(d.standardPrice)}): ${d.availableNormalLabels.join(", ") || "Hết"}\n• Ghế VIP (${formatVND(d.vipPrice)}): ${d.availableVipLabels.join(", ") || "Hết"}`,
          cardType: detailRes.cardType,
          cardData: detailRes.cardData,
          provider: "stub",
          model: "offline-stub",
          toolLog,
        };
      }
    }

    if (matchedLocations.length > 0) {
      const searchRes = await toolDispatcher.dispatch(
        ChatToolNames.SEARCH_AVAILABLE_TRIPS,
        {
          from: matchedLocations[0],
          to: matchedLocations[1] || "",
          date,
        },
        toolContext
      );
      toolLog.push({
        name: ChatToolNames.SEARCH_AVAILABLE_TRIPS,
        result: searchRes,
      });

      const schedules = searchRes.data?.schedules || [];
      if (schedules.length > 0) {
        // If user explicitly wants quote/booking for a route, quote the first matching trip
        if (wantsQuote) {
          const quoteRes = await toolDispatcher.dispatch(
            ChatToolNames.GET_BOOKING_QUOTE,
            {
              scheduleId: schedules[0].scheduleId,
              quantity,
              seatType,
            },
            toolContext
          );
          toolLog.push({
            name: ChatToolNames.GET_BOOKING_QUOTE,
            result: quoteRes,
          });
          if (quoteRes.success) {
            const q = quoteRes.data;
            return {
              reply: isEnglish
                ? `Fare quote for **${q.routeName}** (${q.companyName}, ${q.departureTime} ${q.date}): **${q.quantity}** seat(s) (**${q.seatLabels.join(", ")}**), total **${formatVND(q.totalPrice)}**.`
                : `Báo giá cho chuyến **${q.routeName}** (**${q.companyName}**, ${q.departureTime} ngày ${q.date}): **${q.quantity}** ghế (**${q.seatLabels.join(", ")}**), tổng tiền **${formatVND(q.totalPrice)}**.`,
              cardType: quoteRes.cardType,
              cardData: quoteRes.cardData,
              provider: "stub",
              model: "offline-stub",
              toolLog,
            };
          }
        }

        const lines = schedules.slice(0, 4).map(
          (s) =>
            `• **${s.routeName}** — **${s.companyName}** (${s.date} ${s.departureTime}→${s.arrivalTime})\n  Thường: **${formatVND(s.standardPrice)}** | VIP: **${formatVND(s.vipPrice)}** | Còn **${s.totalAvailableSeats}** ghế trống`
        );
        return {
          reply: isEnglish
            ? `Found **${searchRes.data.totalMatched}** matching schedules:\n\n${lines.join("\n\n")}`
            : `Tìm thấy **${searchRes.data.totalMatched}** lịch trình phù hợp:\n\n${lines.join("\n\n")}`,
          cardType: searchRes.cardType,
          cardData: searchRes.cardData,
          provider: "stub",
          model: "offline-stub",
          toolLog,
        };
      }
    }

    // 9. General route overview
    const routes = routeRes.data?.routes || [];
    const routeLines = routes
      .slice(0, 6)
      .map(
        (r) =>
          `• **${r.name}** — Từ **${formatVND(r.price)}**${
            r.estimatedTime ? ` (${r.estimatedTime})` : ""
          }`
      )
      .join("\n");

    return {
      reply: isEnglish
        ? `🛣️ **Active Routes on Vivutoday:**\n\n${routeLines}\n\nLet me know your departure, destination, or ticket code to assist you!`
        : `🛣️ **Các tuyến xe đang mở bán trên Vivutoday:**\n\n${routeLines}\n\nBạn có thể hỏi cụ thể tuyến muốn đi, yêu cầu báo giá/giữ ghế, hoặc nhập **Mã vé + SĐT** để tra cứu vé nhé!`,
      cardType: "NONE",
      cardData: null,
      provider: "stub",
      model: "offline-stub",
      suggestions: routes.slice(0, 3).map((r) => `Tìm chuyến ${r.name}`),
      toolLog,
    };
  }
}

module.exports = {
  GeminiStubClient,
  extractDates,
  detectQuantity,
  detectSeatType,
  detectScheduleId,
};

