import { useState } from "react";
import "../styles/BannerManager.css";
import type { FormEvent } from "react";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Image,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

interface Banner {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  link: string;
  position: number;
  isActive: boolean;
  startDate: string;
  endDate: string;
}

export function BannerManager() {
  const [banners, setBanners] = useState<Banner[]>([
    {
      id: "1",
      title: "Giảm giá 20% tất cả tuyến đường",
      subtitle: "Đặt vé ngay hôm nay để nhận ưu đãi",
      imageUrl:
        "https://via.placeholder.com/1200x400/3B82F6/FFFFFF?text=Banner+1",
      link: "/promotions/sale-20",
      position: 1,
      isActive: true,
      startDate: "2025-12-01",
      endDate: "2025-12-31",
    },
    {
      id: "2",
      title: "Khai trương tuyến mới TP.HCM - Phú Quốc",
      subtitle: "Trải nghiệm dịch vụ cao cấp",
      imageUrl:
        "https://via.placeholder.com/1200x400/10B981/FFFFFF?text=Banner+2",
      link: "/routes/new-phu-quoc",
      position: 2,
      isActive: true,
      startDate: "2025-12-10",
      endDate: "2026-01-10",
    },
    {
      id: "3",
      title: "Chương trình khách hàng thân thiết",
      subtitle: "Tích điểm - Đổi quà hấp dẫn",
      imageUrl:
        "https://via.placeholder.com/1200x400/F59E0B/FFFFFF?text=Banner+3",
      link: "/loyalty-program",
      position: 3,
      isActive: false,
      startDate: "2025-11-01",
      endDate: "2026-12-31",
    },
  ]);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);

  const [formData, setFormData] = useState({
    title: "",
    subtitle: "",
    imageUrl: "",
    link: "",
    position: 1,
    isActive: true,
    startDate: "",
    endDate: "",
  });

  const filteredBanners = banners
    .filter(
      (banner) =>
        banner.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        banner.subtitle.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => a.position - b.position);

  const handleAdd = () => {
    setEditingBanner(null);
    setFormData({
      title: "",
      subtitle: "",
      imageUrl: "",
      link: "",
      position: banners.length + 1,
      isActive: true,
      startDate: new Date().toISOString().split("T")[0],
      endDate: "",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (banner: Banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title,
      subtitle: banner.subtitle,
      imageUrl: banner.imageUrl,
      link: banner.link,
      position: banner.position,
      isActive: banner.isActive,
      startDate: banner.startDate,
      endDate: banner.endDate,
    });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa banner này?")) {
      setBanners(banners.filter((b) => b.id !== id));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (editingBanner) {
      setBanners(
        banners.map((b) =>
          b.id === editingBanner.id ? { ...b, ...formData } : b
        )
      );
    } else {
      const newBanner: Banner = {
        id: Date.now().toString(),
        ...formData,
      };
      setBanners([...banners, newBanner]);
    }
    setIsModalOpen(false);
  };

  const toggleActive = (id: string) => {
    setBanners(
      banners.map((b) => (b.id === id ? { ...b, isActive: !b.isActive } : b))
    );
  };

  const moveUp = (id: string) => {
    const index = banners.findIndex((b) => b.id === id);
    if (index > 0) {
      const newBanners = [...banners];
      [newBanners[index - 1], newBanners[index]] = [
        newBanners[index],
        newBanners[index - 1],
      ];
      newBanners[index - 1].position = index;
      newBanners[index].position = index + 1;
      setBanners(newBanners);
    }
  };

  const moveDown = (id: string) => {
    const index = banners.findIndex((b) => b.id === id);
    if (index < banners.length - 1) {
      const newBanners = [...banners];
      [newBanners[index], newBanners[index + 1]] = [
        newBanners[index + 1],
        newBanners[index],
      ];
      newBanners[index].position = index + 1;
      newBanners[index + 1].position = index + 2;
      setBanners(newBanners);
    }
  };

  return (
    <div className="banner-manager">
      {/* Header Actions */}
      <div className="banner-manager__actions">
        <div className="banner-manager__search">
          <Search className="banner-manager__search-icon" />
          <input
            type="text"
            placeholder="Tìm kiếm banner..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="banner-manager__search-input"
          />
        </div>
        <button onClick={handleAdd} className="bm-btn bm-btn-primary">
          <Plus className="w-5 h-5" />
          Thêm banner
        </button>
      </div>

      {/* Banner List */}
      <div className="banner-manager__list">
        {filteredBanners.map((banner, index) => (
          <div
            key={banner.id}
            className={`banner-card ${
              banner.isActive ? "" : "banner-card--inactive"
            }`}
          >
            <div className="banner-card__content">
              {/* Banner Preview */}
              <div className="banner-card__preview">
                <img
                  src={banner.imageUrl}
                  alt={banner.title}
                  className="banner-card__image"
                />
                {!banner.isActive && (
                  <div className="banner-card__badge-wrap banner-card__badge-wrap--top-right">
                    <span className="badge-BannerManager badge--danger">
                      Không hiển thị
                    </span>
                  </div>
                )}
                <div className="banner-card__badge-wrap banner-card__badge-wrap--bottom-left">
                  <span className="badge-BannerManager badge--primary">
                    Vị trí #{banner.position}
                  </span>
                </div>
              </div>

              {/* Banner Info */}
              <div className="banner-card__info">
                <h3 className="banner-card__title">{banner.title}</h3>
                <p className="banner-card__subtitle">{banner.subtitle}</p>
                <div className="banner-card__link">
                  <span className="muted">Link: </span>
                  <span className="text-primary">{banner.link}</span>
                </div>

                <div className="banner-card__meta">
                  <div>
                    <span className="muted">Ngày bắt đầu: </span>
                    <span>
                      {new Date(banner.startDate).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                  <div>
                    <span className="muted">Ngày kết thúc: </span>
                    <span>
                      {new Date(banner.endDate).toLocaleDateString("vi-VN")}
                    </span>
                  </div>
                </div>

                <div className="banner-card__controls">
                  <button
                    onClick={() => moveUp(banner.id)}
                    disabled={index === 0}
                    className="bm-btn bm-btn-outline"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => moveDown(banner.id)}
                    disabled={index === filteredBanners.length - 1}
                    className="bm-btn bm-btn-outline"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => toggleActive(banner.id)}
                    className={`bm-btn ${
                      banner.isActive
                        ? "bm-btn-outline-warning"
                        : "bm-btn-outline-success"
                    }`}
                  >
                    {banner.isActive ? (
                      <>
                        <EyeOff className="w-4 h-4" />
                        Ẩn
                      </>
                    ) : (
                      <>
                        <Eye className="w-4 h-4" />
                        Hiện
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => handleEdit(banner)}
                    className="bm-btn bm-btn-outline-primary"
                  >
                    <Edit2 className="w-4 h-4" />
                    Sửa
                  </button>
                  <button
                    onClick={() => handleDelete(banner.id)}
                    className="bm-btn bm-btn-outline-danger"
                  >
                    <Trash2 className="w-4 h-4" />
                    Xóa
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}

        {filteredBanners.length === 0 && (
          <div className="banner-manager__empty">
            <Image className="empty__icon" />
            <p className="empty__text">Chưa có banner nào</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 my-8">
            <h3 className="text-gray-900 mb-4">
              {editingBanner ? "Chỉnh sửa banner" : "Thêm banner mới"}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Tiêu đề
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Phụ đề
                </label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={(e) =>
                    setFormData({ ...formData, subtitle: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                />
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  URL hình ảnh
                </label>
                <input
                  type="url"
                  value={formData.imageUrl}
                  onChange={(e) =>
                    setFormData({ ...formData, imageUrl: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="https://example.com/image.jpg"
                  required
                />
                {formData.imageUrl && (
                  <div className="mt-2">
                    <img
                      src={formData.imageUrl}
                      alt="Preview"
                      className="w-full h-32 object-cover rounded-lg"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Link đích
                </label>
                <input
                  type="text"
                  value={formData.link}
                  onChange={(e) =>
                    setFormData({ ...formData, link: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="/promotions/sale"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Vị trí
                  </label>
                  <input
                    type="number"
                    value={formData.position}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        position: parseInt(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="1"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Ngày bắt đầu
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) =>
                      setFormData({ ...formData, startDate: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Ngày kết thúc
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) =>
                      setFormData({ ...formData, endDate: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) =>
                    setFormData({ ...formData, isActive: e.target.checked })
                  }
                  className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="isActive" className="text-sm text-gray-700">
                  Hiển thị banner trên trang chủ
                </label>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {editingBanner ? "Cập nhật" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
