import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import axios from "axios";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { API_BASE_URL } from "../api/config";
import type { TicketRecord } from "./Payment";
import "../styles/Content.css";
type Schedule = {
  routeName: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  vehiclePlate?: string;
  companyName?: string;
};
export default function VerifiedReceipt() {
  const location = useLocation();
  const [params] = useSearchParams();
  const id =
    params.get("ticketId") ||
    (location.state as { ticket?: TicketRecord } | null)?.ticket?.id;
  const [ticket, setTicket] = useState<TicketRecord | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    axios
      .get(`${API_BASE_URL}/tickets/${encodeURIComponent(id)}`, {
        signal: controller.signal,
      })
      .then(async ({ data }) => {
        if (data.ticket.status !== "paid")
          throw new Error(
            "Vé chưa được nhà xe xác nhận. Vui lòng kiểm tra trạng thái trước khi sử dụng.",
          );
        const response = await axios.get(
          `${API_BASE_URL}/schedules/${data.ticket.scheduleId}`,
          { signal: controller.signal },
        );
        if (!controller.signal.aborted) {
          setTicket(data.ticket);
          setSchedule(response.data);
        }
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(
            axios.isAxiosError(e)
              ? e.response?.data?.message ||
                  "Không tải được thông tin vé. Vui lòng tra cứu lại."
              : e.message,
          );
      });
    return () => controller.abort();
  }, [id]);
  return (
    <>
      <Header />
      <main className="content-page receipt-page">
        {!id ? (
          <>
            <h1>Tra cứu để xem vé của bạn</h1>
            <p>Nhập mã vé và số điện thoại để xác minh quyền truy cập.</p>
            <Link to="/check-ticket">Kiểm tra vé</Link>
          </>
        ) : error ? (
          <>
            <h1>Chưa thể hiển thị vé</h1>
            <p role="alert">{error}</p>
            <Link to="/check-ticket">Tra cứu lại vé</Link>
          </>
        ) : !ticket || !schedule ? (
          <p role="status">Đang xác minh thông tin vé…</p>
        ) : (
          <article>
            <h1>Vé đã được xác nhận</h1>
            <p style={{ overflowWrap: "anywhere" }}>
              Mã vé: <strong>{ticket.ticketCode}</strong>
            </p>
            <dl className="content-facts">
              <dt>Hành khách</dt>
              <dd>{ticket.passengerInfo.fullName}</dd>
              <dt>Số điện thoại</dt>
              <dd>{ticket.passengerInfo.phone}</dd>
              <dt>Nhà xe</dt>
              <dd>{schedule.companyName || "Theo thông tin chuyến"}</dd>
              <dt>Tuyến đường</dt>
              <dd>{schedule.routeName}</dd>
              <dt>Khởi hành</dt>
              <dd>
                {schedule.departureTime} · {schedule.date}
              </dd>
              <dt>Biển số</dt>
              <dd>{schedule.vehiclePlate || "Liên hệ nhà xe"}</dd>
              <dt>Ghế</dt>
              <dd>{ticket.seats.map((s) => s.label).join(", ")}</dd>
              <dt>Điểm đón</dt>
              <dd>
                {ticket.passengerInfo.pickUpStation || "Xác nhận với nhà xe"}
              </dd>
              <dt>Điểm trả</dt>
              <dd>
                {ticket.passengerInfo.dropOffStation || "Xác nhận với nhà xe"}
              </dd>
              <dt>Tổng thanh toán</dt>
              <dd>{ticket.totalAmount.toLocaleString("vi-VN")} đ</dd>
            </dl>
            <p>
              Kiểm tra điểm đón và hướng dẫn của nhà xe trước giờ khởi hành. Giữ
              riêng mã vé và số điện thoại đặt vé.
            </p>
            <div className="receipt-actions content-actions">
              <button onClick={() => window.print()}>In vé / lưu PDF</button>
              <Link to="/ticket">Đặt chuyến khác</Link>
              <Link to="/contact">Liên hệ hỗ trợ</Link>
            </div>
          </article>
        )}
      </main>
      <Footer />
    </>
  );
}
