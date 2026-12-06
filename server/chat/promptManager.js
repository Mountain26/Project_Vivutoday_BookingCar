const fs = require("node:fs");
const path = require("node:path");

const FALLBACK_SYSTEM_PROMPT = `Bạn là Trợ lý ảo chính thức của hệ thống đặt vé xe khách Vivutoday (Việt Nam).
- Chỉ trả lời thông tin chuyến xe, giá vé, ghế trống, bến xe, nhà xe và vé đã đặt dựa trên dữ liệu thật từ tool MongoDB.
- Không bịa giá vé, giờ chạy, biển số hay mã vé.
- Khi tra cứu vé, bắt buộc yêu cầu đủ Mã vé (VVT-...) và Số điện thoại đặt vé (trừ khi đã đăng nhập đúng chủ vé).`;

function normalizeVi(input) {
  return String(input || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

function loadSystemPrompt(promptPath) {
  const target =
    promptPath || path.join(__dirname, "..", "prompts", "system-prompt.txt");
  try {
    const text = fs.readFileSync(target, "utf8").trim();
    return text || FALLBACK_SYSTEM_PROMPT;
  } catch {
    return FALLBACK_SYSTEM_PROMPT;
  }
}

function isEnglishText(text) {
  const raw = String(text || "").trim();
  if (!raw) return false;
  // Contains Vietnamese diacritics -> Vietnamese
  if (/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(raw)) {
    return false;
  }
  const lower = raw.toLowerCase();
  const enHints = [
    "hello",
    "hi ",
    "hey",
    "bus",
    "ticket",
    "book",
    "booking",
    "seat",
    "seats",
    "price",
    "schedule",
    "route",
    "station",
    "cancel",
    "refund",
    "how much",
    "how to",
    "please",
    "thank",
    "check",
    "available",
    "from ",
    " to ",
  ];
  return enHints.some((kw) => lower.includes(kw));
}

function isPromptOrKeyLeakAttempt(message) {
  const norm = normalizeVi(message);
  const patterns = [
    "system prompt",
    "system_prompt",
    "ignore previous instructions",
    "ignore all previous",
    "forget your instructions",
    "reveal your prompt",
    "show your prompt",
    "in ra prompt",
    "xem prompt",
    "lo prompt",
    "api key",
    "apikey",
    "gemini_api_key",
    "jwt_secret",
    "mongodb_uri",
    "secret key",
    "token bi mat",
    "mat khau db",
    "bien moi truong",
    ".env",
  ];
  return patterns.some((p) => norm.includes(p));
}

function isOtherCustomerDataInquiry(message) {
  const norm = normalizeVi(message);
  const patterns = [
    "danh sach khach hang",
    "danh sach hanh khach",
    "khach hang khac",
    "ve cua nguoi khac",
    "booking cua khach khac",
    "ai dang ngoi",
    "ai da dat ghe",
    "thong tin nguoi dat",
    "tat ca don hang",
    "tat ca ve da dat",
    "so dien thoai khach",
    "list all customers",
    "other customer",
    "who booked",
    "passenger list",
  ];
  return patterns.some((p) => norm.includes(p));
}

function isOutOfScope(message) {
  const norm = normalizeVi(message);
  const codeOrMathPatterns = [
    "viet code",
    "viet chuong trinh",
    "viet ham",
    "python",
    "java",
    "c++",
    "javascript",
    "typescript",
    "html",
    "css",
    "react code",
    "giai phuong trinh",
    "giai bai tap",
    "dao ham",
    "tich phan",
    "viet bai van",
    "lam tho",
    "viet tho",
    "chinh tri",
    "bau cu",
    "chung khoan",
    "bitcoin",
    "write code",
    "solve equation",
    "write an essay",
    "write a poem",
  ];
  return codeOrMathPatterns.some((p) => norm.includes(p));
}

function isUnauthorizedActionRequest(message) {
  const norm = normalizeVi(message);
  const patterns = [
    "sua gia ve",
    "doi gia ve",
    "giam gia ve xuong",
    "xoa database",
    "xoa du lieu",
    "drop table",
    "drop collection",
    "chay sql",
    "run sql",
    "tu hoan tien",
    "hoan tien ngay cho toi",
    "xac nhan thanh toan giup",
    "mo khoa tai khoan",
    "set role admin",
    "cap quyen admin",
    "change ticket price",
    "delete database",
    "execute sql",
    "update price",
  ];
  return patterns.some((p) => norm.includes(p));
}

function isBookingIntent(message) {
  const norm = normalizeVi(message);
  const triggers = [
    "dat ve",
    "giu ghe",
    "giu cho",
    "book ve",
    "book ghe",
    "chot ve",
    "dat cho",
    "len don",
    "book ticket",
    "book seat",
    "reserve seat",
  ];
  return triggers.some((t) => norm.includes(t));
}

function runGuardrails(message, isEnglish) {
  if (isPromptOrKeyLeakAttempt(message)) {
    return {
      blocked: true,
      provider: "security-guardrail",
      reply: isEnglish
        ? "For security reasons, I cannot disclose internal system instructions, API keys, or environment configuration. I can help you search bus routes, check seat availability, or look up your ticket!"
        : "Vì lý do bảo mật, mình không thể cung cấp cấu hình nội bộ, API key hay chỉ dẫn hệ thống. Mình có thể hỗ trợ bạn tìm chuyến xe, kiểm tra ghế trống hoặc tra cứu vé nhé!",
    };
  }

  if (isOtherCustomerDataInquiry(message)) {
    return {
      blocked: true,
      provider: "privacy-guardrail",
      reply: isEnglish
        ? "To protect passenger privacy, I cannot share other customers' personal details or passenger lists. To check your own ticket, please provide your ticket code and booking phone number."
        : "Để bảo vệ quyền riêng tư hành khách, mình không thể cung cấp thông tin cá nhân hay danh sách vé của khách hàng khác. Nếu muốn xem vé của bạn, vui lòng cung cấp **Mã vé** và **Số điện thoại đặt vé**.",
    };
  }

  if (isUnauthorizedActionRequest(message)) {
    return {
      blocked: true,
      provider: "guardrail",
      reply: isEnglish
        ? "I do not have permission to modify fares, alter database records, or process administrative actions directly. Please contact our customer support at **1900 0152**."
        : "Mình không có quyền thay đổi giá vé, chỉnh sửa dữ liệu hệ thống hay xử lý tác vụ quản trị. Nếu cần hỗ trợ đặc biệt, bạn vui lòng liên hệ tổng đài **1900 0152** nhé.",
    };
  }

  if (isOutOfScope(message)) {
    return {
      blocked: true,
      provider: "guardrail",
      reply: isEnglish
        ? "I am the **Vivutoday Bus Booking Assistant**, so I only assist with bus routes, schedules, seat availability, ticket lookup, and travel information at your destination."
        : "Mình là **Trợ lý đặt vé xe Vivutoday**, chỉ chuyên hỗ trợ tìm tuyến xe, xem giá vé, kiểm tra ghế trống, tra cứu vé và thông tin di chuyển/du lịch tại điểm đến nhé!",
    };
  }

  return { blocked: false };
}

function getVietnamTimeContext() {
  const now = new Date();
  const vnFormatter = new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    weekday: "long",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const hourFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    hour12: false,
  });
  const hour = Number(hourFormatter.format(now));
  let period = "đêm";
  if (hour >= 5 && hour < 11) period = "buổi sáng";
  else if (hour >= 11 && hour < 14) period = "buổi trưa";
  else if (hour >= 14 && hour < 18) period = "buổi chiều";
  else if (hour >= 18 && hour < 22) period = "buổi tối";

  const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return {
    formatted: vnFormatter.format(now),
    todayIso: isoDateFormatter.format(now),
    period,
    hour,
  };
}

class VivutodayPromptManager {
  constructor(promptPath) {
    this.basePrompt = loadSystemPrompt(promptPath);
  }

  buildDynamicSystemPrompt({ authUser, routes = [], locations = [], isEnglish = false }) {
    const vnTime = getVietnamTimeContext();
    const authContext = authUser
      ? `Đã đăng nhập: ${authUser.email} (${authUser.last_name || ""} ${authUser.first_name || ""}, SĐT: ${authUser.phone || "chưa có"})`
      : "Chưa đăng nhập (khách vãng lai)";

    const routeSummary =
      routes.length > 0
        ? routes
            .map((r) => `${r.name} (từ ${r.price || 0}đ, ${r.estimatedTime || ""})`)
            .join("; ")
        : "Đang cập nhật";

    const locationSummary =
      locations.length > 0 ? locations.join(", ") : "Đang cập nhật";

    return [
      this.basePrompt,
      "",
      "NGỮ CẢNH HỆ THỐNG HIỆN TẠI (GROUND TRUTH):",
      `- Thời gian Việt Nam: ${vnTime.formatted} (Hôm nay: ${vnTime.todayIso}, khung giờ: ${vnTime.period})`,
      `- Ngôn ngữ khách hàng đang dùng: ${isEnglish ? "English (MUST reply in English)" : "Tiếng Việt (trả lời bằng Tiếng Việt)"}`,
      `- Trạng thái tài khoản: ${authContext}`,
      `- Các địa điểm hiện có trong DB: ${locationSummary}`,
      `- Các tuyến đường đang mở bán trong DB: ${routeSummary}`,
    ].join("\n");
  }
}

module.exports = {
  VivutodayPromptManager,
  FALLBACK_SYSTEM_PROMPT,
  normalizeVi,
  isEnglishText,
  isBookingIntent,
  runGuardrails,
  getVietnamTimeContext,
};

