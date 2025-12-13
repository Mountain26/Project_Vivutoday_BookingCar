import { useState } from "react";
import "../styles/PaymentProviderManager.css";
import type { FormEvent } from "react";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  ToggleLeft,
  ToggleRight,
} from "lucide-react";

interface PaymentProvider {
  id: string;
  name: string;
  code: string;
  logo: string;
  apiKey: string;
  secretKey: string;
  description: string;
  isActive: boolean;
  fees: number;
}

export function PaymentProviderManager() {
  const [providers, setProviders] = useState<PaymentProvider[]>([
    {
      id: "1",
      name: "MoMo",
      code: "MOMO",
      logo: "💳",
      apiKey: "momo_api_key_********",
      secretKey: "momo_secret_key_********",
      description: "Ví điện tử MoMo - Thanh toán nhanh chóng, tiện lợi",
      isActive: true,
      fees: 1.5,
    },
    {
      id: "2",
      name: "ZaloPay",
      code: "ZALOPAY",
      logo: "💰",
      apiKey: "zalopay_api_key_********",
      secretKey: "zalopay_secret_key_********",
      description: "Ví điện tử ZaloPay - Ưu đãi hấp dẫn",
      isActive: true,
      fees: 1.5,
    },
    {
      id: "3",
      name: "VNPay",
      code: "VNPAY",
      logo: "🏦",
      apiKey: "vnpay_api_key_********",
      secretKey: "vnpay_secret_key_********",
      description: "Cổng thanh toán VNPay - Liên kết ngân hàng",
      isActive: true,
      fees: 2.0,
    },
    {
      id: "4",
      name: "Thẻ ATM/Visa/Master",
      code: "CARD",
      logo: "💳",
      apiKey: "card_api_key_********",
      secretKey: "card_secret_key_********",
      description: "Thanh toán bằng thẻ ngân hàng",
      isActive: true,
      fees: 2.5,
    },
    {
      id: "5",
      name: "PayPal",
      code: "PAYPAL",
      logo: "🌐",
      apiKey: "paypal_api_key_********",
      secretKey: "paypal_secret_key_********",
      description: "Thanh toán quốc tế PayPal",
      isActive: false,
      fees: 3.5,
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProvider, setEditingProvider] =
    useState<PaymentProvider | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    code: "",
    logo: "💳",
    apiKey: "",
    secretKey: "",
    description: "",
    isActive: true,
    fees: 0,
  });

  const filteredProviders = providers.filter(
    (provider) =>
      provider.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      provider.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAdd = () => {
    setEditingProvider(null);
    setFormData({
      name: "",
      code: "",
      logo: "💳",
      apiKey: "",
      secretKey: "",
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
      logo: provider.logo,
      apiKey: provider.apiKey,
      secretKey: provider.secretKey,
      description: provider.description,
      isActive: provider.isActive,
      fees: provider.fees,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa nhà cung cấp thanh toán này?")) {
      setProviders(providers.filter((p) => p.id !== id));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editingProvider) {
      setProviders(
        providers.map((p) =>
          p.id === editingProvider.id ? { ...p, ...formData } : p
        )
      );
    } else {
      const newProvider: PaymentProvider = {
        id: Date.now().toString(),
        ...formData,
      };
      setProviders([...providers, newProvider]);
    }
    setIsModalOpen(false);
  };

  const toggleActive = (id: string) => {
    setProviders(
      providers.map((p) => (p.id === id ? { ...p, isActive: !p.isActive } : p))
    );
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
      <div className="ppm-grid">
        {filteredProviders.map((provider) => (
          <div key={provider.id} className="ppm-card">
            <div className="ppm-card__header">
              <div className="ppm-card__title">
                <div className="ppm-logo">{provider.logo}</div>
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
                <p className="label-xs">API Key</p>
                <p className="mono muted truncate">{provider.apiKey}</p>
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
                onClick={() => toggleActive(provider.id)}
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
                  <label className="form-label">Logo (emoji)</label>
                  <input
                    type="text"
                    value={formData.logo}
                    onChange={(e) =>
                      setFormData({ ...formData, logo: e.target.value })
                    }
                    className="input"
                    placeholder="💳"
                    required
                  />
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
                <label className="form-label">API Key</label>
                <input
                  type="text"
                  value={formData.apiKey}
                  onChange={(e) =>
                    setFormData({ ...formData, apiKey: e.target.value })
                  }
                  className="input mono"
                  placeholder="your_api_key_here"
                  required
                />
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
