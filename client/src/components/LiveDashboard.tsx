import LoadingState from "./LoadingState";
import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { API_BASE_URL } from "../api/config";
import type { Order } from "../api/orderApi";
import "../styles/Dashboard.css";
export function LiveDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [refreshedAt, setRefreshedAt] = useState(() => Date.now());
  const [days, setDays] = useState(30);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(`${API_BASE_URL}/orders`, { signal: controller.signal })
      .then(({ data }) => {
        setOrders(data);
        setRefreshedAt(Date.now());
        setError("");
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Không tải được thống kê. Vui lòng thử lại.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [reload]);
  const filtered = useMemo(
    () =>
      orders.filter(
        (o) => Date.parse(o.bookingDate) >= refreshedAt - days * 86400000,
      ),
    [orders, days, refreshedAt],
  );
  const pagination = usePagination([...filtered].sort((a, b) => b.bookingDate.localeCompare(a.bookingDate)), 10, String(days));
  const paid = filtered.filter((o) =>
    ["confirmed", "completed"].includes(o.status),
  );
  const revenue = paid.reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);
  const byDate = new Map<string, number>();
  for (const order of paid) {
    const date = order.bookingDate.slice(0, 10);
    byDate.set(date, (byDate.get(date) || 0) + Number(order.totalPrice || 0));
  }
  const data = [...byDate]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, revenue]) => ({ date, revenue }));
  return (
    <div className="dashboard">
      <div className="db-header">
        <label>
          Khoảng thời gian{" "}
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={1}>24 giờ qua</option>
            <option value={7}>7 ngày qua</option>
            <option value={30}>30 ngày qua</option>
            <option value={365}>365 ngày qua</option>
          </select>
        </label>
        <button
          className="db-btn db-btn-secondary"
          onClick={() => {
            setLoading(true);
            setReload((v) => v + 1);
          }}
          disabled={loading}
        >
          Làm mới
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <LoadingState variant="rows" label="Đang tải thống kê…" />
      ) : (
        <>
          <div className="db-stats">
            {[
              ["Doanh thu đã xác nhận", `${revenue.toLocaleString("vi-VN")} đ`],
              ["Số đơn hàng", filtered.length],
              [
                "Số ghế đã bán",
                paid.reduce((sum, o) => sum + o.seatNumbers.length, 0),
              ],
              [
                "Số đơn đã hủy",
                filtered.filter((o) => o.status === "cancelled").length,
              ],
            ].map(([title, value]) => (
              <div className="db-card" key={title}>
                <p>{title}</p>
                <strong className="text-strong">{value}</strong>
              </div>
            ))}
          </div>
          <section className="db-card">
            <h3>Doanh thu theo ngày</h3>
            {data.length ? (
              <>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Bar
                      dataKey="revenue"
                      name="Doanh thu (đ)"
                      fill="#0879be"
                    />
                  </BarChart>
                </ResponsiveContainer>
                <details>
                  <summary>Xem dữ liệu biểu đồ</summary>
                  <table>
                    <thead>
                      <tr>
                        <th>Ngày</th>
                        <th>Doanh thu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.map((d) => (
                        <tr key={d.date}>
                          <td>{d.date}</td>
                          <td>{d.revenue.toLocaleString("vi-VN")} đ</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              </>
            ) : (
              <p>Chưa có đơn đã xác nhận trong khoảng thời gian này.</p>
            )}
          </section>
          <section className="db-card">
            <h3>Đơn hàng gần đây</h3>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã đơn</th>
                    <th>Khách hàng</th>
                    <th>Tuyến</th>
                    <th>Tổng tiền</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {pagination.items.map((o) => (
                      <tr key={o.id}>
                        <td className="admin-table__strong">{o.orderCode}</td>
                        <td>{o.customerName}</td>
                        <td>{o.routeName}</td>
                        <td>{o.totalPrice.toLocaleString("vi-VN")} đ</td>
                        <td>
                          <span className="admin-chip admin-chip--gray">
                          {
                            {
                              pending: "Chờ xử lý",
                              confirmed: "Đã xác nhận",
                              completed: "Hoàn thành",
                              cancelled: "Đã hủy",
                            }[o.status]
                          }
                          </span>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
              <Pagination {...pagination} label="đơn hàng" />
              {!filtered.length && <p className="admin-empty">Chưa có đơn hàng.</p>}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
