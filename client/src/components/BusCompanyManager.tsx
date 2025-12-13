import { useState } from "react";
import "../styles/BusCompanyManager.css";
import type { FormEvent } from "react";
import { Search, Plus, Edit2, Trash2, Bus, FileText } from "lucide-react";

interface BusCompany {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  licenseNumber: string;
  licenseExpiry: string;
  status: "active" | "inactive";
}

export function BusCompanyManager() {
  const [companies, setCompanies] = useState<BusCompany[]>([
    {
      id: "1",
      name: "Phương Trang",
      email: "info@phuongtrang.vn",
      phone: "1900 6067",
      address: "272 Đề Thám, Q.1, TP.HCM",
      licenseNumber: "GPKD-001234",
      licenseExpiry: "2025-12-31",
      status: "active",
    },
    {
      id: "2",
      name: "Mai Linh",
      email: "contact@mailinh.vn",
      phone: "1900 6181",
      address: "234 Nam Kỳ Khởi Nghĩa, Q.3, TP.HCM",
      licenseNumber: "GPKD-005678",
      licenseExpiry: "2026-06-30",
      status: "active",
    },
    {
      id: "3",
      name: "Thành Bưởi",
      email: "info@thanhbuoi.vn",
      phone: "028 3838 5858",
      address: "186 Lê Hồng Phong, Q.10, TP.HCM",
      licenseNumber: "GPKD-009012",
      licenseExpiry: "2025-09-15",
      status: "active",
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<BusCompany | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    licenseNumber: "",
    licenseExpiry: "",
    status: "active" as "active" | "inactive",
  });

  const filteredCompanies = companies.filter(
    (company) =>
      company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      company.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      company.phone.includes(searchTerm)
  );

  const handleAdd = () => {
    setEditingCompany(null);
    setFormData({
      name: "",
      email: "",
      phone: "",
      address: "",
      licenseNumber: "",
      licenseExpiry: "",
      status: "active",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (company: BusCompany) => {
    setEditingCompany(company);
    setFormData({
      name: company.name,
      email: company.email,
      phone: company.phone,
      address: company.address,
      licenseNumber: company.licenseNumber,
      licenseExpiry: company.licenseExpiry,
      status: company.status,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa nhà xe này?")) {
      setCompanies(companies.filter((c) => c.id !== id));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editingCompany) {
      setCompanies(
        companies.map((c) =>
          c.id === editingCompany.id ? { ...c, ...formData } : c
        )
      );
    } else {
      const newCompany: BusCompany = {
        id: Date.now().toString(),
        ...formData,
      };
      setCompanies([...companies, newCompany]);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="bus-company-manager">
      {/* Header Actions */}
      <div className="bcm-actions">
        <div className="bcm-search">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder="Tìm kiếm nhà xe..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input search"
          />
        </div>
        <button onClick={handleAdd} className="bcm-btn bcm-btn-primary">
          <Plus className="w-5 h-5" />
          Thêm nhà xe
        </button>
      </div>

      {/* Grid View */}
      <div className="bcm-grid">
        {filteredCompanies.map((company) => (
          <div key={company.id} className="bcm-card">
            <div className="bcm-card__header">
              <div className="bcm-card__title">
                <div className="bcm-logo">
                  <Bus className="logo-icon" />
                </div>
                <div>
                  <h3 className="text-strong">{company.name}</h3>
                  <span
                    className={`chip ${
                      company.status === "active"
                        ? "chip--green"
                        : "chip--neutral"
                    }`}
                  >
                    {company.status === "active"
                      ? "Hoạt động"
                      : "Ngưng hoạt động"}
                  </span>
                </div>
              </div>
            </div>

            <div className="bcm-card__body">
              <div className="bcm-row">
                <span className="label">Email:</span>
                <span className="text-strong-sm">{company.email}</span>
              </div>
              <div className="bcm-row">
                <span className="label">Điện thoại:</span>
                <span className="text-strong-sm">{company.phone}</span>
              </div>
              <div className="bcm-row">
                <span className="label">Địa chỉ:</span>
                <span className="text-strong-sm">{company.address}</span>
              </div>
            </div>

            <div className="bcm-license">
              <div className="license__header">
                <FileText className="icon-sm muted" />
                <span className="muted-sm">Giấy phép kinh doanh</span>
              </div>
              <div className="license__body">
                <div className="bcm-row">
                  <span className="label">Số GP:</span>
                  <span className="text-strong-sm">
                    {company.licenseNumber}
                  </span>
                </div>
                <div className="bcm-row">
                  <span className="label">Hết hạn:</span>
                  <span className="text-strong-sm">
                    {new Date(company.licenseExpiry).toLocaleDateString(
                      "vi-VN"
                    )}
                  </span>
                </div>
              </div>
            </div>

            <div className="bcm-actions-row">
              <button
                onClick={() => handleEdit(company)}
                className="bcm-btn bcm-btn-outline-primary bcm-btn-block"
              >
                <Edit2 className="icon-sm" />
                Sửa
              </button>
              <button
                onClick={() => handleDelete(company.id)}
                className="bcm-btn bcm-btn-outline-danger bcm-btn-block"
              >
                <Trash2 className="icon-sm" />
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
            <h3 className="card__title">
              {editingCompany ? "Chỉnh sửa nhà xe" : "Thêm nhà xe mới"}
            </h3>
            <form onSubmit={handleSubmit} className="form">
              <div className="form-row form-row--two">
                <div>
                  <label className="form-label">Tên nhà xe</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Số điện thoại</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="form-label">Số giấy phép</label>
                  <input
                    type="text"
                    value={formData.licenseNumber}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        licenseNumber: e.target.value,
                      })
                    }
                    className="input"
                    required
                  />
                </div>
              </div>
              <div className="form-row">
                <label className="form-label">Địa chỉ</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="input"
                  required
                />
              </div>
              <div className="form-row form-row--two">
                <div>
                  <label className="form-label">Ngày hết hạn giấy phép</label>
                  <input
                    type="date"
                    value={formData.licenseExpiry}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        licenseExpiry: e.target.value,
                      })
                    }
                    className="input"
                    required
                  />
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
                  {editingCompany ? "Cập nhật" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
