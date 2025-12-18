// Định nghĩa enum status và mapping tiếng Việt cho trạng thái đơn hàng
export type OrderStatus = "pending" | "confirmed" | "cancelled";
export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Chờ nhà xe xác nhận",
  confirmed: "Đã xác nhận",
  cancelled: "Đã hủy",
};