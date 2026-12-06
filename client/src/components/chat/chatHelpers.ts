const ALLOWED_INTERNAL_PREFIXES = [
  "/ticket",
  "/seat-selection",
  "/payment",
  "/booking-success",
  "/check-ticket",
  "/routes",
  "/post-route/",
  "/station",
  "/post",
  "/information",
  "/companies/",
  "/introduce",
  "/login",
  "/profile",
];

export function validateCatalogUrl(rawUrl: string): string | null {
  const url = String(rawUrl || "").trim();
  if (!url) return null;
  const lower = url.toLowerCase();
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("data:") ||
    lower.startsWith("vbscript:") ||
    lower.startsWith("file:") ||
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("//")
  ) {
    return null;
  }

  const pathOnly = url.split("?")[0].split("#")[0];
  const allowed = ALLOWED_INTERNAL_PREFIXES.some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(prefix)
  );
  return allowed ? url : null;
}

export function getTimeAwareHeaderSubtitle(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) return "Chào buổi sáng • Trực tuyến 24/7";
  if (hour >= 11 && hour < 14) return "Hỗ trợ đặt vé buổi trưa • 24/7";
  if (hour >= 14 && hour < 18) return "Hỗ trợ chuyến chiều • 24/7";
  if (hour >= 18 && hour < 22) return "Chuyến tối & đêm • Trực tuyến 24/7";
  return "Trực ban 24/7 • Đặt vé mọi lúc";
}

export function getTimeAwareWelcomeConfig(): {
  welcomeText: string;
  suggestions: string[];
} {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 11) {
    return {
      welcomeText:
        "Chào buổi sáng! Mình là **Trợ lý ảo Vivutoday** 🚌\nBạn đang tìm chuyến xe khởi hành hôm nay, xem số ghế trống hay tra cứu mã vé?",
      suggestions: [
        "Tìm chuyến Hà Nội đi Quy Nhơn",
        "Các tuyến đường đang có",
        "Báo giá 2 ghế chuyến 1",
        "Tra cứu vé",
      ],
    };
  }
  if (hour >= 11 && hour < 14) {
    return {
      welcomeText:
        "Chào buổi trưa! Mình là **Trợ lý ảo Vivutoday** 🚌\nMình có thể kiểm tra ghế trống theo thời gian thực, báo giá & giữ ghế nhanh cho bạn.",
      suggestions: [
        "Tìm chuyến Hà Nội đi Hải Phòng",
        "Các tuyến đường đang có",
        "Danh sách nhà xe",
        "Chính sách hủy vé",
      ],
    };
  }
  if (hour >= 14 && hour < 18) {
    return {
      welcomeText:
        "Chào buổi chiều! Mình là **Trợ lý ảo Vivutoday** 🚌\nBạn cần tìm chuyến xe chiều/tối, kiểm tra ghế VIP hay tra cứu đơn đặt vé?",
      suggestions: [
        "Tìm chuyến Hà Nội đi Quy Nhơn",
        "Bến xe ở Hà Nội",
        "Hướng dẫn đặt vé",
        "Tra cứu vé",
      ],
    };
  }
  if (hour >= 18 && hour < 22) {
    return {
      welcomeText:
        "Chào buổi tối! Mình là **Trợ lý ảo Vivutoday** 🚌\nMình sẵn sàng hỗ trợ bạn đặt vé chuyến đêm hoặc chuẩn bị lịch trình ngày mai.",
      suggestions: [
        "Tìm chuyến Hà Nội đi Quy Nhơn ngày mai",
        "Các tuyến đường đang có",
        "Danh sách nhà xe",
        "Chính sách hủy vé",
      ],
    };
  }
  return {
    welcomeText:
      "Xin chào! Mình là **Trợ lý trực ban 24/7 của Vivutoday** 🚌\nBạn cần tìm chuyến xe, báo giá nhanh hay tra cứu mã vé vào lúc khuya?",
    suggestions: [
      "Tìm chuyến Hà Nội đi Quy Nhơn",
      "Các tuyến đường đang có",
      "Tra cứu vé",
      "Hotline hỗ trợ",
    ],
  };
}

