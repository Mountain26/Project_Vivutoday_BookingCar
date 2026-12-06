import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import { apiFetch } from "../api/http";

import { useState, useEffect, useRef } from "react";
import "../styles/PaymentProviderManager.css";
import Swal from "sweetalert2";
import type { FormEvent } from "react";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";
import {
  getPaymentProviders,
  addPaymentProvider,
  updatePaymentProvider,
  deletePaymentProvider,
} from "../api/paymentProviderApi";
import type { PaymentProvider } from "../api/paymentProviderApi";


export function PaymentProviderManager() {
  // Cloudinary config
  const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "";
  const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || ""; // Đã đổi sang preset đúng với Cloudinary
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  // Cloudinary upload handler
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_UPLOAD_PRESET) { void Swal.fire("Chưa cấu hình tải ảnh", "Bạn có thể nhập URL ảnh trực tiếp.", "info"); return; }
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) { void Swal.fire("Ảnh không hợp lệ", "Chọn ảnh nhỏ hơn 5 MB.", "warning"); return; }
    const formDataUpload = new FormData();
    formDataUpload.append("file", file);
    formDataUpload.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    try {
      const res = await apiFetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`, {
        method: "POST",
        body: formDataUpload,
      });
      const data = await res.json();
      if (data.secure_url) {
        setFormData((prev) => ({ ...prev, logo: data.secure_url }));
      } else {
        alert("Upload thất bại. Vui lòng thử lại hoặc kiểm tra preset.");
      }
    } catch {
      alert("Lỗi upload ảnh lên Cloudinary");
    }
  };
  const [providers, setProviders] = useState<PaymentProvider[]>([]);

  const fetchProviders = async () => {
    try {
      const data = await getPaymentProviders();
      setProviders(data);
    } catch (error) {
      console.error("Lỗi khi lấy danh sách nhà cung cấp thanh toán:", error);
    }
  };

  useEffect(() => {
    (async () => {
      await fetchProviders();
    })();
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProvider, setEditingProvider] =
    useState<PaymentProvider | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    logo: "",
    qrCodeUrl: "",
    bankName: "",
    accountNumber: "",
    accountName: "",
    paymentInstructions: "",
    description: "",
    isActive: true,
    fees: 0,
  });

  const filteredProviders = providers.filter(
    (provider) =>
      provider.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      provider.code.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const pagination = usePagination(filteredProviders, 6, searchTerm);

  const handleAdd = () => {
    setEditingProvider(null);
    setFormData({
      name: "",
      code: "",
      logo: "",
      qrCodeUrl: "",
    bankName: "",
    accountNumber: "",
    accountName: "",
    paymentInstructions: "",
      description: "",
      isActive: true,
      fees: 0,
    });
    setIsModalOpen(true);
  };
  const handleEdit = (provider: PaymentProvider) => {
    setEditingProvider(provider);
    setFormData({
      name: provider.name,
      code: provider.code,
      logo: provider.logo || "",
      qrCodeUrl: provider.qrCodeUrl || "",
      bankName: provider.bankName || "",
      accountNumber: provider.accountNumber || "",
      accountName: provider.accountName || "",
      paymentInstructions: provider.paymentInstructions || "",
      description: provider.description,
      isActive: provider.isActive,
      fees: provider.fees,
    });
    setIsModalOpen(true);
  };
  const handleDelete = async (id: string) => {
    Swal.fire({
      title: "Bạn có chắc chắn muốn xóa?",
      text: "Hành động này không thể hoàn tác!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Xóa",
      cancelButtonText: "Hủy"
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await deletePaymentProvider(id);
          fetchProviders();
          Swal.fire("Đã xóa!", "Nhà cung cấp đã được xóa.", "success");
        } catch (error) {
          console.error("Lỗi khi xóa nhà cung cấp thanh toán:", error);
          Swal.fire("Lỗi!", "Không thể xóa nhà cung cấp.", "error");
        }
      }
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (editingProvider) {
        await updatePaymentProvider(editingProvider.id, formData);
      } else {
        await addPaymentProvider(formData);
      }
      setIsModalOpen(false);
      fetchProviders();
    } catch (error) {
      console.error("Lỗi khi lưu nhà cung cấp thanh toán:", error);
      void Swal.fire("Không lưu được phương thức", "Kiểm tra thông tin và thử lại.", "error");
    }
  };

  const toggleActive = async (id: string, current: boolean) => {
    try {
      await updatePaymentProvider(id, { isActive: !current });
      fetchProviders();
    } catch (error) {
      console.error("Lỗi khi cập nhật trạng thái:", error);
    }
  };
  return (
    <div className="payment-provider-manager">
      {/* Header Actions */}
      <div className="ppm-actions">
        <div className="ppm-search">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder="Tìm kiếm nhà cung cấp..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input search"
          />
        </div>
        <button onClick={handleAdd} className="ppm-btn ppm-btn-primary">
          <Plus className="w-5 h-5" />
          Thêm cổng thanh toán
        </button>
      </div>

      {/* Grid View */}
      <div className="ppm-grid paginated-card-grid">
        {pagination.items.map((provider) => (
          <div key={provider.id} className="ppm-card">
            <div className="ppm-card__header">
              <div className="ppm-card__title">
                <div className="ppm-logo">
                  {provider.logo ? (
                    <img src={provider.logo} alt="logo" style={{ maxHeight: 32, maxWidth: 32, objectFit: "contain" }} />
                  ) : null}
                </div>
                <div className="ppm-titlewrap">
                  <h3 className="ppm-name">{provider.name}</h3>
                  <span
                    className={`chip ${
                      provider.isActive ? "chip--success" : "chip--neutral"
                    }`}
                  >
                    {provider.isActive ? "Đang hoạt động" : "Tạm ngưng"}
                  </span>
                </div>
              </div>
            </div>

            <div className="ppm-card__body">
              <div>
                <p className="label-xs">Mã code</p>
                <p className="mono text-strong">{provider.code}</p>
              </div>
              <div>
                <p className="label-xs">Phí giao dịch</p>
                <p className="text-strong">{provider.fees}%</p>
              </div>
              <div>
                <p className="label-xs">Mô tả</p>
                <p className="muted clamp-2">{provider.description}</p>
              </div>
            </div>

            <div className="ppm-card__actions">
              <button
                onClick={() => toggleActive(provider.id, provider.isActive)}
                className={`ppm-btn ppm-btn-block ${
                  provider.isActive
                    ? "ppm-btn-outline-warning"
                    : "ppm-btn-outline-success"
                }`}
              >
                {provider.isActive ? (
                  <>
                    <ToggleRight className="icon-sm" />
                    Tắt
                  </>
                ) : (
                  <>
                    <ToggleLeft className="icon-sm" />
                    Bật
                  </>
                )}
              </button>
              <button
                onClick={() => handleEdit(provider)}
                className="ppm-btn ppm-btn-outline-primary"
              >
                <Edit2 className="icon-sm" />
              </button>
              <button
                onClick={() => handleDelete(provider.id)}
                className="ppm-btn ppm-btn-outline-danger"
              >
                <Trash2 className="icon-sm" />
              </button>
            </div>
          </div>
        ))}
      </div>
      <Pagination {...pagination} label="nhà cung cấp" />

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 my-8">
            <h3 className="card__title">
              {editingProvider
                ? "Chỉnh sửa cổng thanh toán"
                : "Thêm cổng thanh toán mới"}
            </h3>
            <form onSubmit={handleSubmit} className="form">
              <p>Thông tin nhận tiền dùng cho quy trình đối chiếu thủ công. Chỉ kích hoạt sau khi đã kiểm tra thông tin.</p>
              <label className="form-label">URL ảnh QR<input type="url" className="input" value={formData.qrCodeUrl} onChange={e => setFormData({...formData, qrCodeUrl: e.target.value})} /></label>
              <label className="form-label">Tên ngân hàng<input className="input" value={formData.bankName} onChange={e => setFormData({...formData, bankName: e.target.value})} /></label>
              <label className="form-label">Số tài khoản<input className="input" value={formData.accountNumber} onChange={e => setFormData({...formData, accountNumber: e.target.value})} /></label>
              <label className="form-label">Tên người nhận<input className="input" value={formData.accountName} onChange={e => setFormData({...formData, accountName: e.target.value})} /></label>
              <label className="form-label">Hướng dẫn thanh toán<textarea className="input" rows={3} value={formData.paymentInstructions} onChange={e => setFormData({...formData, paymentInstructions: e.target.value})} /></label>
              <div className="form-row form-row--two">
                <div>
                  <label className="form-label">Tên nhà cung cấp</label>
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
                  <label className="form-label">Mã code</label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        code: e.target.value.toUpperCase(),
                      })
                    }
                    className="input"
                    placeholder="MOMO, VNPAY, etc."
                    required
                  />
                </div>
              </div>

              <div className="form-row form-row--two">
                <div>
                  <label className="form-label">Logo (Cloudinary)</label>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <input
                      type="text"
                      value={formData.logo}
                      onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                      className="input"
                      placeholder="URL ảnh hoặc upload"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="ppm-btn ppm-btn-outline-primary"
                    >
                      Chọn ảnh
                    </button>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    ref={fileInputRef}
                    onChange={handleLogoUpload}
                  />
                  {formData.logo && (
                    <img src={formData.logo} alt="logo preview" style={{ marginTop: 8, maxHeight: 40 }} />
                  )}
                </div>
                <div>
                  <label className="form-label">Phí giao dịch (%)</label>
                  <input
                    type="number"
                    value={formData.fees}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        fees: parseFloat(e.target.value),
                      })
                    }
                    className="input"
                    min="0"
                    step="0.1"
                    required
                  />
                </div>
              </div>



              <div className="form-row">
                <label className="form-label">Mô tả</label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="input"
                  rows={3}
                  required
                />
              </div>

              <div className="form-check">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) =>
                    setFormData({ ...formData, isActive: e.target.checked })
                  }
                  className="checkbox"
                />
                <label htmlFor="isActive" className="form-label-inline">
                  Kích hoạt ngay sau khi thêm
                </label>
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
                  {editingProvider ? "Cập nhật" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
