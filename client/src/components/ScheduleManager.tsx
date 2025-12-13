import { useState } from "react";
import "../styles/ScheduleManager.css";
import type { FormEvent } from "react";
import { Search, Plus, Edit2, Trash2, Calendar, Clock } from "lucide-react";

interface Schedule {
  id: string;
  routeName: string;
  vehiclePlate: string;
  companyName: string;
  departureTime: string;
  arrivalTime: string;
  standardPrice: number;
  vipPrice: number;
  status: "active" | "cancelled" | "completed";
  date: string;
}

export function ScheduleManager() {
  const [schedules, setSchedules] = useState<Schedule[]>([
    {
      id: "1",
      routeName: "TP.HCM - Đà Lạt",
      vehiclePlate: "51F-123.45",
      companyName: "Phương Trang",
      departureTime: "08:00",
      arrivalTime: "14:00",
      standardPrice: 250000,
      vipPrice: 350000,
      status: "active",
      date: "2025-12-15",
    },
    {
      id: "2",
      routeName: "TP.HCM - Vũng Tàu",
      vehiclePlate: "51G-678.90",
      companyName: "Mai Linh",
      departureTime: "09:00",
      arrivalTime: "11:30",
      standardPrice: 120000,
      vipPrice: 180000,
      status: "active",
      date: "2025-12-15",
    },
    {
      id: "3",
      routeName: "TP.HCM - Nha Trang",
      vehiclePlate: "51H-234.56",
      companyName: "Thành Bưởi",
      departureTime: "22:00",
      arrivalTime: "06:00",
      standardPrice: 350000,
      vipPrice: 500000,
      status: "active",
      date: "2025-12-15",
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);

  const [formData, setFormData] = useState({
    routeName: "",
    vehiclePlate: "",
    companyName: "",
    departureTime: "",
    arrivalTime: "",
    standardPrice: 0,
    vipPrice: 0,
    status: "active" as "active" | "cancelled" | "completed",
    date: "",
  });

  const filteredSchedules = schedules.filter((schedule) => {
    const matchesSearch =
      schedule.routeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.vehiclePlate.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.companyName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      filterStatus === "all" || schedule.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const handleAdd = () => {
    setEditingSchedule(null);
    setFormData({
      routeName: "",
      vehiclePlate: "",
      companyName: "",
      departureTime: "",
      arrivalTime: "",
      standardPrice: 0,
      vipPrice: 0,
      status: "active",
      date: new Date().toISOString().split("T")[0],
    });
    setIsModalOpen(true);
  };

  const handleEdit = (schedule: Schedule) => {
    setEditingSchedule(schedule);
    setFormData({
      routeName: schedule.routeName,
      vehiclePlate: schedule.vehiclePlate,
      companyName: schedule.companyName,
      departureTime: schedule.departureTime,
      arrivalTime: schedule.arrivalTime,
      standardPrice: schedule.standardPrice,
      vipPrice: schedule.vipPrice,
      status: schedule.status,
      date: schedule.date,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa lịch trình này?")) {
      setSchedules(schedules.filter((s) => s.id !== id));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editingSchedule) {
      setSchedules(
        schedules.map((s) =>
          s.id === editingSchedule.id ? { ...s, ...formData } : s
        )
      );
    } else {
      const newSchedule: Schedule = {
        id: Date.now().toString(),
        ...formData,
      };
      setSchedules([...schedules, newSchedule]);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="schedule-manager">
      {/* Header Actions */}
      <div className="schedule-manager__actions">
        <div className="sc-search">
          <Search className="sc-search__icon" />
          <input
            type="text"
            placeholder="Tìm kiếm lịch trình..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="sc-search__input"
          />
        </div>
        <div className="sc-actions">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="select-ScheduleManager"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Hoạt động</option>
            <option value="cancelled">Đã hủy</option>
            <option value="completed">Hoàn thành</option>
          </select>
          <button onClick={handleAdd} className="sc-btn sc-btn-primary">
            <Plus className="w-5 h-5" />
            Thêm lịch trình
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="sc-table">
        <div className="sc-table__wrap">
          <table className="sc-table__table">
            <thead className="sc-table__head">
              <tr>
                <th className="sc-th">Ngày</th>
                <th className="sc-th">Tuyến đường</th>
                <th className="sc-th">Nhà xe</th>
                <th className="sc-th">Biển số xe</th>
                <th className="sc-th">Giờ đi - Đến</th>
                <th className="sc-th">Giá vé</th>
                <th className="sc-th">Trạng thái</th>
                <th className="sc-th">Thao tác</th>
              </tr>
            </thead>
            <tbody className="sc-tbody">
              {filteredSchedules.map((schedule) => (
                <tr key={schedule.id} className="sc-tr">
                  <td className="sc-td sc-td--date">
                    <div className="sc-date">
                      <Calendar className="sc-date__icon" />
                      <span className="sc-date__text">
                        {new Date(schedule.date).toLocaleDateString("vi-VN")}
                      </span>
                    </div>
                  </td>
                  <td className="sc-td sc-td--route">
                    <span className="sc-cell">{schedule.routeName}</span>
                  </td>
                  <td className="sc-td sc-td--company">
                    {schedule.companyName}
                  </td>
                  <td className="sc-td sc-td--plate">
                    {schedule.vehiclePlate}
                  </td>
                  <td className="sc-td sc-td--time">
                    <div className="sc-time">
                      <Clock className="sc-time__icon" />
                      <span className="sc-time__text">
                        {schedule.departureTime} - {schedule.arrivalTime}
                      </span>
                    </div>
                  </td>
                  <td className="sc-td sc-td--price">
                    <div className="sc-price">
                      <p className="price-row">
                        Thường:{" "}
                        <span className="price">
                          {schedule.standardPrice.toLocaleString("vi-VN")} VNĐ
                        </span>
                      </p>
                      <p className="price-row">
                        VIP:{" "}
                        <span className="price">
                          {schedule.vipPrice.toLocaleString("vi-VN")} VNĐ
                        </span>
                      </p>
                    </div>
                  </td>
                  <td className="sc-td sc-td--status">
                    <span
                      className={`chip ${
                        schedule.status === "active"
                          ? "chip--green"
                          : schedule.status === "cancelled"
                          ? "chip--red"
                          : "chip--gray"
                      }`}
                    >
                      {schedule.status === "active" && "Hoạt động"}
                      {schedule.status === "cancelled" && "Đã hủy"}
                      {schedule.status === "completed" && "Hoàn thành"}
                    </span>
                  </td>
                  <td className="sc-td sc-td--actions">
                    <div className="sc-actions-inline">
                      <button
                        onClick={() => handleEdit(schedule)}
                        className="btn btn-outline-primary"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(schedule.id)}
                        className="btn btn-outline-danger"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 my-8">
            <h3 className="text-gray-900 mb-4">
              {editingSchedule ? "Chỉnh sửa lịch trình" : "Thêm lịch trình mới"}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="form-grid-2">
                <div>
                  <label className="form-label">Tuyến đường</label>
                  <input
                    type="text"
                    value={formData.routeName}
                    onChange={(e) =>
                      setFormData({ ...formData, routeName: e.target.value })
                    }
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Nhà xe</label>
                  <input
                    type="text"
                    value={formData.companyName}
                    onChange={(e) =>
                      setFormData({ ...formData, companyName: e.target.value })
                    }
                    className="input"
                    required
                  />
                </div>
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="form-label">Biển số xe</label>
                  <input
                    type="text"
                    value={formData.vehiclePlate}
                    onChange={(e) =>
                      setFormData({ ...formData, vehiclePlate: e.target.value })
                    }
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Ngày khởi hành</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) =>
                      setFormData({ ...formData, date: e.target.value })
                    }
                    className="input"
                    required
                  />
                </div>
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="form-label">Giờ đi</label>
                  <input
                    type="time"
                    value={formData.departureTime}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        departureTime: e.target.value,
                      })
                    }
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Giờ đến</label>
                  <input
                    type="time"
                    value={formData.arrivalTime}
                    onChange={(e) =>
                      setFormData({ ...formData, arrivalTime: e.target.value })
                    }
                    className="input"
                    required
                  />
                </div>
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="form-label">Giá ghế thường (VNĐ)</label>
                  <input
                    type="number"
                    value={formData.standardPrice}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        standardPrice: parseInt(e.target.value),
                      })
                    }
                    className="input"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Giá ghế VIP (VNĐ)</label>
                  <input
                    type="number"
                    value={formData.vipPrice}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        vipPrice: parseInt(e.target.value),
                      })
                    }
                    className="input"
                    min="0"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="form-label">Trạng thái</label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as any })
                  }
                  className="select"
                >
                  <option value="active">Hoạt động</option>
                  <option value="cancelled">Đã hủy</option>
                  <option value="completed">Hoàn thành</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingSchedule ? "Cập nhật" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
