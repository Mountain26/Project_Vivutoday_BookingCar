import { useState } from "react";
import "../styles/UserManager.css";
import { Search, Eye, Lock, Unlock } from "lucide-react";

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  registeredDate: string;
  totalOrders: number;
  totalSpent: number;
  status: "active" | "locked" | "suspended";
  type: "new" | "loyal";
  lastLogin: string;
}

export function UserManager() {
  const [users, setUsers] = useState<User[]>([
    {
      id: "1",
      name: "Nguyễn Văn A",
      email: "nguyenvana@email.com",
      phone: "0901234567",
      registeredDate: "2025-01-15",
      totalOrders: 25,
      totalSpent: 6250000,
      status: "active",
      type: "loyal",
      lastLogin: "2025-12-12 10:30",
    },
    {
      id: "2",
      name: "Trần Thị B",
      email: "tranthib@email.com",
      phone: "0912345678",
      registeredDate: "2025-11-20",
      totalOrders: 3,
      totalSpent: 850000,
      status: "active",
      type: "new",
      lastLogin: "2025-12-11 15:20",
    },
    {
      id: "3",
      name: "Lê Văn C",
      email: "levanc@email.com",
      phone: "0923456789",
      registeredDate: "2024-06-10",
      totalOrders: 48,
      totalSpent: 14500000,
      status: "active",
      type: "loyal",
      lastLogin: "2025-12-10 09:15",
    },
    {
      id: "4",
      name: "Phạm Thị D",
      email: "phamthid@email.com",
      phone: "0934567890",
      registeredDate: "2025-12-01",
      totalOrders: 1,
      totalSpent: 250000,
      status: "locked",
      type: "new",
      lastLogin: "2025-12-08 14:45",
    },
    {
      id: "5",
      name: "Hoàng Văn E",
      email: "hoangvane@email.com",
      phone: "0945678901",
      registeredDate: "2024-03-22",
      totalOrders: 35,
      totalSpent: 9800000,
      status: "active",
      type: "loyal",
      lastLogin: "2025-12-12 08:00",
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.phone.includes(searchTerm);

    const matchesStatus =
      filterStatus === "all" || user.status === filterStatus;
    const matchesType = filterType === "all" || user.type === filterType;

    return matchesSearch && matchesStatus && matchesType;
  });

  const stats = {
    total: users.length,
    active: users.filter((u) => u.status === "active").length,
    locked: users.filter((u) => u.status === "locked").length,
    newUsers: users.filter((u) => u.type === "new").length,
    loyalUsers: users.filter((u) => u.type === "loyal").length,
  };

  const toggleLock = (id: string) => {
    const user = users.find((u) => u.id === id);
    if (!user) return;

    const newStatus = user.status === "locked" ? "active" : "locked";
    const message =
      newStatus === "locked"
        ? "Bạn có chắc chắn muốn khóa tài khoản này?"
        : "Bạn có chắc chắn muốn mở khóa tài khoản này?";

    if (confirm(message)) {
      setUsers(
        users.map((u) => (u.id === id ? { ...u, status: newStatus } : u))
      );
    }
  };

  // getStatusColor no longer used after refactor

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "active":
        return "Hoạt động";
      case "locked":
        return "Đã khóa";
      case "suspended":
        return "Tạm ngưng";
      default:
        return status;
    }
  };

  return (
    <div className="user-manager">
      {/* Stats */}
      <div className="um-stats">
        <div className="um-stat">
          <p className="muted-sm">Tổng người dùng</p>
          <p className="text-strong">{stats.total}</p>
        </div>
        <div className="um-stat">
          <p className="muted-sm">Đang hoạt động</p>
          <p className="text-green">{stats.active}</p>
        </div>
        <div className="um-stat">
          <p className="muted-sm">Đã khóa</p>
          <p className="text-red">{stats.locked}</p>
        </div>
        <div className="um-stat">
          <p className="muted-sm">Khách mới</p>
          <p className="text-blue">{stats.newUsers}</p>
        </div>
        <div className="um-stat">
          <p className="muted-sm">Khách trung thành</p>
          <p className="text-purple">{stats.loyalUsers}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="um-filters">
        <div className="um-search">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder="Tìm kiếm người dùng..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="um-input um-input--search"
          />
        </div>
        <div className="um-selects">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="um-select"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="locked">Đã khóa</option>
            <option value="suspended">Tạm ngưng</option>
          </select>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="um-select"
          >
            <option value="all">Tất cả loại</option>
            <option value="new">Khách mới</option>
            <option value="loyal">Khách trung thành</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="um-tablewrap">
        <div className="table-scroll">
          <table className="um-table">
            <thead className="um-thead">
              <tr>
                <th className="um-th">Người dùng</th>
                <th className="um-th">Liên hệ</th>
                <th className="um-th">Ngày đăng ký</th>
                <th className="um-th">Đơn hàng</th>
                <th className="um-th">Tổng chi</th>
                <th className="um-th">Loại KH</th>
                <th className="um-th">Trạng thái</th>
                <th className="um-th">Thao tác</th>
              </tr>
            </thead>
            <tbody className="um-tbody">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="um-tr">
                  <td className="um-td">
                    <div className="um-user">
                      <div className="um-avatar">{user.name.charAt(0)}</div>
                      <div>
                        <p className="text-strong">{user.name}</p>
                        <p className="muted-xs">ID: {user.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="um-td">
                    <div>
                      <p className="text-strong-sm">{user.email}</p>
                      <p className="muted-sm">{user.phone}</p>
                    </div>
                  </td>
                  <td className="um-td">
                    <p className="text-strong">
                      {new Date(user.registeredDate).toLocaleDateString(
                        "vi-VN"
                      )}
                    </p>
                    <p className="muted-xs">Đăng nhập: {user.lastLogin}</p>
                  </td>
                  <td className="um-td">
                    <p className="text-strong">{user.totalOrders} đơn</p>
                  </td>
                  <td className="um-td">
                    <p className="text-blue">
                      {(user.totalSpent / 1000000).toFixed(1)}M VNĐ
                    </p>
                  </td>
                  <td className="um-td">
                    <span
                      className={`um-chip ${
                        user.type === "loyal"
                          ? "um-chip--purple"
                          : "um-chip--blue"
                      }`}
                    >
                      {user.type === "loyal" ? "Trung thành" : "Mới"}
                    </span>
                  </td>
                  <td className="um-td">
                    <span
                      className={`um-chip ${
                        user.status === "active"
                          ? "um-chip--green"
                          : user.status === "locked"
                          ? "um-chip--red"
                          : "um-chip--yellow"
                      }`}
                    >
                      {getStatusLabel(user.status)}
                    </span>
                  </td>
                  <td className="um-td">
                    <div className="um-actions">
                      <button
                        onClick={() => setSelectedUser(user)}
                        className="um-btn um-btn-icon um-btn-blue"
                        title="Xem chi tiết"
                      >
                        <Eye className="icon-sm" />
                      </button>
                      <button
                        onClick={() => toggleLock(user.id)}
                        className={`um-btn um-btn-icon ${
                          user.status === "locked"
                            ? "um-btn-green"
                            : "um-btn-red"
                        }`}
                        title={
                          user.status === "locked"
                            ? "Mở khóa"
                            : "Khóa tài khoản"
                        }
                      >
                        {user.status === "locked" ? (
                          <Unlock className="icon-sm" />
                        ) : (
                          <Lock className="icon-sm" />
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredUsers.length === 0 && (
          <div className="um-empty">Không tìm thấy người dùng nào</div>
        )}
      </div>

      {/* User Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 my-8">
            <div className="um-detail__header">
              <div className="um-detail__title">
                <div className="um-detail__avatar">
                  {selectedUser.name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-strong">{selectedUser.name}</h3>
                  <span
                    className={`um-chip ${
                      selectedUser.status === "active"
                        ? "um-chip--green"
                        : selectedUser.status === "locked"
                        ? "um-chip--red"
                        : "um-chip--yellow"
                    }`}
                  >
                    {getStatusLabel(selectedUser.status)}
                  </span>
                </div>
              </div>
            </div>

            <div className="um-detail__section">
              <div className="um-summary">
                <div>
                  <p className="muted-sm">ID người dùng</p>
                  <p className="text-strong">{selectedUser.id}</p>
                </div>
                <div>
                  <p className="muted-sm">Loại khách hàng</p>
                  <span
                    className={`um-chip ${
                      selectedUser.type === "loyal"
                        ? "um-chip--purple"
                        : "um-chip--blue"
                    }`}
                  >
                    {selectedUser.type === "loyal"
                      ? "Khách trung thành"
                      : "Khách mới"}
                  </span>
                </div>
              </div>

              <div className="um-detail__block">
                <h4 className="block__title">Thông tin liên hệ</h4>
                <div className="block__grid">
                  <div>
                    <p className="muted-sm">Email</p>
                    <p className="text-strong">{selectedUser.email}</p>
                  </div>
                  <div>
                    <p className="muted-sm">Số điện thoại</p>
                    <p className="text-strong">{selectedUser.phone}</p>
                  </div>
                </div>
              </div>

              <div className="um-detail__block">
                <h4 className="block__title">Thống kê hoạt động</h4>
                <div className="block__stats">
                  <div className="stat stat--blue">
                    <p className="muted-sm">Tổng đơn hàng</p>
                    <p className="stat__value stat__value--blue">
                      {selectedUser.totalOrders}
                    </p>
                  </div>
                  <div className="stat stat--green">
                    <p className="muted-sm">Tổng chi tiêu</p>
                    <p className="stat__value stat__value--green">
                      {(selectedUser.totalSpent / 1000000).toFixed(1)}M
                    </p>
                  </div>
                </div>
              </div>

              <div className="um-detail__block">
                <h4 className="block__title">Thông tin tài khoản</h4>
                <div className="block__grid-two">
                  <div>
                    <p className="muted-sm">Ngày đăng ký</p>
                    <p className="text-strong">
                      {new Date(selectedUser.registeredDate).toLocaleDateString(
                        "vi-VN"
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="muted-sm">Đăng nhập gần nhất</p>
                    <p className="text-strong">{selectedUser.lastLogin}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="um-detail__actions">
              <button
                onClick={() => toggleLock(selectedUser.id)}
                className={`um-btn um-btn-block ${
                  selectedUser.status === "locked"
                    ? "um-btn-green-solid"
                    : "um-btn-red-solid"
                }`}
              >
                {selectedUser.status === "locked" ? (
                  <>
                    <Unlock className="icon-sm" />
                    Mở khóa tài khoản
                  </>
                ) : (
                  <>
                    <Lock className="icon-sm" />
                    Khóa tài khoản
                  </>
                )}
              </button>
              <button
                onClick={() => setSelectedUser(null)}
                className="um-btn um-btn-secondary"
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
