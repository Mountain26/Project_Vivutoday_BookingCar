import LoadingState from "./LoadingState";
import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import type { Station } from "../types/catalog";
import { API_BASE_URL } from "../api/config";
import { useEffect, useState } from "react";
import "../styles/RouteManager.css";
import type { FormEvent } from "react";
import { Search, Plus, Edit2, Trash2, Route, MapPin } from "lucide-react";
import Swal from "sweetalert2";
import axios from "axios";

interface RouteItem {
  id: string;
  name: string;
  fromStationId?: string;
  toStationId?: string;
  fromStation?: string;
  toStation?: string;
  distance: number;
  estimatedTime: string;
  price: number;
  status: "active" | "inactive";
  image?: string;
}

export function RouteManager() {
  const base = API_BASE_URL;
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [stations, setStations] = useState<Record<string, Station>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteItem | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    fromStationId: "",
    toStationId: "",
    distance: 0,
    estimatedTime: "",
    price: 0,
    status: "active" as "active" | "inactive",
    image: "",
  });

  // sample distance matrix (km) keyed by `${fromId}-${toId}`
  const distanceMatrix: Record<string, number> = {
    // Hà Nội - Hải Phòng (example ids: 1 - 15)
    "1-15": 120,
    "15-1": 120,
    // Hà Nội - Vũng Tàu (1 - 14)
    "1-14": 1600,
    "14-1": 1600,
    // Hà Nội - Quy Nhơn (1 - 13)
    "1-13": 1060,
    "13-1": 1060,
    // TP.HCM - Đà Lạt (example ids: 2 - 3)
    "2-3": 308,
    "3-2": 308,
    // TP.HCM - Nha Trang (2 - 4)
    "2-4": 450,
    "4-2": 450,
  };

  useEffect(() => {
    Promise.all([axios.get(base + "/routes"), axios.get(base + "/stations")])
      .then(([rRes, sRes]) => {
        const sMap: Record<string, Station> = {};
        (sRes.data || []).forEach((s: Station) => (sMap[String(s.id)] = s));
        setStations(sMap);
        const data: RouteItem[] = (rRes.data || []).map((r: RouteItem) => ({
          id: String(r.id),
          name: r.name || "",
          fromStationId: r.fromStationId ? String(r.fromStationId) : undefined,
          toStationId: r.toStationId ? String(r.toStationId) : undefined,
          fromStation:
            sMap[String(r.fromStationId)]?.stations_name ||
            sMap[String(r.fromStationId)]?.location ||
            r.fromStation ||
            "",
          toStation:
            sMap[String(r.toStationId)]?.stations_name ||
            sMap[String(r.toStationId)]?.location ||
            r.toStation ||
            "",
          distance: Number(r.distance ?? 0),
          estimatedTime: r.estimatedTime || "",
          price: Number(r.price ?? 0),
          status: (r.status as RouteItem["status"]) || "active",
          image: r.image || "",
        }));
        setRoutes(data);
      })
      .catch(() => setError("Không tải được danh sách tuyến đường"))
      .finally(() => setLoading(false));
  }, [base]);

  const filteredRoutes = routes.filter((route) => {
    const from = (route.fromStation || "").toLowerCase();
    const to = (route.toStation || "").toLowerCase();
    const name = (route.name || "").toLowerCase();
    const term = searchTerm.toLowerCase();
    return name.includes(term) || from.includes(term) || to.includes(term);
  });
  const pagination = usePagination(filteredRoutes, 6, searchTerm);

  const handleAdd = () => {
    setEditingRoute(null);
    setFormData({
      name: "",
      fromStationId: "",
      toStationId: "",
      distance: 0,
      estimatedTime: "",
      price: 0,
      status: "active",
      image: "",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (route: RouteItem) => {
    setEditingRoute(route);
    setFormData({
      name: route.name,
      fromStationId: String(route.fromStationId ?? ""),
      toStationId: String(route.toStationId ?? ""),
      distance: route.distance,
      estimatedTime: route.estimatedTime,
      price: route.price,
      status: route.status,
      image: route.image || "",
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    const confirm = await Swal.fire({
      title: "Xóa tuyến đường?",
      text: "Hành động này không thể hoàn tác.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Xóa",
      cancelButtonText: "Hủy",
      confirmButtonColor: "#d33",
    });
    if (!confirm.isConfirmed) return;
    try {
      await axios.delete(base + "/routes/" + id);
      setRoutes((prev) => prev.filter((r) => r.id !== id));
      await Swal.fire({
        title: "Đã xóa",
        icon: "success",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch {
      setError("Xóa tuyến đường thất bại");
      await Swal.fire({
        title: "Lỗi",
        text: "Không thể xóa tuyến đường.",
        icon: "error",
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.fromStationId || !formData.toStationId) {
      setError("Vui lòng chọn bến đi và bến đến");
      return;
    }
    if (String(formData.fromStationId) === String(formData.toStationId)) {
      setError("Bến đi và bến đến không được trùng nhau");
      return;
    }
    const hours =
      formData.distance > 0 ? Math.round(formData.distance / 60) : 0;
    const estimatedTime = hours > 0 ? `${hours} giờ` : "";
    try {
      if (editingRoute) {
        await axios.patch(base + "/routes/" + editingRoute.id, {
          ...formData,
          estimatedTime,
        });
        setRoutes((prev) =>
          prev.map((r) =>
            r.id === editingRoute.id
              ? {
                  ...r,
                  ...formData,
                  estimatedTime,
                  fromStation:
                    stations[String(formData.fromStationId)]?.stations_name ||
                    stations[String(formData.fromStationId)]?.location ||
                    r.fromStation,
                  toStation:
                    stations[String(formData.toStationId)]?.stations_name ||
                    stations[String(formData.toStationId)]?.location ||
                    r.toStation,
                }
              : r
          )
        );
      } else {
        const res = await axios.post(base + "/routes", {
          ...formData,
          estimatedTime,
        });
        const created: RouteItem = {
          id: String(res.data?.id ?? Date.now()),
          name: formData.name,
          fromStationId: formData.fromStationId,
          toStationId: formData.toStationId,
          fromStation:
            stations[String(formData.fromStationId)]?.stations_name ||
            stations[String(formData.fromStationId)]?.location ||
            "",
          toStation:
            stations[String(formData.toStationId)]?.stations_name ||
            stations[String(formData.toStationId)]?.location ||
            "",
          distance: formData.distance,
          estimatedTime,
          price: formData.price,
          status: formData.status as RouteItem["status"],
          image: formData.image,
        };
        setRoutes((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
      setError(null);
    } catch {
      setError("Lưu tuyến đường thất bại");
    }
  };

  return (
    <div className="route-manager">
      {loading && (
        <LoadingState variant="cards" label="Đang tải tuyến đường và bến xe..." />
      )}
      {error && <div className="rm-error">{error}</div>}
      {/* Header Actions */}
      <div className="route-manager__actions">
        <div className="rm-search">
          <Search className="rm-search__icon" />
          <input
            type="text"
            placeholder="Tìm kiếm tuyến đường..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="rm-search__input"
          />
        </div>
        <button onClick={handleAdd} className="rm-btn rm-btn-primary">
          <Plus className="w-5 h-5" />
          Thêm tuyến đường
        </button>
      </div>

      {/* Grid View */}
      <div className="route-manager__grid paginated-card-grid">
        {pagination.items.map((route) => (
          <div key={route.id} className="route-card">
            <div className="route-card__header">
              <div className="route-card__icon">
                <Route className="w-6 h-6" />
              </div>
              <div className="route-card__titlewrap">
                <h3 className="route-card__title">{route.name}</h3>
                <span
                  className={`status ${
                    route.status === "active" ? "status--green" : "status--gray"
                  }`}
                >
                  {route.status === "active" ? "Hoạt động" : "Ngưng hoạt động"}
                </span>
              </div>
            </div>

            <div className="route-card__stations">
              <div className="route-card__station">
                <MapPin className="station__icon station__icon--from" />
                <div>
                  <p className="muted-xs">Điểm đi</p>
                  <p className="text-sm">{route.fromStation}</p>
                </div>
              </div>
              <div className="route-card__station">
                <MapPin className="station__icon station__icon--to" />
                <div>
                  <p className="muted-xs">Điểm đến</p>
                  <p className="text-sm">{route.toStation}</p>
                </div>
              </div>
            </div>

            <div className="route-card__meta">
              <div>
                <p className="muted-xs">Quãng đường</p>
                <p>{route.distance} km</p>
              </div>
              <div>
                <p className="muted-xs">Thời gian</p>
                <p>{route.estimatedTime}</p>
              </div>
              <div className="route-card__price">
                <p className="muted-xs">Giá vé từ</p>
                <p className="text-primary">
                  {route.price.toLocaleString("vi-VN")} VNĐ
                </p>
              </div>
            </div>

            <div className="route-card__controls">
              <button
                onClick={() => handleEdit(route)}
                className="rm-btn rm-btn-outline-primary"
              >
                <Edit2 className="w-4 h-4" />
                Sửa
              </button>
              <button
                onClick={() => handleDelete(route.id)}
                className="rm-btn rm-btn-outline-danger"
              >
                <Trash2 className="w-4 h-4" />
                Xóa
              </button>
            </div>
          </div>
        ))}
      </div>
      <Pagination {...pagination} label="tuyến đường" />

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 my-8">
            <h3 className="text-gray-900 mb-4">
              {editingRoute ? "Chỉnh sửa tuyến đường" : "Thêm tuyến đường mới"}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="form-label">Tên tuyến</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="input"
                  placeholder="VD: TP.HCM - Đà Lạt"
                  required
                />
              </div>
              <div className="form-grid">
                <div>
                  <label className="form-label">Bến xe đi</label>
                  <select
                    value={formData.fromStationId}
                    onChange={(e) => {
                      const fromId = e.target.value;
                      const toId = formData.toStationId;
                      const key = `${fromId}-${toId}`;
                      const distance = distanceMatrix[key] || formData.distance;
                      const est =
                        distance > 0 ? `${Math.round(distance / 60)} giờ` : "";
                      const name =
                        fromId && toId
                          ? `${
                              stations[String(fromId)]?.stations_name ||
                              stations[String(fromId)]?.location
                            } - ${
                              stations[String(toId)]?.stations_name ||
                              stations[String(toId)]?.location
                            }`
                          : formData.name;
                      setFormData({
                        ...formData,
                        fromStationId: fromId,
                        distance,
                        estimatedTime: est,
                        name,
                      });
                    }}
                    className="select"
                    required
                  >
                    <option value="">Chọn bến xe</option>
                    {Object.values(stations)
                      .filter((s: Station) => (s.status || "active") === "active")
                      .map((s: Station) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.stations_name || s.location}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Bến xe đến</label>
                  <select
                    value={formData.toStationId}
                    onChange={(e) => {
                      const toId = e.target.value;
                      const fromId = formData.fromStationId;
                      const key = `${fromId}-${toId}`;
                      const distance = distanceMatrix[key] || formData.distance;
                      const est =
                        distance > 0 ? `${Math.round(distance / 60)} giờ` : "";
                      const name =
                        fromId && toId
                          ? `${
                              stations[String(fromId)]?.stations_name ||
                              stations[String(fromId)]?.location
                            } - ${
                              stations[String(toId)]?.stations_name ||
                              stations[String(toId)]?.location
                            }`
                          : formData.name;
                      setFormData({
                        ...formData,
                        toStationId: toId,
                        distance,
                        estimatedTime: est,
                        name,
                      });
                    }}
                    className="select"
                    required
                  >
                    <option value="">Chọn bến xe</option>
                    {Object.values(stations)
                      .filter((s: Station) => (s.status || "active") === "active")
                      .map((s: Station) => (
                        <option key={s.id} value={String(s.id)}>
                          {s.stations_name || s.location}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
              <div className="form-grid">
                <div>
                  <label className="form-label">Quãng đường (km)</label>
                  <input
                    type="number"
                    value={formData.distance}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        distance: parseFloat(e.target.value),
                        // update estimated time live based on distance
                        estimatedTime:
                          parseFloat(e.target.value) > 0
                            ? `${Math.round(
                                parseFloat(e.target.value) / 60
                              )} giờ`
                            : "",
                      })
                    }
                    className="input"
                    min="0"
                    step="0.1"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Thời gian ước tính</label>
                  <input
                    type="text"
                    value={formData.estimatedTime}
                    readOnly
                    className="input"
                    placeholder="Tự động theo quãng đường"
                  />
                </div>
                <div>
                  <label className="form-label">Giá vé (VNĐ)</label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        price: parseInt(e.target.value),
                      })
                    }
                    className="input"
                    min="0"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Link ảnh (tùy chọn)</label>
                  <input
                    type="url"
                    value={formData.image}
                    onChange={(e) =>
                      setFormData({ ...formData, image: e.target.value })
                    }
                    className="input"
                    placeholder="https://..."
                  />
                </div>
              </div>
              <div>
                <label className="form-label">Trạng thái</label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      status: e.target.value as "active" | "inactive",
                    })
                  }
                  className="select"
                >
                  <option value="active">Hoạt động</option>
                  <option value="inactive">Ngưng hoạt động</option>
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
                  {editingRoute ? "Cập nhật" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
