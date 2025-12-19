// Xóa đơn (admin)
export async function deleteOrder(orderId: string): Promise<void> {
  await axios.delete(`${API_BASE_URL}/orders/${orderId}`);
}
// Lấy order theo ticketCode (orderCode)
export async function fetchOrderByTicketCode(ticketCode: string): Promise<Order | null> {
  const response = await axios.get(`${API_BASE_URL}/orders?orderCode=${encodeURIComponent(ticketCode)}`);
  const data = response.data;
  if (Array.isArray(data) && data.length > 0) return data[0];
  return null;
}
// Từ chối/hủy đơn (admin)
export async function cancelOrder(orderId: string): Promise<Order> {
  const response = await axios.patch(`${API_BASE_URL}/orders/${orderId}`, { status: "cancelled" });
  return response.data;
}
// Xác nhận đơn (admin)
export async function confirmOrder(orderId: string): Promise<Order> {
  const response = await axios.patch(`${API_BASE_URL}/orders/${orderId}`, { status: "confirmed" });
  return response.data;
}
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

export interface Order {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  routeName: string;
  companyName: string;
  departureDate: string;
  departureTime: string;
  seatNumbers: string[];
  totalPrice: number;
  paymentMethod: string;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  bookingDate: string;
}

export async function fetchOrders(): Promise<Order[]> {
  const response = await axios.get(`${API_BASE_URL}/orders`);
  return response.data;
}


// Tạo order mới (dùng khi khách thanh toán thành công)
export async function createOrder(order: Omit<Order, "id">): Promise<Order> {
  const response = await axios.post(`${API_BASE_URL}/orders`, order);
  return response.data;
}
