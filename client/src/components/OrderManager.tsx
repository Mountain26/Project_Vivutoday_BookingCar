import { useState } from "react";
import "../styles/OrderManager.css";
import { Search, Download, Eye } from "lucide-react";

interface Order {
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

export function OrderManager() {
  const [orders] = useState<Order[]>([
    {
      id: "1",
      orderCode: "ORD-20251210-001",
      customerName: "Nguyễn Văn A",
      customerPhone: "0901234567",
      routeName: "TP.HCM - Đà Lạt",
      companyName: "Phương Trang",
      departureDate: "2025-12-15",
      departureTime: "08:00",
      seatNumbers: ["A1", "A2"],
      totalPrice: 500000,
      paymentMethod: "MoMo",
      status: "confirmed",
      bookingDate: "2025-12-10 14:30",
    },
    {
      id: "2",
      orderCode: "ORD-20251210-002",
      customerName: "Trần Thị B",
      customerPhone: "0912345678",
      routeName: "TP.HCM - Vũng Tàu",
      companyName: "Mai Linh",
      departureDate: "2025-12-16",
      departureTime: "09:00",
      seatNumbers: ["B3"],
      totalPrice: 120000,
      paymentMethod: "ZaloPay",
      status: "pending",
      bookingDate: "2025-12-10 15:20",
    },
    {
      id: "3",
      orderCode: "ORD-20251209-003",
      customerName: "Lê Văn C",
      customerPhone: "0923456789",
      routeName: "TP.HCM - Nha Trang",
      companyName: "Thành Bưởi",
      departureDate: "2025-12-14",
      departureTime: "22:00",
      seatNumbers: ["C5", "C6", "C7"],
      totalPrice: 1050000,
      paymentMethod: "VNPay",
      status: "confirmed",
      bookingDate: "2025-12-09 10:15",
    },
    {
      id: "4",
      orderCode: "ORD-20251208-004",
      customerName: "Phạm Thị D",
      customerPhone: "0934567890",
      routeName: "TP.HCM - Đà Lạt",
      companyName: "Phương Trang",
      departureDate: "2025-12-13",
      departureTime: "08:00",
      seatNumbers: ["D8"],
      totalPrice: 250000,
      paymentMethod: "Thẻ/ATM",
      status: "cancelled",
      bookingDate: "2025-12-08 16:45",
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterCompany, setFilterCompany] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.orderCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerPhone.includes(searchTerm) ||
      order.routeName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      filterStatus === "all" || order.status === filterStatus;
    const matchesCompany =
      filterCompany === "all" || order.companyName === filterCompany;

    return matchesSearch && matchesStatus && matchesCompany;
  });

  const companies = Array.from(new Set(orders.map((o) => o.companyName)));

  const exportToExcel = () => {
    alert("Xuất dữ liệu ra Excel thành công!");
  };

  const stats = {
    total: orders.length,
    pending: orders.filter((o) => o.status === "pending").length,
    confirmed: orders.filter((o) => o.status === "confirmed").length,
    cancelled: orders.filter((o) => o.status === "cancelled").length,
    revenue: orders
      .filter((o) => o.status !== "cancelled")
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
            Xuất Excel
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
              {filteredOrders.map((order) => (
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
                    <span className={`status ${getStatusColor(order.status)}`}>
                      {getStatusLabel(order.status)}
                    </span>
                  </td>
                  <td className="om-td">
                    <button
                      onClick={() => setSelectedOrder(order)}
                      className="btn btn-outline-primary"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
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

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 my-8">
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
