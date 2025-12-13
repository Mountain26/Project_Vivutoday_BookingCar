import { useState } from "react";
import "../styles/RouteManager.css";
import type { FormEvent } from "react";
import { Search, Plus, Edit2, Trash2, Route, MapPin } from "lucide-react";

interface RouteItem {
  id: string;
  name: string;
  fromStation: string;
  toStation: string;
  distance: number;
  estimatedTime: string;
  price: number;
  status: "active" | "inactive";
}

export function RouteManager() {
  const [routes, setRoutes] = useState<RouteItem[]>([
    {
      id: "1",
      name: "TP.HCM - Đà Lạt",
      fromStation: "Bến xe Miền Đông",
      toStation: "Bến xe Đà Lạt",
      distance: 308,
      estimatedTime: "6 giờ",
      price: 250000,
      status: "active",
    },
    {
      id: "3",
      name: "TP.HCM - Nha Trang",
      fromStation: "Bến xe Miền Đông",
      toStation: "Bến xe Nha Trang",
      distance: 450,
      estimatedTime: "8 giờ",
      price: 350000,
      status: "active",
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoute, setEditingRoute] = useState<RouteItem | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    fromStation: "",
    toStation: "",
    distance: 0,
    estimatedTime: "",
    price: 0,
    status: "active" as "active" | "inactive",
  });

  const filteredRoutes = routes.filter(
    (route) =>
      route.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      route.fromStation.toLowerCase().includes(searchTerm.toLowerCase()) ||
      route.toStation.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAdd = () => {
    setEditingRoute(null);
    setFormData({
      name: "",
      fromStation: "",
      toStation: "",
      distance: 0,
      estimatedTime: "",
      price: 0,
      status: "active",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (route: RouteItem) => {
    setEditingRoute(route);
    setFormData({
      name: route.name,
      fromStation: route.fromStation,
      toStation: route.toStation,
      distance: route.distance,
      estimatedTime: route.estimatedTime,
      price: route.price,
      status: route.status,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa tuyến đường này?")) {
      setRoutes(routes.filter((r) => r.id !== id));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editingRoute) {
      setRoutes(
        routes.map((r) =>
          r.id === editingRoute.id ? { ...r, ...formData } : r
        )
      );
    } else {
      const newRoute: RouteItem = {
        id: Date.now().toString(),
        ...formData,
      };
      setRoutes([...routes, newRoute]);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="route-manager">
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
      <div className="route-manager__grid">
        {filteredRoutes.map((route) => (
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
                  <input
                    type="text"
                    value={formData.fromStation}
                    onChange={(e) =>
                      setFormData({ ...formData, fromStation: e.target.value })
                    }
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Bến xe đến</label>
                  <input
                    type="text"
                    value={formData.toStation}
                    onChange={(e) =>
                      setFormData({ ...formData, toStation: e.target.value })
                    }
                    className="input"
                    required
                  />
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
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        estimatedTime: e.target.value,
                      })
                    }
                    className="input"
                    placeholder="VD: 6 giờ"
                    required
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
