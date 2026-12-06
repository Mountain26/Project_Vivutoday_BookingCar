import axios from "axios";
import { API_BASE_URL } from "./config";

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


export async function cancelOrder(orderId: string): Promise<Order> {
  return (await axios.patch(`${API_BASE_URL}/orders/${orderId}`, { status: 'cancelled' })).data;
}
export async function confirmOrder(orderId: string): Promise<Order> {
  return (await axios.patch(`${API_BASE_URL}/orders/${orderId}`, { status: 'confirmed' })).data;
}
