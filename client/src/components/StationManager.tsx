import { useState } from "react";
import "../styles/StationManager.css";
import type { FormEvent } from "react";
import { Search, Plus, Edit2, Trash2, MapPin } from "lucide-react";

interface Station {
  id: string;
  name: string;
  address: string;
  city: string;
  phone: string;
  status: "active" | "inactive";
}

export function StationManager() {
  const [stations, setStations] = useState<Station[]>([
    {
      id: "1",
      name: "Bến xe Miền Đông",
      address: "292 Đinh Bộ Lĩnh, P.26",
      city: "TP. Hồ Chí Minh",
      phone: "028 3829 4056",
      status: "active",
    },
    {
      id: "2",
      name: "Bến xe Miền Tây",
      address: "395 Kinh Dương Vương, An Lạc",
      city: "TP. Hồ Chí Minh",
      phone: "028 3877 5953",
      status: "active",
    },
    {
      id: "3",
      name: "Bến xe An Sương",
      address: "QL22, Hương lộ 2, Bình Trị Đông",
      city: "TP. Hồ Chí Minh",
      phone: "028 3875 4552",
      status: "active",
    },
    {
      id: "4",
      name: "Bến xe Nước Ngầm",
      address: "Giải Phóng, Kim Đồng",
      city: "Hà Nội",
      phone: "024 3864 1467",
      status: "active",
    },
    {
      id: "5",
      name: "Bến xe Giáp Bát",
      address: "Ngã tư Sở, Giáp Bát",
      city: "Hà Nội",
      phone: "024 3864 5020",
      status: "inactive",
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStation, setEditingStation] = useState<Station | null>(null);
  const itemsPerPage = 5;

  const [formData, setFormData] = useState({
    name: "",
    address: "",
    city: "",
    phone: "",
    status: "active" as "active" | "inactive",
  });

  const filteredStations = stations.filter(
    (station) =>
      station.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      station.city.toLowerCase().includes(searchTerm.toLowerCase()) ||
      station.address.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
    });
    setIsModalOpen(true);
  };

  const handleEdit = (station: Station) => {
    setEditingStation(station);
    setFormData({
      name: station.name,
      address: station.address,
      city: station.city,
      phone: station.phone,
      status: station.status,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa bến xe này?")) {
      setStations(stations.filter((s) => s.id !== id));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editingStation) {
      setStations(
        stations.map((s) =>
          s.id === editingStation.id ? { ...s, ...formData } : s
        )
      );
    } else {
      const newStation: Station = {
        id: Date.now().toString(),
        ...formData,
      };
      setStations([...stations, newStation]);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="station-manager">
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
                <th className="sm-th">Địa chỉ</th>
                <th className="sm-th">Thành phố</th>
                <th className="sm-th">Số điện thoại</th>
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
                  <td className="sm-td sm-td--address">{station.address}</td>
                  <td className="sm-td sm-td--city">{station.city}</td>
                  <td className="sm-td sm-td--phone">{station.phone}</td>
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
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 my-8">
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
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Địa chỉ
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Thành phố
                </label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) =>
                    setFormData({ ...formData, city: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Trạng thái
                </label>
                <select
                  value={formData.status}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      status: e.target.value as "active" | "inactive",
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
