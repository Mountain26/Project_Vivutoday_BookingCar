import { useState } from "react";
import "../styles/CancellationPolicyManager.css";
import type { FormEvent } from "react";
import { Plus, Edit2, Trash2, FileText } from "lucide-react";

interface Policy {
  id: string;
  name: string;
  timeBeforeDeparture: number;
  refundPercentage: number;
  description: string;
}

export function CancellationPolicyManager() {
  const [policies, setPolicies] = useState<Policy[]>([
    {
      id: "1",
      name: "Hủy trước 24 giờ",
      timeBeforeDeparture: 24,
      refundPercentage: 90,
      description: "Hoàn 90% giá trị vé khi hủy trước 24 giờ",
    },
    {
      id: "2",
      name: "Hủy trước 12 giờ",
      timeBeforeDeparture: 12,
      refundPercentage: 70,
      description: "Hoàn 70% giá trị vé khi hủy trước 12 giờ",
    },
    {
      id: "3",
      name: "Hủy trước 6 giờ",
      timeBeforeDeparture: 6,
      refundPercentage: 50,
      description: "Hoàn 50% giá trị vé khi hủy trước 6 giờ",
    },
    {
      id: "4",
      name: "Hủy trước 4 giờ",
      timeBeforeDeparture: 4,
      refundPercentage: 30,
      description: "Hoàn 30% giá trị vé khi hủy trước 4 giờ",
    },
    {
      id: "5",
      name: "Hủy dưới 4 giờ",
      timeBeforeDeparture: 0,
      refundPercentage: 0,
      description: "Không hoàn tiền khi hủy dưới 4 giờ trước giờ khởi hành",
    },
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    timeBeforeDeparture: 0,
    refundPercentage: 0,
    description: "",
  });

  const handleAdd = () => {
    setEditingPolicy(null);
    setFormData({
      name: "",
      timeBeforeDeparture: 0,
      refundPercentage: 0,
      description: "",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (policy: Policy) => {
    setEditingPolicy(policy);
    setFormData({
      name: policy.name,
      timeBeforeDeparture: policy.timeBeforeDeparture,
      refundPercentage: policy.refundPercentage,
      description: policy.description,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa chính sách này?")) {
      setPolicies(policies.filter((p) => p.id !== id));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editingPolicy) {
      setPolicies(
        policies.map((p) =>
          p.id === editingPolicy.id ? { ...p, ...formData } : p
        )
      );
    } else {
      const newPolicy: Policy = {
        id: Date.now().toString(),
        ...formData,
      };
      setPolicies([...policies, newPolicy]);
    }
    setIsModalOpen(false);
  };

  const sortedPolicies = [...policies].sort(
    (a, b) => b.timeBeforeDeparture - a.timeBeforeDeparture
  );

  return (
    <div className="cancellation-policy-manager">
      {/* Header */}
      <div className="cp-header">
        <div>
          <h2 className="cp-title">Chính sách hủy vé</h2>
          <p className="muted-xs mt-1">
            Cấu hình % hoàn tiền theo thời gian hủy vé
          </p>
        </div>
        <button onClick={handleAdd} className="cp-btn cp-btn-primary">
          <Plus className="w-5 h-5" />
          Thêm chính sách
        </button>
      </div>

      {/* Policy Timeline */}
      <div className="cp-timeline">
        <h3 className="cp-subtitle">Biểu đồ chính sách hoàn tiền</h3>
        <div className="timeline">
          {/* Timeline line */}
          <div className="timeline__line"></div>

          {/* Timeline points */}
          <div className="timeline__points">
            {sortedPolicies.map((policy) => (
              <div key={policy.id} className="timeline__point">
                <div
                  className={`point__badge ${
                    policy.refundPercentage >= 70
                      ? "bg-green"
                      : policy.refundPercentage >= 40
                      ? "bg-yellow"
                      : policy.refundPercentage >= 20
                      ? "bg-orange"
                      : "bg-red"
                  }`}
                >
                  <span className="point__text">
                    {policy.refundPercentage}%
                  </span>
                </div>
                <p className="point__label">{policy.name}</p>
                <p className="point__desc">
                  {policy.timeBeforeDeparture > 0
                    ? `${policy.timeBeforeDeparture}h trước`
                    : "Sau giờ"}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Policy Cards */}
      <div className="cp-grid">
        {sortedPolicies.map((policy) => (
          <div key={policy.id} className="cp-card">
            <div className="cp-card__header">
              <div className="cp-card__iconwrap">
                <div
                  className={`cp-card__icon ${
                    policy.refundPercentage >= 70
                      ? "bg-green-100 text-green-600"
                      : policy.refundPercentage >= 40
                      ? "bg-yellow-100 text-yellow-600"
                      : policy.refundPercentage >= 20
                      ? "bg-orange-100 text-orange-600"
                      : "bg-red-100 text-red-600"
                  }`}
                >
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="cp-card__title">{policy.name}</h3>
              </div>
            </div>

            <div className="cp-card__body">
              <div className="cp-row">
                <span className="muted-sm">Thời gian hủy</span>
                <span>
                  {policy.timeBeforeDeparture > 0
                    ? `${policy.timeBeforeDeparture} giờ trước`
                    : "Dưới 4 giờ"}
                </span>
              </div>
              <div className="cp-row">
                <span className="muted-sm">% hoàn tiền</span>
                <span
                  className={`${
                    policy.refundPercentage >= 70
                      ? "text-green"
                      : policy.refundPercentage >= 40
                      ? "text-yellow"
                      : policy.refundPercentage >= 20
                      ? "text-orange"
                      : "text-red"
                  }`}
                >
                  {policy.refundPercentage}%
                </span>
              </div>
            </div>

            <p className="muted-sm mb-4">{policy.description}</p>

            <div className="cp-card__actions">
              <button
                onClick={() => handleEdit(policy)}
                className="cp-btn cp-btn-outline-primary"
              >
                <Edit2 className="w-4 h-4" />
                Sửa
              </button>
              <button
                onClick={() => handleDelete(policy.id)}
                className="cp-btn cp-btn-outline-danger"
              >
                <Trash2 className="w-4 h-4" />
                Xóa
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Information Box */}
      <div className="cp-info">
        <h3 className="cp-info__title">Lưu ý về chính sách hủy vé</h3>
        <ul className="cp-info__list">
          <li>
            • Chính sách hủy vé được áp dụng tự động dựa trên thời gian hủy so
            với giờ khởi hành
          </li>
          <li>
            • Tiền hoàn sẽ được chuyển về tài khoản khách hàng trong vòng 3-7
            ngày làm việc
          </li>
          <li>• Khách hàng cần kiểm tra kỹ chính sách trước khi đặt vé</li>
          <li>
            • Có thể tùy chỉnh chính sách theo từng nhà xe hoặc tuyến đường
          </li>
        </ul>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-6 my-8">
            <h3 className="text-gray-900 mb-4">
              {editingPolicy ? "Chỉnh sửa chính sách" : "Thêm chính sách mới"}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="form-label">Tên chính sách</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="input"
                  placeholder="VD: Hủy trước 24 giờ"
                  required
                />
              </div>
              <div>
                <label className="form-label">
                  Thời gian trước giờ khởi hành (giờ)
                </label>
                <input
                  type="number"
                  value={formData.timeBeforeDeparture}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      timeBeforeDeparture: parseInt(e.target.value),
                    })
                  }
                  className="input"
                  min="0"
                  required
                />
                <p className="muted-xs mt-1">
                  Nhập 0 cho trường hợp hủy dưới thời gian tối thiểu
                </p>
              </div>
              <div>
                <label className="form-label">Phần trăm hoàn tiền (%)</label>
                <input
                  type="number"
                  value={formData.refundPercentage}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      refundPercentage: parseInt(e.target.value),
                    })
                  }
                  className="input"
                  min="0"
                  max="100"
                  required
                />
              </div>
              <div>
                <label className="form-label">Mô tả</label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="input"
                  rows={3}
                  placeholder="Mô tả chi tiết về chính sách..."
                  required
                />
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
                  {editingPolicy ? "Cập nhật" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
