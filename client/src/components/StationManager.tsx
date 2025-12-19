import { useEffect, useState } from "react";
import "../styles/StationManager.css";
import type { FormEvent } from "react";
import { Search, Plus, Edit2, Trash2, MapPin } from "lucide-react";
import Swal from "sweetalert2";
import axios from "axios";

interface Station {
  id: string;
  name: string;
  city: string;
  status: "active" | "inactive";
  address?: string;
  phone?: string;
  image?: string;
  wallpaper?: string;
  descriptions?: string;
}

interface StationResponse {
  id: string | number;
  stations_name?: string;
  name?: string;
  location?: string;
  city?: string;
  status?: string;
  address?: string;
  phone?: string;
  image?: string;
  wallpaper?: string;
  descriptions?: string;
}

type StationFormData = {
  name: string;
  address: string;
  city: string;
  phone: string;
  status: "active" | "inactive";
  image: string;
  wallpaper: string;
  descriptions: string;
};

export function StationManager() {
  const base = "http://localhost:8080";
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStation, setEditingStation] = useState<Station | null>(null);
  const itemsPerPage = 5;

  const [formData, setFormData] = useState<StationFormData>({
    name: "",
    city: "",
    status: "active",
    address: "",
    phone: "",
    image: "",
    wallpaper: "",
    descriptions: "",
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof StationFormData, string>>
  >({});

  const clearError = (field: keyof StationFormData) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const updated = { ...prev };
      delete updated[field];
      return updated;
    });
  };

  const inputClass = (field: keyof StationFormData) =>
    `w-full px-3 py-2 rounded-lg focus:ring-2 ${
      errors[field]
        ? "border border-red-500 focus:ring-red-500 focus:border-red-500"
        : "border border-gray-300 focus:ring-blue-500 focus:border-transparent"
    }`;

  const validateForm = (): Partial<Record<keyof StationFormData, string>> => {
    const validationErrors: Partial<Record<keyof StationFormData, string>> = {};
    if (!formData.name.trim()) {
      validationErrors.name = "Vui lòng nhập tên bến xe";
    }
    if (!formData.address.trim()) {
      validationErrors.address = "Vui lòng nhập địa chỉ";
    }
    if (!formData.city.trim()) {
      validationErrors.city = "Vui lòng nhập thành phố";
    }
    if (!formData.phone.trim()) {
      validationErrors.phone = "Vui lòng nhập số điện thoại";
    }
    return validationErrors;
  };

  useEffect(() => {
    axios
      .get<StationResponse[]>(base + "/stations")
      .then((res) => {
        const normalizeStatus = (
          status?: string
        ): "active" | "inactive" =>
          status === "inactive" ? "inactive" : "active";

        const data: Station[] = (res.data ?? []).map((s) => ({
          id: String(s.id),
          name: s.stations_name || s.name || "",
          city: s.location || s.city || "",
          status: normalizeStatus(s.status),
          address: s.address || "",
          phone: s.phone || "",
          image: s.image || "",
          wallpaper: s.wallpaper || "",
          descriptions: s.descriptions || "",
        }));
        setStations(data);
      })
      .catch(() => setError("Không tải được bến xe"))
      .finally(() => setLoading(false));
  }, []);

  const filteredStations = stations.filter((station) => {
    if ((station.status || "active") !== "active") return false;
    const term = searchTerm.toLowerCase();
    const name = (station.name || "").toLowerCase();
    const city = (station.city || "").toLowerCase();
    const address = (station.address || "").toLowerCase();
    return name.includes(term) || city.includes(term) || address.includes(term);
  });

  const totalPages = Math.ceil(filteredStations.length / itemsPerPage);
  const paginatedStations = filteredStations.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleAdd = () => {
    setEditingStation(null);
    setFormData({
      name: "",
      address: "",
      city: "",
      phone: "",
      status: "active",
      image: "",
      wallpaper: "",
      descriptions: "",
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const handleEdit = (station: Station) => {
    setEditingStation(station);
    setFormData({
      name: station.name,
      city: station.city,
      status: station.status,
      address: station.address || "",
      phone: station.phone || "",
      image: station.image || "",
      wallpaper: station.wallpaper || "",
      descriptions: station.descriptions || "",
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    const confirm = await Swal.fire({
      title: "Xóa bến xe?",
      text: "Hành động này không thể hoàn tác.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Xóa",
      cancelButtonText: "Hủy",
      confirmButtonColor: "#d33",
    });
    if (!confirm.isConfirmed) return;
    try {
      await axios.delete(base + "/stations/" + id);
      setStations((prev) => prev.filter((s) => s.id !== id));
      await Swal.fire({
        title: "Đã xóa",
        icon: "success",
        timer: 1200,
        showConfirmButton: false,
      });
    } catch {
      setError("Xóa bến xe thất bại");
      await Swal.fire({
        title: "Lỗi",
        text: "Không thể xóa bến xe.",
        icon: "error",
      });
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    try {
      if (editingStation) {
        await axios.patch(base + "/stations/" + editingStation.id, {
          stations_name: formData.name,
          location: formData.city,
          status: formData.status,
          address: formData.address,
          phone: formData.phone,
          image: formData.image,
          wallpaper: formData.wallpaper,
          descriptions: formData.descriptions,
        });
        setStations((prev) =>
          prev.map((s) =>
            s.id === editingStation.id ? { ...s, ...formData } : s
          )
        );
      } else {
        const res = await axios.post(base + "/stations", {
          stations_name: formData.name,
          location: formData.city,
          status: formData.status,
          address: formData.address,
          phone: formData.phone,
          image: formData.image,
          wallpaper: formData.wallpaper,
          descriptions: formData.descriptions,
        });
        const created: Station = {
          id: String(res.data?.id ?? Date.now()),
          ...formData,
        };
        setStations((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
      setError(null);
      setErrors({});
    } catch {
      setError("Lưu bến xe thất bại");
    }
  };

  return (
    <div className="station-manager">
      {loading && <div className="sm-loading">Đang tải bến xe...</div>}
      {error && <div className="sm-error">{error}</div>}
      {/* Header Actions */}
      <div className="station-manager__actions">
        <div className="sm-search">
          <Search className="sm-search__icon" />
          <input
            type="text"
            placeholder="Tìm kiếm bến xe..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="sm-search__input"
          />
        </div>
        <button onClick={handleAdd} className="sm-btn sm-btn-primary">
          <Plus className="w-5 h-5" />
          Thêm bến xe
        </button>
      </div>

      {/* Table */}
      <div className="sm-table">
        <div className="sm-table__wrap">
          <table className="sm-table__table">
            <thead className="sm-table__head">
              <tr>
                <th className="sm-th">Tên bến xe</th>
                <th className="sm-th">Số điện thoại</th>
                <th className="sm-th">Thành phố</th>
                <th className="sm-th">Địa chỉ</th>
                <th className="sm-th">Trạng thái</th>
                <th className="sm-th">Thao tác</th>
              </tr>
            </thead>
            <tbody className="sm-tbody">
              {paginatedStations.map((station) => (
                <tr key={station.id} className="sm-tr">
                  <td className="sm-td sm-td--name">
                    <div className="sm-cell-name">
                      <div className="sm-cell-icon">
                        <MapPin className="w-5 h-5" />
                      </div>
                      <span className="sm-cell-title">{station.name}</span>
                    </div>
                  </td>
                  <td className="sm-td sm-td--phone">{station.phone || "-"}</td>
                  <td className="sm-td sm-td--city">{station.city}</td>
                  <td className="sm-td sm-td--address">
                    {station.address || "-"}
                  </td>
                  <td className="sm-td sm-td--status">
                    <span
                      className={`chip ${
                        station.status === "active"
                          ? "chip--green"
                          : "chip--gray"
                      }`}
                    >
                      {station.status === "active"
                        ? "Hoạt động"
                        : "Ngưng hoạt động"}
                    </span>
                  </td>
                  <td className="sm-td sm-td--actions">
                    <div className="sm-actions">
                      <button
                        onClick={() => handleEdit(station)}
                        className="btn btn-outline-primary"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(station.id)}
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

        {/* Pagination */}
        <div className="sm-table__footer">
          <p className="sm-table__summary">
            Hiển thị {(currentPage - 1) * itemsPerPage + 1} -{" "}
            {Math.min(currentPage * itemsPerPage, filteredStations.length)}{" "}
            trong tổng số {filteredStations.length} bến xe
          </p>
          <div className="sm-pagination">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="btn btn-secondary"
            >
              Trước
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`btn ${
                  currentPage === page ? "btn-primary" : "btn-secondary"
                }`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() =>
                setCurrentPage(Math.min(totalPages, currentPage + 1))
              }
              disabled={currentPage === totalPages}
              className="btn btn-secondary"
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 my-8 sm-modal">
            <h3 className="text-gray-900 mb-4">
              {editingStation ? "Chỉnh sửa bến xe" : "Thêm bến xe mới"}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Tên bến xe
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => {
                    clearError("name");
                    setFormData({ ...formData, name: e.target.value });
                  }}
                  className={inputClass("name")}
                  required
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">{errors.name}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Địa chỉ
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => {
                    clearError("address");
                    setFormData({ ...formData, address: e.target.value });
                  }}
                  className={inputClass("address")}
                  required
                />
                {errors.address && (
                  <p className="mt-1 text-sm text-red-600">{errors.address}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Thành phố
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => {
                    clearError("city");
                    setFormData({ ...formData, city: e.target.value });
                  }}
                  className={inputClass("city")}
                  required
                />
                {errors.city && (
                  <p className="mt-1 text-sm text-red-600">{errors.city}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => {
                    clearError("phone");
                    setFormData({ ...formData, phone: e.target.value });
                  }}
                  className={inputClass("phone")}
                  required
                />
                {errors.phone && (
                  <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Link ảnh (image URL)
                </label>
                <input
                  type="text"
                  value={formData.image}
                  onChange={(e) => {
                    clearError("image");
                    setFormData({ ...formData, image: e.target.value });
                  }}
                  placeholder="https://..."
                  className={inputClass("image")}
                />
                {errors.image && (
                  <p className="mt-1 text-sm text-red-600">{errors.image}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Ảnh nền (wallpaper)
                </label>
                <input
                  type="text"
                  value={formData.wallpaper}
                  onChange={(e) => {
                    clearError("wallpaper");
                    setFormData({ ...formData, wallpaper: e.target.value });
                  }}
                  placeholder="ví dụ: haiphong_wall.jpg"
                  className={inputClass("wallpaper")}
                />
                {errors.wallpaper && (
                  <p className="mt-1 text-sm text-red-600">{errors.wallpaper}</p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Mô tả
                </label>
                <textarea
                  value={formData.descriptions}
                  onChange={(e) => {
                    clearError("descriptions");
                    setFormData({
                      ...formData,
                      descriptions: e.target.value,
                    });
                  }}
                  rows={3}
                  className={inputClass("descriptions")}
                />
                {errors.descriptions && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.descriptions}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Trạng thái
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => {
                    clearError("status");
                    setFormData({
                      ...formData,
                      status: e.target.value as "active" | "inactive",
                    });
                  }}
                  className={inputClass("status")}
                >
                  <option value="active">Hoạt động</option>
                  <option value="inactive">Ngưng hoạt động</option>
                </select>
                {errors.status && (
                  <p className="mt-1 text-sm text-red-600">{errors.status}</p>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setErrors({});
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingStation ? "Cập nhật" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
