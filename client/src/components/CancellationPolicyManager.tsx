import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import axios from "axios";
import { API_BASE_URL } from "../api/config";
import { useEffect, useState } from "react";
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
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { axios.get(`${API_BASE_URL}/cancellationPolicies`).then(({data}) => setPolicies(data)).catch(() => setError('Không tải được chính sách.')); }, []);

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

  const handleDelete = async (id: string) => {
    if (saving || !confirm('Xóa chính sách này?')) return;
    setSaving(true); setError('');
    try { await axios.delete(`${API_BASE_URL}/cancellationPolicies/${id}`); setPolicies(current => current.filter(p => p.id !== id)); }
    catch { setError('Không xóa được chính sách.'); } finally { setSaving(false); }
  };
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault(); if (saving) return;
    setSaving(true); setError('');
    try {
      const { data } = editingPolicy ? await axios.patch(`${API_BASE_URL}/cancellationPolicies/${editingPolicy.id}`, formData) : await axios.post(`${API_BASE_URL}/cancellationPolicies`, formData);
      setPolicies(current => editingPolicy ? current.map(p => p.id === data.id ? data : p) : [...current, data]);
      setIsModalOpen(false);
    } catch (e) { setError(axios.isAxiosError(e) ? e.response?.data?.message || 'Không lưu được chính sách.' : 'Không lưu được chính sách.'); }
    finally { setSaving(false); }
  };

  const sortedPolicies = [...policies].sort(
    (a, b) => b.timeBeforeDeparture - a.timeBeforeDeparture
  );
  const pagination = usePagination(sortedPolicies, 6);
  const timeline = usePagination(sortedPolicies, 10);

  return (
    <div className="cancellation-policy-manager">
      {error && <p role="alert">{error}</p>}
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
            {timeline.items.map((policy) => (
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
        <Pagination {...timeline} label="quy tắc hoàn tiền" />
      </div>

      {/* Policy Cards */}
      <div className="cp-grid paginated-card-grid">
        {pagination.items.map((policy) => (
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
      <Pagination {...pagination} label="chính sách" />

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
                  type="submit" disabled={saving}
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
