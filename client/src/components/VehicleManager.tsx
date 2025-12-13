import { useState } from "react";
import "../styles/VehicleManager.css";
import type { FormEvent } from "react";
import { Search, Plus, Edit2, Trash2, Car } from "lucide-react";

interface Vehicle {
  id: string;
  licensePlate: string;
  companyName: string;
  vehicleType: string;
  seatCount: number;
  amenities: string[];
  status: "active" | "maintenance" | "inactive";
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
  const [vehicles, setVehicles] = useState<Vehicle[]>([
    {
      id: "1",
      licensePlate: "51F-123.45",
      companyName: "Phương Trang",
      vehicleType: "Giường nằm",
      seatCount: 40,
      amenities: ["Wi-Fi", "Điều hòa", "TV", "Nước uống"],
      status: "active",
    },
    {
      id: "2",
      licensePlate: "51G-678.90",
      companyName: "Mai Linh",
      vehicleType: "Ghế ngồi",
      seatCount: 45,
      amenities: ["Wi-Fi", "Điều hòa", "Nước uống"],
      status: "active",
    },
    {
      id: "3",
      licensePlate: "51H-234.56",
      companyName: "Thành Bưởi",
      vehicleType: "Limousine",
      seatCount: 24,
      amenities: [
        "Wi-Fi",
        "Điều hòa",
        "TV",
        "Nước uống",
        "Chăn gối",
        "Sạc điện thoại",
      ],
      status: "maintenance",
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);

  const [formData, setFormData] = useState({
    licensePlate: "",
    companyName: "",
    vehicleType: "",
    seatCount: 40,
    amenities: [] as string[],
    status: "active" as "active" | "maintenance" | "inactive",
  });

  const filteredVehicles = vehicles.filter(
    (vehicle) =>
      vehicle.licensePlate.toLowerCase().includes(searchTerm.toLowerCase()) ||
      vehicle.companyName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAdd = () => {
    setEditingVehicle(null);
    setFormData({
      licensePlate: "",
      companyName: "",
      vehicleType: "",
      seatCount: 40,
      amenities: [],
      status: "active",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setFormData({
      licensePlate: vehicle.licensePlate,
      companyName: vehicle.companyName,
      vehicleType: vehicle.vehicleType,
      seatCount: vehicle.seatCount,
      amenities: vehicle.amenities,
      status: vehicle.status,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa xe này?")) {
      setVehicles(vehicles.filter((v) => v.id !== id));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editingVehicle) {
      setVehicles(
        vehicles.map((v) =>
          v.id === editingVehicle.id ? { ...v, ...formData } : v
        )
      );
    } else {
      const newVehicle: Vehicle = {
        id: Date.now().toString(),
        ...formData,
      };
      setVehicles([...vehicles, newVehicle]);
    }
    setIsModalOpen(false);
  };

  const toggleAmenity = (amenity: string) => {
    if (formData.amenities.includes(amenity)) {
      setFormData({
        ...formData,
        amenities: formData.amenities.filter((a) => a !== amenity),
      });
    } else {
      setFormData({
        ...formData,
        amenities: [...formData.amenities, amenity],
      });
    }
  };

  return (
    <div className="vehicle-manager">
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
              {filteredVehicles.map((vehicle) => (
                <tr key={vehicle.id} className="vm-tr">
                  <td className="vm-td vm-td--plate">
                    <div className="vm-cell">
                      <div className="vm-cell-icon">
                        <Car className="w-5 h-5" />
                      </div>
                      <span className="vm-cell-title">
                        {vehicle.licensePlate}
                      </span>
                    </div>
                  </td>
                  <td className="vm-td vm-td--company">
                    {vehicle.companyName}
                  </td>
                  <td className="vm-td vm-td--type">{vehicle.vehicleType}</td>
                  <td className="vm-td vm-td--seats">
                    {vehicle.seatCount} ghế
                  </td>
                  <td className="vm-td vm-td--amenities">
                    <div className="vm-amenities">
                      {vehicle.amenities.slice(0, 3).map((amenity, index) => (
                        <span key={index} className="chip chip--blue">
                          {amenity}
                        </span>
                      ))}
                      {vehicle.amenities.length > 3 && (
                        <span className="chip chip--gray">
                          +{vehicle.amenities.length - 3}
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
                    value={formData.licensePlate}
                    onChange={(e) =>
                      setFormData({ ...formData, licensePlate: e.target.value })
                    }
                    className="input"
                    placeholder="51F-123.45"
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
                <div>
                  <label className="form-label">Loại xe</label>
                  <select
                    value={formData.vehicleType}
                    onChange={(e) =>
                      setFormData({ ...formData, vehicleType: e.target.value })
                    }
                    className="select"
                    required
                  >
                    <option value="">Chọn loại xe</option>
                    <option value="Giường nằm">Giường nằm</option>
                    <option value="Ghế ngồi">Ghế ngồi</option>
                    <option value="Limousine">Limousine</option>
                    <option value="Cabin">Cabin</option>
                  </select>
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
                        checked={formData.amenities.includes(amenity)}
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
                    setFormData({ ...formData, status: e.target.value as any })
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
