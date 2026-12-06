import LoadingState from "./LoadingState";
import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import { API_BASE_URL } from "../api/config";
import { useEffect, useMemo, useState } from "react";
import "../styles/VehicleManager.css";
import type { FormEvent } from "react";
import { Search, Plus, Edit2, Trash2, Car } from "lucide-react";
import axios from "axios";

interface Vehicle {
  id: number | string;
  companyId: number | string;
  name: string;
  seatCount: number;
  vip?: boolean;
  plate: string;
  amenities: string[];
  status: "active" | "maintenance" | "inactive";
}

interface Company {
  id: number | string;
  name: string;
  status?: string;
}

const amenitiesList = [
  "Wi-Fi",
  "Điều hòa",
  "TV",
  "Nước uống",
  "Chăn gối",
  "Sạc điện thoại",
  "Toilet",
];

export function VehicleManager() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [vehRes, compRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/vehicles`),
          axios.get(`${API_BASE_URL}/companies`),
        ]);
        setVehicles(vehRes.data || []);
        setCompanies(compRes.data || []);
        setError(null);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Không thể tải dữ liệu xe");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  const [formData, setFormData] = useState({
    plate: "",
    companyId: "",
    name: "",
    seatCount: 40,
    amenities: [] as string[],
    status: "active" as "active" | "maintenance" | "inactive",
  });

  const companyNameById = useMemo(() => {
    const map = new Map<string, string>();
    companies.forEach((c) => {
      map.set(String(c.id), c.name);
    });
    return map;
  }, [companies]);

  const filteredVehicles = vehicles.filter((vehicle) => {
    const plateMatch = vehicle.plate
      ?.toLowerCase()
      .includes(searchTerm.toLowerCase());
    const companyName = companyNameById.get(String(vehicle.companyId)) || "";
    const companyMatch = companyName
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    return plateMatch || companyMatch;
  });
  const pagination = usePagination(filteredVehicles, 10, searchTerm);

  const handleAdd = () => {
    setEditingVehicle(null);
    setFormData({
      plate: "",
      companyId: "",
      name: "",
      seatCount: 40,
      amenities: [],
      status: "active",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setFormData({
      plate: vehicle.plate,
      companyId: String(vehicle.companyId),
      name: vehicle.name,
      seatCount: vehicle.seatCount,
      amenities: Array.isArray(vehicle.amenities) ? vehicle.amenities : [],
      status: vehicle.status,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string | number) => {
    if (confirm("Bạn có chắc chắn muốn xóa xe này?")) {
      axios
        .delete(`${API_BASE_URL}/vehicles/${id}`)
        .then(() => {
          setVehicles(vehicles.filter((v) => v.id !== id));
        })
        .catch((e) => setError(e?.message || "Xóa xe thất bại"));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editingVehicle) {
      axios
        .patch(`${API_BASE_URL}/vehicles/${editingVehicle.id}`, formData)
        .then((res) => {
          const updated = res.data;
          setVehicles(
            vehicles.map((v) =>
              v.id === editingVehicle.id ? { ...v, ...updated } : v
            )
          );
        })
        .catch((e) => setError(e?.message || "Cập nhật xe thất bại"));
    } else {
      axios
        .post(`${API_BASE_URL}/vehicles`, formData)
        .then((res) => {
          const created: Vehicle = res.data;
          setVehicles([...vehicles, created]);
        })
        .catch((e) => setError(e?.message || "Thêm xe thất bại"));
    }
    setIsModalOpen(false);
  };

  const toggleAmenity = (amenity: string) => {
    const normalize = (s: string) => {
      const t = s
        .toLowerCase()
        .replace(/hoà/g, "hoa")
        .replace(/hòa/g, "hoa")
        .replace(/điều\s*hoa/g, "điều hòa")
        .replace(/nước\s*suối/g, "nước uống")
        .replace(/sạc\s*điện\s*thoại/g, "sạc usb")
        .replace(/chăn\s*gối|chăn\s*mền/g, "chăn gối")
        .trim();
      return t;
    };
    const hasAmenity = (arr: string[], target: string) => {
      const nTarget = normalize(target);
      return arr.some((x) => normalize(x) === nTarget);
    };
    const removeAmenity = (arr: string[], target: string) => {
      const nTarget = normalize(target);
      return arr.filter((x) => normalize(x) !== nTarget);
    };
    const addAmenity = (arr: string[], target: string) => {
      return [...arr, target];
    };

    if (hasAmenity(formData.amenities, amenity)) {
      setFormData({
        ...formData,
        amenities: removeAmenity(formData.amenities, amenity),
      });
    } else {
      setFormData({
        ...formData,
        amenities: addAmenity(formData.amenities, amenity),
      });
    }
  };

  return (
    <div className="vehicle-manager">
      {loading && (
        <LoadingState variant="rows" label="Đang tải dữ liệu xe…" />
      )}
      {error && <div className="vm-banner vm-banner--error">{error}</div>}
      {/* Header Actions */}
      <div className="vehicle-manager__actions">
        <div className="vm-search">
          <Search className="vm-search__icon" />
          <input
            type="text"
            placeholder="Tìm kiếm xe theo biển số hoặc nhà xe..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="vm-search__input"
          />
        </div>
        <button onClick={handleAdd} className="vm-btn vm-btn-primary">
          <Plus className="w-5 h-5" />
          Thêm xe
        </button>
      </div>

      {/* Table */}
      <div className="vm-table">
        <div className="vm-table__wrap">
          <table className="vm-table__table">
            <thead className="vm-table__head">
              <tr>
                <th className="vm-th">Biển số xe</th>
                <th className="vm-th">Nhà xe</th>
                <th className="vm-th">Loại xe</th>
                <th className="vm-th">Số ghế</th>
                <th className="vm-th">Tiện ích</th>
                <th className="vm-th">Trạng thái</th>
                <th className="vm-th">Thao tác</th>
              </tr>
            </thead>
            <tbody className="vm-tbody">
              {pagination.items.map((vehicle) => (
                <tr key={vehicle.id} className="vm-tr">
                  <td className="vm-td vm-td--plate">
                    <div className="vm-cell">
                      <div className="vm-cell-icon">
                        <Car className="w-5 h-5" />
                      </div>
                      <span className="vm-cell-title">{vehicle.plate}</span>
                    </div>
                  </td>
                  <td className="vm-td vm-td--company">
                    {companyNameById.get(String(vehicle.companyId)) || "—"}
                  </td>
                  <td className="vm-td vm-td--type">{vehicle.name}</td>
                  <td className="vm-td vm-td--seats">
                    {vehicle.seatCount} ghế
                  </td>
                  <td className="vm-td vm-td--amenities">
                    <div className="vm-amenities">
                      {(Array.isArray(vehicle.amenities)
                        ? vehicle.amenities
                        : []
                      )
                        .slice(0, 3)
                        .map((amenity, index) => (
                          <span key={index} className="chip chip--blue">
                            {amenity}
                          </span>
                        ))}
                      {(Array.isArray(vehicle.amenities)
                        ? vehicle.amenities
                        : []
                      ).length > 3 && (
                        <span className="chip chip--gray">
                          +
                          {(Array.isArray(vehicle.amenities)
                            ? vehicle.amenities
                            : []
                          ).length - 3}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="vm-td vm-td--status">
                      <span
                        className={`chip ${
                          vehicle.status === "active"
                            ? "chip--green"
                            : vehicle.status === "maintenance"
                            ? "chip--yellow"
                            : "chip--gray"
                        }`}
                        style={
                          vehicle.status === "inactive"
                            ? { textAlign: "center", display: "inline-block", width: "100%" }
                            : undefined
                        }
                      >
                        {vehicle.status === "active" && "Hoạt động"}
                        {vehicle.status === "maintenance" && "Bảo trì"}
                        {vehicle.status === "inactive" && "Ngưng hoạt động"}
                      </span>
                  </td>
                  <td className="vm-td vm-td--actions">
                    <div className="vm-actions">
                      <button
                        onClick={() => handleEdit(vehicle)}
                        className="btn btn-outline-primary"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(vehicle.id)}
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
      <Pagination {...pagination} label="xe" />

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 my-8">
            <h3 className="text-gray-900 mb-4">
              {editingVehicle ? "Chỉnh sửa xe" : "Thêm xe mới"}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="form-grid">
                <div>
                  <label className="form-label">Biển số xe</label>
                  <input
                    type="text"
                    value={formData.plate}
                    onChange={(e) =>
                      setFormData({ ...formData, plate: e.target.value })
                    }
                    className="input"
                    placeholder="51F-123.45"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Nhà xe</label>
                  <select
                    value={formData.companyId}
                    onChange={(e) =>
                      setFormData({ ...formData, companyId: e.target.value })
                    }
                    className="select"
                    required
                  >
                    <option value="">Chọn nhà xe</option>
                    {companies
                      .filter((c) => c.status !== "inactive")
                      .map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Loại xe</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="input"
                    placeholder="Ví dụ: Limousine 9 chỗ"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Số ghế</label>
                  <input
                    type="number"
                    value={formData.seatCount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        seatCount: parseInt(e.target.value),
                      })
                    }
                    className="input"
                    min="1"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Tiện ích</label>
                <div className="amenities-grid">
                  {amenitiesList.map((amenity) => (
                    <label key={amenity} className="amenity-item">
                      <input
                        type="checkbox"
                        checked={(() => {
                          const normalize = (s: string) => {
                            const t = s
                              .toLowerCase()
                              .replace(/hoà/g, "hoa")
                              .replace(/hòa/g, "hoa")
                              .replace(/điều\s*hoa/g, "điều hòa")
                              .replace(/nước\s*suối/g, "nước uống")
                              .replace(/sạc\s*điện\s*thoại/g, "sạc usb")
                              .replace(/chăn\s*gối|chăn\s*mền/g, "chăn gối")
                              .trim();
                            return t;
                          };
                          const set = new Set(
                            formData.amenities.map((a) => normalize(a))
                          );
                          return set.has(normalize(amenity));
                        })()}
                        onChange={() => toggleAmenity(amenity)}
                        className="checkbox"
                      />
                      <span className="amenity-label">{amenity}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">Trạng thái</label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({ ...formData, status: e.target.value as Vehicle["status"] })
                  }
                  className="select"
                >
                  <option value="active">Hoạt động</option>
                  <option value="maintenance">Bảo trì</option>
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
                  {editingVehicle ? "Cập nhật" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
