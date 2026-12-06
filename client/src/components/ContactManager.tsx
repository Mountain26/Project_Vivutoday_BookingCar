import LoadingState from "./LoadingState";
import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import { useEffect, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from "../api/config";
type Contact = {
  id: string;
  name?: string;
  fullName?: string;
  email: string;
  phone: string;
  message?: string;
  subject?: string;
  status?: string;
  createdAt?: string;
};
export function ContactManager() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const pagination = usePagination(contacts, 10, '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(`${API_BASE_URL}/contacts`, { signal: controller.signal })
      .then(({ data }) => setContacts(data))
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Không tải được yêu cầu hỗ trợ.");
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  async function resolve(contact: Contact) {
    if (busy) return;
    setBusy(contact.id);
    setError("");
    try {
      const { data } = await axios.patch(
        `${API_BASE_URL}/contacts/${contact.id}`,
        { status: "resolved" },
      );
      setContacts((current) =>
        current.map((c) => (c.id === contact.id ? data : c)),
      );
    } catch {
      setError("Không lưu được trạng thái. Vui lòng thử lại.");
    } finally {
      setBusy(null);
    }
  }
  return (
    <section className="admin-panel">
      <div className="admin-panel__head">
        <div>
          <h2 className="admin-panel__title">Yêu cầu hỗ trợ</h2>
          <p className="admin-panel__sub">
            {contacts.length} yêu cầu · {contacts.filter((c) => c.status === "resolved").length} đã xử lý
          </p>
        </div>
      </div>
      {error && <p role="alert" className="admin-alert admin-alert--error">{error}</p>}
      {loading && <LoadingState variant="rows" label="Đang tải yêu cầu hỗ trợ…"/>}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Khách hàng</th>
              <th>Liên hệ</th>
              <th>Nội dung</th>
              <th>Thời gian</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {pagination.items.map((c) => (
              <tr key={c.id}>
                <td className="admin-table__strong">{c.name || c.fullName}</td>
                <td>
                  <a href={`mailto:${c.email}`}>{c.email}</a>
                  <br />
                  <a href={`tel:${c.phone}`}>{c.phone}</a>
                </td>
                <td className="admin-table__message">
                  {c.message || c.subject}
                </td>
                <td>
                  {c.createdAt
                    ? new Date(c.createdAt).toLocaleString("vi-VN")
                    : "Chưa cập nhật"}
                </td>
                <td>
                  {c.status === "resolved" ? (
                    <span className="admin-chip admin-chip--green">Đã xử lý</span>
                  ) : (
                    <button
                      className="admin-btn admin-btn--primary"
                      disabled={!!busy}
                      onClick={() => resolve(c)}
                    >
                      {busy === c.id ? "Đang lưu…" : "Đánh dấu đã xử lý"}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && !contacts.length && !error && <p className="admin-empty">Chưa có yêu cầu hỗ trợ.</p>}
      </div>
      <Pagination {...pagination} label="yêu cầu" />
    </section>
  );
}
