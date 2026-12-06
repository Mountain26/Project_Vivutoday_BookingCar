import { useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { API_BASE_URL } from "../api/config";
import { rememberTicket } from "../api/http";
import type { TicketRecord } from "./Payment";
import "../styles/Content.css";
const labels: Record<string, string> = {
  pending_payment: "Đang giữ ghế, chờ thanh toán",
  waiting_confirmation: "Chờ nhà xe xác nhận thanh toán",
  paid: "Đã thanh toán, vé đã xác nhận",
  cancelled: "Đã hủy",
  expired: "Đã hết hạn giữ chỗ",
};
export default function TicketLookup() {
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [ticket, setTicket] = useState<TicketRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    setTicket(null);
    try {
      const { data } = await axios.get<TicketRecord[]>(
        `${API_BASE_URL}/tickets`,
        {
          params: {
            ticketCode: code.trim().toUpperCase(),
            phone: phone.trim(),
          },
        },
      );
      if (!data.length)
        setMessage(
          "Không tìm thấy vé khớp mã vé và số điện thoại. Vui lòng kiểm tra lại.",
        );
      else {
        rememberTicket(data[0]);
        setTicket(data[0]);
      }
    } catch (e) {
      setMessage(
        axios.isAxiosError(e)
          ? e.response?.data?.message ||
              "Không kết nối được máy chủ. Vui lòng thử lại."
          : "Không thể tra cứu vé.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function cancel() {
    if (
      !ticket ||
      busy ||
      !window.confirm(
        "Hủy yêu cầu này và trả ghế về danh sách trống? Nếu đã chuyển tiền, hãy liên hệ nhà xe để đối chiếu.",
      )
    )
      return;
    setBusy(true);
    setMessage("");
    try {
      const { data } = await axios.post(
        `${API_BASE_URL}/tickets/${ticket.id}/cancel`,
      );
      setTicket(data.ticket);
      setMessage("Đã hủy yêu cầu và trả ghế.");
    } catch (e) {
      setMessage(
        axios.isAxiosError(e)
          ? e.response?.data?.message || "Không thể hủy. Vui lòng thử lại."
          : "Không thể hủy vé.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Header />
      <main className="content-page">
        <h1>Kiểm tra vé đã đặt</h1>
        <p>
          Nhập mã vé và số điện thoại bạn đã dùng khi đặt. Giữ riêng thông tin
          này để bảo vệ vé của bạn.
        </p>
        <form className="content-form" onSubmit={search}>
          <label>
            Mã vé
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              minLength={6}
              maxLength={80}
              autoComplete="off"
            />
          </label>
          <label>
            Số điện thoại
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              pattern="0[35789][0-9]{8}"
              title="Số điện thoại Việt Nam gồm 10 chữ số"
              autoComplete="tel"
            />
          </label>
          <button disabled={busy}>
            {busy ? "Đang xử lý…" : "Kiểm tra vé"}
          </button>
        </form>
        <p role="status">{message}</p>
        {ticket && (
          <section aria-label="Thông tin vé">
            <h2>Vé {ticket.ticketCode}</h2>
            <p>
              <strong>{labels[ticket.status] || ticket.status}</strong>
            </p>
            <dl className="content-facts">
              <dt>Hành khách</dt>
              <dd>{ticket.passengerInfo.fullName}</dd>
              <dt>Số điện thoại</dt>
              <dd>{ticket.passengerInfo.phone}</dd>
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
              <dt>Tổng tiền</dt>
              <dd>{ticket.totalAmount.toLocaleString("vi-VN")} đ</dd>
              {ticket.holdExpiresAt && (
                <>
                  <dt>Giữ chỗ đến</dt>
                  <dd>
                    {new Date(ticket.holdExpiresAt).toLocaleString("vi-VN")}
                  </dd>
                </>
              )}
            </dl>
            {["pending_payment", "waiting_confirmation"].includes(
              ticket.status,
            ) && (
              <button disabled={busy} onClick={cancel}>
                Hủy yêu cầu giữ chỗ
              </button>
            )}
            {ticket.status === "paid" && (
              <p>
                Để đổi vé hoặc yêu cầu hoàn tiền, vui lòng liên hệ nhà xe. Không
                có giao dịch hoàn tiền tự động khi tra cứu vé.
              </p>
            )}
            <div className="content-actions">
              <Link to="/contact">Gửi yêu cầu hỗ trợ</Link>
              <Link to="/information">Tra cứu liên hệ nhà xe</Link>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
