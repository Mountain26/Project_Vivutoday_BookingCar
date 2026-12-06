import LoadingState from "./LoadingState";
import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import type { Station, Company, Vehicle, Route as RouteRecord } from "../types/catalog";
import { API_BASE_URL } from "../api/config";
import { useEffect, useState } from "react";
import "../styles/ScheduleManager.css";
import type { FormEvent } from "react";
import { Search, Plus, Edit2, Trash2, Calendar, Clock } from "lucide-react";
import axios from "axios";

interface Schedule {
  id: string;
  routeName: string;
  vehiclePlate: string;
  companyName: string;
  routeId?: string;
  vehicleId?: string;
  companyId?: string;
  departureTime: string;
  arrivalTime: string;
  standardPrice: number;
  vipPrice: number;
  status: "active" | "cancelled" | "completed";
  date: string;
}

export function ScheduleManager() {
  const base = API_BASE_URL;
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [companies, setCompanies] = useState<Record<string, Company>>({});
  const [vehicles, setVehicles] = useState<Record<string, Vehicle>>({});
  const [routes, setRoutes] = useState<Record<string, RouteRecord>>({});
  const [stations, setStations] = useState<Record<string, Station>>({});


  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);

  const [formData, setFormData] = useState({
    routeName: "",
    routeId: "",
    vehicleId: "",
    vehiclePlate: "",
    companyId: "",
    companyName: "",
    departureTime: "",
    arrivalTime: "",
    standardPrice: 0,
    vipPrice: 0,
    status: "active" as "active" | "cancelled" | "completed",
    date: "",
  });

  useEffect(() => {
    Promise.all([
      axios.get(base + "/schedules"),
      axios.get(base + "/companies"),
      axios.get(base + "/vehicles"),
      axios.get(base + "/routes"),
      axios.get(base + "/stations"),
    ])
      .then(([schRes, cRes, vRes, rRes, sRes]) => {
        const data: Schedule[] = (schRes.data || []).map((s: Schedule) => ({
          id: String(s.id),
          // keep raw names if present; will derive below when displaying
          routeName: s.routeName || "",
          vehiclePlate: s.vehiclePlate || "",
          companyName: s.companyName || "",
          routeId: String(s.routeId ?? ""),
          vehicleId: String(s.vehicleId ?? ""),
          companyId: String(s.companyId ?? ""),
          departureTime: s.departureTime || "",
          arrivalTime: s.arrivalTime || "",
          standardPrice: Number(s.standardPrice ?? 0),
          vipPrice: Number(s.vipPrice ?? 0),
          status: s.status || "active",
          // The schedule owns its departure date.
          date:
            s.date ||
            new Date().toISOString().split("T")[0],
        }));

        const cMap: Record<string, Company> = {};
        (cRes.data || []).forEach((c: Company) => (cMap[String(c.id)] = c));
        setCompanies(cMap);
        const vMap: Record<string, Vehicle> = {};
        (vRes.data || []).forEach((v: Vehicle) => (vMap[String(v.id)] = v));
        setVehicles(vMap);
        const rMap: Record<string, RouteRecord> = {};
        (rRes.data || []).forEach((r: RouteRecord) => (rMap[String(r.id)] = r));
        setRoutes(rMap);
        const sMap: Record<string, Station> = {};
        (sRes.data || []).forEach((st: Station) => (sMap[String(st.id)] = st));
        setStations(sMap);
        setSchedules(data);
      })
      .catch(() => setError("Không tải được danh sách lịch trình"))
      .finally(() => setLoading(false));
  }, [base]);

  const filteredSchedules = schedules.filter((schedule) => {
    const matchesSearch =
      schedule.routeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.vehiclePlate.toLowerCase().includes(searchTerm.toLowerCase()) ||
      schedule.companyName.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      filterStatus === "all" || schedule.status === filterStatus;

    return matchesSearch && matchesStatus;
  });
  const pagination = usePagination(filteredSchedules, 10, JSON.stringify([searchTerm,filterStatus]));

  const handleAdd = () => {
    setEditingSchedule(null);
    setFormData({
      routeName: "",
      routeId: "",
      vehicleId: "",
      vehiclePlate: "",
      companyId: "",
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
      routeId: String(schedule.routeId ?? ""),
      vehiclePlate: schedule.vehiclePlate,
      vehicleId: String(schedule.vehicleId ?? ""),
      companyName: schedule.companyName,
      companyId: String(schedule.companyId ?? ""),
      departureTime: schedule.departureTime,
      arrivalTime: schedule.arrivalTime,
      standardPrice: schedule.standardPrice,
      vipPrice: schedule.vipPrice,
      status: schedule.status,
      date: schedule.date,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bạn có chắc chắn muốn xóa lịch trình này?")) return;
    try {
      await axios.delete(base + "/schedules/" + id);
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError("Xóa lịch trình thất bại");
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    // validate HH:MM
    const hhmm = /^([01]?\d|2[0-3]):[0-5]\d$/;
    if (
      !hhmm.test(formData.departureTime) ||
      (formData.arrivalTime && !hhmm.test(formData.arrivalTime))
    ) {
      setError("Giờ đi/đến phải theo định dạng HH:MM");
      return;
    }
    // auto-calc arrival if empty: assume 2h duration
    let arrival = formData.arrivalTime;
    if (!arrival && formData.departureTime) {
      const [h, m] = formData.departureTime.split(":").map(Number);
      const total = h * 60 + m + 120;
      const ah = String(Math.floor((total % 1440) / 60)).padStart(2, "0");
      const am = String(total % 60).padStart(2, "0");
      arrival = `${ah}:${am}`;
    }
    try {
      if (editingSchedule) {
        const { data: updated } = await axios.patch(base + "/schedules/" + editingSchedule.id, {
          ...formData,
          arrivalTime: arrival,
        });
        setSchedules((prev) =>
          prev.map((s) =>
            s.id === editingSchedule.id ? updated : s
          )
        );
      } else {
        const res = await axios.post(base + "/schedules", {
          ...formData,
          arrivalTime: arrival,
        });
        const created: Schedule = {
          ...res.data,
          id: String(res.data.id),
        };
        setSchedules((prev) => [created, ...prev]);

      }
      setIsModalOpen(false);
      setError(null);
    } catch (error) {
      setError(axios.isAxiosError(error) ? error.response?.data?.message || "Lưu lịch trình thất bại" : "Lưu lịch trình thất bại");
    }
  };

  // derive display fields from related admin data if schedule fields are blank
  const resolveRouteName = (s: Schedule) => {
    if (s.routeName) return s.routeName;
    const route = routes[String(s.routeId ?? "")];
    if (!route) return "";
    const fromSt = stations[String(route.fromStationId ?? "")]?.stations_name;
    const toSt = stations[String(route.toStationId ?? "")]?.stations_name;
    const fromCity = stations[String(route.fromStationId ?? "")]?.location;
    const toCity = stations[String(route.toStationId ?? "")]?.location;
    if (fromCity && toCity) return `${fromCity} - ${toCity}`;
    if (fromSt && toSt) return `${fromSt} - ${toSt}`;
    return "";
  };
  const resolveCompanyName = (s: Schedule) => {
    if (s.companyName) return s.companyName;
    const c = companies[String(s.companyId ?? "")];
    return c?.name || "";
  };
  const resolveVehiclePlate = (s: Schedule) => {
    if (s.vehiclePlate) return s.vehiclePlate;
    const v = vehicles[String(s.vehicleId ?? "")];
    return v?.plate || v?.name || "";
  };
  const resolveDate = (s: Schedule) => s.date;

  return (
    <div className="schedule-manager">
      {loading && (
        <LoadingState variant="rows" label="Đang tải dữ liệu…" />
      )}
      {error && <div className="sc-banner sc-banner--error">{error}</div>}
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
              {pagination.items.map((schedule) => (
                <tr key={schedule.id} className="sc-tr">
                  <td className="sc-td sc-td--date">
                    <div className="sc-date">
                      <Calendar className="sc-date__icon" />
                      <span className="sc-date__text">
                        {new Date(resolveDate(schedule)).toLocaleDateString(
                          "vi-VN"
                        )}
                      </span>
                    </div>
                  </td>
                  <td className="sc-td sc-td--route">
                    <span className="sc-cell">
                      {resolveRouteName(schedule)}
                    </span>
                  </td>
                  <td className="sc-td sc-td--company">
                    {resolveCompanyName(schedule)}
                  </td>
                  <td className="sc-td sc-td--plate">
                    {resolveVehiclePlate(schedule)}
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
      <Pagination {...pagination} label="lịch trình" />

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
                  <select
                    value={formData.routeId}
                    onChange={(e) =>
                      setFormData({ ...formData, routeId: e.target.value })
                    }
                    className="select"
                    required
                  >
                    <option value="">Chọn tuyến</option>
                    {Object.values(routes).map((r: RouteRecord) => {
                      const from =
                        stations[String(r.fromStationId)]?.location ||
                        stations[String(r.fromStationId)]?.stations_name;
                      const to =
                        stations[String(r.toStationId)]?.location ||
                        stations[String(r.toStationId)]?.stations_name;
                      return (
                        <option key={r.id} value={String(r.id)}>
                          {from} - {to}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="form-label">Nhà xe</label>
                  <select
                    value={formData.companyId}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        companyId: e.target.value,
                        vehicleId: "",
                        vehiclePlate: "",
                        companyName:
                          companies[String(e.target.value)]?.name || "",
                      })
                    }
                    className="select"
                    required
                  >
                    <option value="">Chọn nhà xe</option>
                    {Object.values(companies)
                      .filter((c: Company) => (c.status || "active") === "active")
                      .map((c: Company) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="form-grid-2">
                <div>
                  <label className="form-label">Xe</label>
                  <select
                    value={formData.vehicleId}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        vehicleId: e.target.value,
                        vehiclePlate:
                          vehicles[String(e.target.value)]?.plate ||
                          vehicles[String(e.target.value)]?.name ||
                          "",
                      })
                    }
                    className="select"
                    disabled={!formData.companyId}
                    required
                  >
                    <option value="">Chọn xe</option>
                    {Object.values(vehicles)
                      .filter(
                        (v: Vehicle) =>
                          String(v.companyId) === String(formData.companyId) &&
                          (v.status || "active") === "active"
                      )
                      .map((v: Vehicle) => (
                        <option key={v.id} value={String(v.id)}>
                          {v.name}
                        </option>
                      ))}
                  </select>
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
                    setFormData({ ...formData, status: e.target.value as Schedule["status"] })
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
