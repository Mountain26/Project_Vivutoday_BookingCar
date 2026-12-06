import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import { API_BASE_URL } from "../api/config";
import { useEffect, useState } from "react";
import axios from "axios";
import "../styles/BusCompanyManager.css";
import type { FormEvent } from "react";
import { Search, Plus, Edit2, Trash2, Bus, FileText } from "lucide-react";
import Swal from "sweetalert2";

interface BusCompany {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  description?: string;
  image?: string;
  licenseNumber: string;
  licenseExpiry: string;
  status: "active" | "inactive";
}

export function BusCompanyManager() {
  const [companies, setCompanies] = useState<BusCompany[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<BusCompany | null>(null);
  const [wasSubmitted, setWasSubmitted] = useState(false);
  const [errors, setErrors] = useState<Record<string, boolean>>({});

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    description: "",
    image: "",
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
  const pagination = usePagination(filteredCompanies, 6, searchTerm);

  const handleAdd = () => {
    setEditingCompany(null);
    setFormData({
      name: "",
      email: "",
      phone: "",
      address: "",
      description: "",
      image: "",
      licenseNumber: "",
      licenseExpiry: "",
      status: "active",
    });
    setWasSubmitted(false);
    setErrors({});
    setIsModalOpen(true);
  };

  const handleEdit = (company: BusCompany) => {
    setEditingCompany(company);
    setFormData({
      name: company.name,
      email: company.email,
      phone: company.phone,
      address: company.address,
      description: company.description || "",
      image: company.image || "",
      licenseNumber: company.licenseNumber,
      licenseExpiry: company.licenseExpiry,
      status: company.status,
    });
    setWasSubmitted(false);
    setErrors({});
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa nhà xe này?")) {
      axios
        .delete(`${API_BASE_URL}/companies/${id}`)
        .then(() => setCompanies((prev) => prev.filter((c) => c.id !== id)))
        .catch(() => { });
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setWasSubmitted(true);
    const newErrors: Record<string, boolean> = {
      name: !formData.name.trim(),
      email: !formData.email.trim(),
      phone: !formData.phone.trim(),
      address: !formData.address.trim(),
      description: !formData.description.trim(),
      image: !formData.image.trim(),
      licenseNumber: !formData.licenseNumber.trim(),
      licenseExpiry: !formData.licenseExpiry.trim(),
      status: !String(formData.status).trim(),
    };
    setErrors(newErrors);
    if (Object.values(newErrors).some(Boolean)) {
      return;
    }
    if (editingCompany) {

      const id = editingCompany.id;
      const base = API_BASE_URL;
      // Verify resource exists to avoid 404
      axios
        .get(`${base}/companies/${id}`)
        .then(() =>
          axios.patch(`${base}/companies/${id}`, {
            ...formData,
          })
        )
        .then(() => {
          setCompanies((prev) =>
            prev.map((c) => (c.id === id ? { ...c, ...formData } : c))
          );
          Swal.fire({
            title: "Good job!",
            text: "You are already done!",
            icon: "success",
          });
          setIsModalOpen(false);
        })
        .catch(() => {
          // If PATCH/GET fails (likely 404), try PUT with full object
          axios
            .put(`${base}/companies/${id}`, {
              id,
              ...formData,
            })
            .then((res) => {
              setCompanies((prev) =>
                prev.map((c) => (c.id === id ? res.data : c))
              );
              Swal.fire({
                title: "Good job!",
                text: "You are already done!",
                icon: "success",
              });
              setIsModalOpen(false);
            })
            .catch((error) => {
              console.error("Cập nhật nhà xe thất bại", error);
              alert(
                "Cập nhật thất bại: Không tìm thấy nhà xe trên server (404). Hãy kiểm tra ID và dữ liệu trên server."
              );
            });
        });
    } else {
      const newCompany: Omit<BusCompany, "id"> = { ...formData };
      axios
        .post(`${API_BASE_URL}/companies`, newCompany)
        .then((res) => {
          setCompanies((prev) => [...prev, res.data]);
          Swal.fire({
            title: "Good job!",
            text: "You are already done!",
            icon: "success",
          });
          setIsModalOpen(false);
        })
        .catch(() => { });
    }
  };

  useEffect(() => {
    axios
      .get(`${API_BASE_URL}/companies`)
      .then((res) =>
        setCompanies(
          (res.data || []).map((c: Partial<BusCompany>) => ({
            id: String(c.id),
            name: c.name || "",
            email: c.email || "",
            phone: c.phone || "",
            address: c.address || "",
            description: c.description || "",
            image: c.image || "",
            licenseNumber: c.licenseNumber || "",
            licenseExpiry: c.licenseExpiry || "",
            status: (c.status === "inactive" ? "inactive" : "active") as
              | "active"
              | "inactive",
          }))
        )
      )
      .catch(() => setCompanies([]));
  }, []);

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
      <div className="bcm-grid paginated-card-grid">
        {pagination.items.map((company) => (
          <div key={company.id} className="bcm-card">
            <div className="bcm-card__header">
              <div className="bcm-card__title">
                <div className="bcm-logo">
                  <Bus className="logo-icon" />
                </div>
                <div>
                  <h3 className="text-strong">{company.name}</h3>
                  <span
                    className={`chip ${company.status === "active"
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
                <span className="text-strong-sm">{company.email || "-"}</span>
              </div>
              <div className="bcm-row">
                <span className="label">Điện thoại:</span>
                <span className="text-strong-sm">{company.phone || "-"}</span>
              </div>
              <div className="bcm-row">
                {formData.image?.trim() && (
                  <div style={{ marginTop: 8 }}>
                    <div style={{ fontSize: 12, color: "#6B7280", marginBottom: 6 }}>
                      Dán link ảnh trực tiếp (jpg/png/webp). Link tìm kiếm Google sẽ không hiển thị.
                    </div>
                    <img
                      src={formData.image}
                      alt="Xem trước ảnh"
                      style={{ width: 160, height: 90, objectFit: "cover", borderRadius: 8, border: "1px solid #E5E7EB" }}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                    />
                  </div>
                )}
                <span className="label">Địa chỉ:</span>
                <span className="text-strong-sm">{company.address || "-"}</span>
              </div>
              <div className="bcm-row">
                <span className="label">Mô tả:</span>
                <span className="text-strong-sm">{company.description || "-"}</span>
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
                    {company.licenseNumber || "-"}
                  </span>
                </div>
                <div className="bcm-row">
                  <span className="label">Hết hạn:</span>
                  <span className="text-strong-sm">
                    {company.licenseExpiry
                      ? new Date(company.licenseExpiry).toLocaleDateString(
                        "vi-VN"
                      )
                      : "-"}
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
      <Pagination {...pagination} label="nhà xe" />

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
                    className={`input ${wasSubmitted && errors.name ? "error" : ""}`}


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
                    className={`input ${wasSubmitted && errors.email ? "error" : ""}`}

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
                    className={`input ${wasSubmitted && errors.phone ? "error" : ""}`}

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
                    className={`input ${wasSubmitted && errors.licenseNumber ? "error" : ""}`}

                  />
                </div>
              </div>
              <div className="form-row">
                <label className="form-label">Ảnh (URL)</label>
                <input
                  type="url"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  className={`input ${wasSubmitted && errors.image ? "error" : ""}`}
                  placeholder="Ví dụ: https://example.com/logo.png"

                />
              </div>
              <div className="form-row">
                <label className="form-label">Địa chỉ</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className={`input ${wasSubmitted && errors.address ? "error" : ""}`}

                />
              </div>
              <div className="form-row">
                <label className="form-label">Mô tả (địa chỉ cụ thể)</label>
                <input
                  type="text"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className={`input ${wasSubmitted && errors.description ? "error" : ""}`}
                  placeholder="Ví dụ: 123 Phố Huế, Hai Bà Trưng, Hà Nội"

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
                    className={`input ${wasSubmitted && errors.licenseExpiry ? "error" : ""}`}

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
                    className={`select ${wasSubmitted && errors.status ? "error" : ""}`}
                  >
                    <option value="active">Hoạt động</option>
                    <option value="inactive">Ngưng hoạt động</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => { setIsModalOpen(false); setWasSubmitted(false); }}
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
