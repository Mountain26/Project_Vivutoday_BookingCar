import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import axios from "axios";

import { useState, useEffect } from "react";
import "../styles/OrderManager.css";
import { Search, Download, Eye } from "lucide-react";

import { fetchOrders, confirmOrder, cancelOrder } from "../api/orderApi";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import type { Order } from "../api/orderApi";

// ...existing code...

export function OrderManager() {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetchOrders()
      .then((data) => {
        if (!cancelled) {
          setOrders(data);
        }
      }).catch(() => { if (!cancelled) void Swal.fire("Không tải được đơn hàng", "Vui lòng thử lại sau.", "error"); });
    return () => {
      cancelled = true;
    };
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all"); // "all" | OrderStatus
  const [filterCompany, setFilterCompany] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [processingId, setProcessingId] = useState<string | null>(null);
  const processOrder = async (orderId: string, approve: boolean) => {
    if (processingId) return;
    setProcessingId(orderId);
    try {
      if (approve) await confirmOrder(orderId); else await cancelOrder(orderId);
      setOrders(await fetchOrders());
    } catch (e) { await Swal.fire('Không xử lý được đơn', axios.isAxiosError(e) ? e.response?.data?.message || 'Vui lòng thử lại.' : 'Vui lòng thử lại.', 'error'); }
    finally { setProcessingId(null); }
  };
  const handleConfirmOrder = (id: string) => processOrder(id, true);
  const handleCancelOrder = (id: string) => processOrder(id, false);

  // Hàm chuẩn hóa tránh lỗi undefined/null
  const normalized = (v: unknown) => String(v ?? "").trim().toLowerCase();

  const filteredOrders = orders.filter((order) => {
    const s = normalized(order.status);
    const matchesStatus = filterStatus === "all" ? true : s === filterStatus;
    const matchesSearch =
      normalized(order.orderCode).includes(normalized(searchTerm)) ||
      normalized(order.customerName).includes(normalized(searchTerm)) ||
      normalized(order.customerPhone).includes(normalized(searchTerm)) ||
      normalized(order.routeName).includes(normalized(searchTerm));
    const matchesCompany =
      filterCompany === "all" || order.companyName === filterCompany;
    return matchesSearch && matchesStatus && matchesCompany;
  });
  const pagination = usePagination(filteredOrders, 10, JSON.stringify([searchTerm,filterStatus,filterCompany]));

  const companies = Array.from(new Set(orders.map((o) => o.companyName)));

  const exportToExcel = () => {
    const cell = (value: unknown) => '"' + String(value ?? '').replace(/^[=+@-]/, "'$&").replaceAll('"', '""') + '"';
    const rows = [['Mã đơn', 'Khách hàng', 'Điện thoại', 'Tuyến', 'Ngày đi', 'Ghế', 'Tổng tiền', 'Trạng thái'], ...filteredOrders.map(o => [o.orderCode, o.customerName, o.customerPhone, o.routeName, o.departureDate, o.seatNumbers.join(' / '), o.totalPrice, o.status])];
    const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url; link.download = 'vivutoday-orders.csv'; link.click(); URL.revokeObjectURL(url);
  };

  const stats = {
    total: orders.length,
    pending: orders.filter((o) => o.status === "pending").length,
    confirmed: orders.filter((o) => o.status === "confirmed").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
    revenue: orders
      .filter((o) => ["confirmed", "completed"].includes(o.status))
      .reduce((sum, o) => sum + o.totalPrice, 0),
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "confirmed":
        return "bg-green-100 text-green-700";
      case "cancelled":
        return "bg-red-100 text-red-700";
      case "completed":
        return "bg-blue-100 text-blue-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "pending":
        return "Chờ xác nhận";
      case "confirmed":
        return "Đã xác nhận";
      case "cancelled":
        return "Đã hủy";
      case "completed":
        return "Hoàn thành";
      default:
        return status;
    }
  };

  return (
    <div className="order-manager">
      {/* Stats */}
      <div className="order-manager__stats">
        <div className="stat-card">
          <p className="text-sm text-gray-600 mb-1">Tổng đơn</p>
          <p className="text-gray-900">{stats.total}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-gray-600 mb-1">Chờ xác nhận</p>
          <p className="text-yellow-600">{stats.pending}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-gray-600 mb-1">Đã xác nhận</p>
          <p className="text-green-600">{stats.confirmed}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-gray-600 mb-1">Đã hủy</p>
          <p className="text-red-600">{stats.cancelled}</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-gray-600 mb-1">Doanh thu</p>
          <p className="text-blue-600">
            {(stats.revenue / 1000000).toFixed(1)}M
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="order-manager__filters">
        <div className="om-search">
          <Search className="om-search__icon" />
          <input
            type="text"
            placeholder="Tìm kiếm đơn hàng..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="om-search__input"
          />
        </div>
        <div className="om-filter-controls">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="om-select"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ xác nhận</option>
            <option value="confirmed">Đã xác nhận</option>
            <option value="cancelled">Đã hủy</option>
            <option value="completed">Hoàn thành</option>
          </select>
          <select
            value={filterCompany}
            onChange={(e) => setFilterCompany(e.target.value)}
            className="om-select"
          >
            <option value="all">Tất cả nhà xe</option>
            {companies.map((company) => (
              <option key={company} value={company}>
                {company}
              </option>
            ))}
          </select>
          <button onClick={exportToExcel} className="om-btn om-btn-primary">
            <Download className="w-5 h-5" />
            Xuất CSV
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="om-table">
        <div className="om-table__wrap">
          <table className="w-full">
            <thead className="om-table__head">
              <tr>
                <th className="om-th">Mã đơn</th>
                <th className="om-th">Khách hàng</th>
                <th className="om-th">Tuyến đường</th>
                <th className="om-th">Nhà xe</th>
                <th className="om-th">Ngày đi</th>
                <th className="om-th">Ghế</th>
                <th className="om-th">Tổng tiền</th>
                <th className="om-th">Trạng thái</th>
                <th className="om-th">Thao tác</th>
              </tr>
            </thead>
            <tbody className="om-tbody">
              {pagination.items.map((order) => (
                <tr key={order.id} className="om-tr">
                  <td className="om-td">
                    <span className="text-primary">{order.orderCode}</span>
                  </td>
                  <td className="om-td">
                    <div>
                      <p className="text-gray-900">{order.customerName}</p>
                      <p className="text-sm text-gray-500">
                        {order.customerPhone}
                      </p>
                    </div>
                  </td>
                  <td className="om-td text-muted">{order.routeName}</td>
                  <td className="om-td text-muted">{order.companyName}</td>
                  <td className="om-td">
                    <div>
                      <p className="text-gray-900">
                        {new Date(order.departureDate).toLocaleDateString(
                          "vi-VN"
                        )}
                      </p>
                      <p className="text-sm text-gray-500">
                        {order.departureTime}
                      </p>
                    </div>
                  </td>
                  <td className="om-td">
                    <div className="flex flex-wrap gap-1">
                      {order.seatNumbers.map((seat, index) => (
                        <span key={index} className="chip chip--primary">
                          {seat}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="om-td">
                    <p className="text-gray-900">
                      {order.totalPrice.toLocaleString("vi-VN")} VNĐ
                    </p>
                    <p className="text-xs text-gray-500">
                      {order.paymentMethod}
                    </p>
                  </td>
                  <td className="om-td">
                      <span
                        className={`status ${getStatusColor(order.status)}`}
                        style={
                          ["confirmed", "cancelled"].includes(order.status)
                            ? { textAlign: "center", display: "inline-block", width: "100%" }
                            : undefined
                        }
                      >
                        {getStatusLabel(order.status)}
                      </span>
                  </td>
                  <td className="om-td">
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={() => setSelectedOrder(order)}
                        className="btn btn-outline-primary"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {order.status === "pending" && (
                        <>
                          <button
                            disabled={!!processingId}
                            onClick={() => handleConfirmOrder(order.id)}
                            className="btn btn-success"
                              style={{ marginLeft: 4, textAlign: "center" }}
                          >
                            Xác nhận
                          </button>
                          <button
                            disabled={!!processingId}
                            onClick={() => handleCancelOrder(order.id)}
                            className="btn btn-danger"
                              style={{ marginLeft: 4, textAlign: "center" }}
                          >
                            Từ chối
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredOrders.length === 0 && (
          <div className="om-empty">Không tìm thấy đơn hàng nào</div>
        )}
      </div>
      <Pagination {...pagination} label="đơn hàng" />

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50">
          <div
            className="bg-white rounded-xl max-w-xl w-full p-6 my-8"
            style={{ maxHeight: "80vh", overflowY: "auto" }}
          >
            <h3 className="text-gray-900 mb-4">Chi tiết đơn đặt vé</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Mã đơn hàng</p>
                  <p className="text-gray-900">{selectedOrder.orderCode}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Ngày đặt</p>
                  <p className="text-gray-900">{selectedOrder.bookingDate}</p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-gray-700 mb-3">Thông tin khách hàng</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Họ tên</p>
                    <p className="text-gray-900">
                      {selectedOrder.customerName}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Số điện thoại</p>
                    <p className="text-gray-900">
                      {selectedOrder.customerPhone}
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-gray-700 mb-3">Thông tin chuyến đi</h4>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Tuyến đường</p>
                      <p className="text-gray-900">{selectedOrder.routeName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Nhà xe</p>
                      <p className="text-gray-900">
                        {selectedOrder.companyName}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Ngày khởi hành
                      </p>
                      <p className="text-gray-900">
                        {new Date(
                          selectedOrder.departureDate
                        ).toLocaleDateString("vi-VN")}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        Giờ khởi hành
                      </p>
                      <p className="text-gray-900">
                        {selectedOrder.departureTime}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Số ghế</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedOrder.seatNumbers.map((seat, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 bg-blue-100 text-blue-700 rounded-lg"
                        >
                          {seat}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-gray-700 mb-3">Thông tin thanh toán</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Phương thức</p>
                    <p className="text-gray-900">
                      {selectedOrder.paymentMethod}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Tổng tiền</p>
                    <p className="text-blue-600">
                      {selectedOrder.totalPrice.toLocaleString("vi-VN")} VNĐ
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t pt-4">
                <p className="text-sm text-gray-500 mb-1">Trạng thái</p>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-xs ${getStatusColor(
                    selectedOrder.status
                  )}`}
                >
                  {getStatusLabel(selectedOrder.status)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
