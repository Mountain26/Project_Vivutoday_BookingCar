import { useState } from "react";
import type { FormEvent } from "react";
import axios from "axios";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { API_BASE_URL } from "../api/config";
import "../styles/Content.css";
export default function Contact() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true);
    setMessage("");
    try {
      await axios.post(`${API_BASE_URL}/contacts`, data);
      form.reset();
      setMessage(
        "Yêu cầu đã được lưu. Đơn vị vận hành sẽ kiểm tra thông tin bạn gửi.",
      );
    } catch (e) {
      setMessage(
        axios.isAxiosError(e)
          ? e.response?.data?.message ||
              "Không gửi được yêu cầu. Vui lòng thử lại."
          : "Không gửi được yêu cầu.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Header />
      <main className="content-page">
        <h1>Liên hệ hỗ trợ</h1>
        <p>
          Gửi mã vé và nội dung cần hỗ trợ. Với vấn đề sát giờ khởi hành, hãy
          liên hệ nhà xe trực tiếp. Không gửi mật khẩu hoặc thông tin ngân hàng.
        </p>
        <form className="content-form" onSubmit={submit}>
          <label>
            Họ tên
            <input
              name="name"
              required
              minLength={3}
              maxLength={100}
              autoComplete="name"
            />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
            />
          </label>
          <label>
            Số điện thoại
            <input
              name="phone"
              type="tel"
              required
              pattern="0[35789][0-9]{8}"
              title="Số điện thoại Việt Nam gồm 10 chữ số"
              autoComplete="tel"
            />
          </label>
          <label>
            Nội dung
            <textarea
              name="message"
              required
              minLength={10}
              maxLength={5000}
              rows={6}
            />
          </label>
          <button disabled={busy}>{busy ? "Đang gửi…" : "Gửi yêu cầu"}</button>
          <p role="status">{message}</p>
        </form>
      </main>
      <Footer />
    </>
  );
}
