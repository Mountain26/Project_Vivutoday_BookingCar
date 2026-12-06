import LoadingState from "./LoadingState";
import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import { apiFetch } from "../api/http";
import { API_BASE_URL } from "../api/config";
import { useState, useEffect, useCallback, useRef } from "react";
import "../styles/BannerManager.css";
import type { FormEvent, ChangeEvent } from "react";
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
  UploadCloud,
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

type FormField =
  | "title"
  | "subtitle"
  | "imageUrl"
  | "position"
  | "startDate"
  | "endDate";

type FormErrors = Partial<Record<FormField, string>>;

const ENV = (import.meta as unknown as { env?: Record<string, string> }).env ?? {};

function resolveApiBase() {
  const env = ENV;
  return (
    env.VITE_API_URL ||
    env.VITE_API_BASE ||
    env.VITE_API_BASE_URL ||
    API_BASE_URL
  );
}

function resolveCloudinaryConfig() {
  const env = ENV;
  return {
    cloudName: env.VITE_CLOUDINARY_CLOUD_NAME || "",
    uploadPreset: env.VITE_CLOUDINARY_UPLOAD_PRESET || "",
    folder: env.VITE_CLOUDINARY_UPLOAD_FOLDER || "banner",
  };
}

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidResourcePath(value: string) {
  const normalized = value.trim();
  if (!normalized) return false;
  if (
    normalized.startsWith("http://") ||
    normalized.startsWith("https://") ||
    normalized.startsWith("data:")
  ) {
    return true;
  }
  if (normalized.startsWith("/")) return true;
  if (normalized.startsWith("./") || normalized.startsWith("../")) return true;
  return false;
}

export function BannerManager() {
  const apiUrl = resolveApiBase();
  const cloudinary = resolveCloudinaryConfig();
  const canUploadImage = Boolean(cloudinary.uploadPreset);

  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [formErrorMessage, setFormErrorMessage] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  const setFieldError = useCallback((field: FormField, message: string | null) => {
    setFormErrors((prev) => {
      if (!message) {
        if (!prev[field]) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      }
      if (prev[field] === message) return prev;
      return { ...prev, [field]: message };
    });
  }, []);

  const clearFieldError = useCallback(
    (field: FormField) => {
      setFieldError(field, null);
    },
    [setFieldError]
  );

  const validateStartDate = useCallback((value: string): string | null => {
    const trimmed = value.trim();
    if (!trimmed) return "Ngày bắt đầu không được để trống.";
    if (!ISO_DATE_PATTERN.test(trimmed)) {
      return "Ngày bắt đầu không hợp lệ (định dạng yyyy-mm-dd).";
    }
    return null;
  }, []);

  const validateEndDate = useCallback((value: string, startValue: string): string | null => {
    const trimmed = value.trim();
    if (!trimmed) return "Ngày kết thúc không được để trống.";
    if (!ISO_DATE_PATTERN.test(trimmed)) {
      return "Ngày kết thúc không hợp lệ (định dạng yyyy-mm-dd).";
    }

    const trimmedStart = startValue.trim();
    if (trimmedStart && ISO_DATE_PATTERN.test(trimmedStart)) {
      const startMs = Date.parse(`${trimmedStart}T00:00:00Z`);
      const endMs = Date.parse(`${trimmed}T00:00:00Z`);
      if (endMs < startMs) {
        return "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.";
      }
    }

    return null;
  }, []);

  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [bannerPendingDelete, setBannerPendingDelete] = useState<Banner | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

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

  const getInputClass = (field: FormField) => {
    const hasError = Boolean(formErrors[field]);
    return `w-full px-3 py-2 border rounded-lg focus:ring-2 transition-colors ${
      hasError
        ? "border-red-500 focus:ring-red-500 focus:border-red-500 banner-input--error"
        : "border-gray-300 focus:ring-blue-500 focus:border-transparent"
    }`;
  };

  const loadBanners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`${apiUrl}/banners?_sort=position&_order=asc`);
      if (res.status === 404) {
        console.warn("/banners endpoint not found. Check backend server.");
        setBanners([]);
        setError("API không tìm thấy /banners. Kiểm tra server chạy đúng cổng.");
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as Banner[];
      const normalized = data
        .map((item) => ({ ...item, id: String(item.id) }))
        .sort((a, b) => a.position - b.position);
      setBanners(normalized);
      setError(null);
    } catch (err) {
      console.error("Failed to load banners", err);
      setError("Không tải được banner. Kiểm tra API.");
      setBanners([]);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    loadBanners();
  }, [loadBanners]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const filteredBanners = banners.filter(
    (banner) =>
      banner.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      banner.subtitle.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const pagination = usePagination(filteredBanners, 10, searchTerm);

  const handleAdd = () => {
    setError(null);
    setFormErrors({});
    setFormErrorMessage(null);
    setEditingBanner(null);
    setFormData({
      title: "",
      subtitle: "",
      imageUrl: "",
      link: "",
      position: Math.max(1, banners.length + 1),
      isActive: true,
      startDate: new Date().toISOString().split("T")[0],
      endDate: "",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (banner: Banner) => {
    setError(null);
    setFormErrors({});
    setFormErrorMessage(null);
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

  const requestDelete = (banner: Banner) => {
    setError(null);
    setBannerPendingDelete(banner);
  };

  const handleDelete = async () => {
    if (!bannerPendingDelete) return;
    setIsDeleting(true);
    try {
      const res = await apiFetch(`${apiUrl}/banners/${bannerPendingDelete.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setBannerPendingDelete(null);
      await loadBanners();
    } catch (err) {
      console.error("Failed to delete banner", err);
      setError("Không thể xóa banner. Kiểm tra API.");
    } finally {
      setIsDeleting(false);
    }
  };

  const cancelDelete = () => {
    if (isDeleting) return;
    setBannerPendingDelete(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormErrorMessage(null);

    const trimmedTitle = formData.title.trim();
    const trimmedSubtitle = formData.subtitle.trim();
    const trimmedImage = formData.imageUrl.trim();
    const trimmedStart = formData.startDate.trim();
    const trimmedEnd = formData.endDate.trim();
    const rawPosition = Number(formData.position);
    const normalizedTitle = trimmedTitle.toLowerCase();

    const fieldErrors: FormErrors = {};

    if (!trimmedTitle) {
      fieldErrors.title = "Tiêu đề không được để trống.";
    }
    if (!trimmedSubtitle) {
      fieldErrors.subtitle = "Phụ đề không được để trống.";
    }
    if (!trimmedImage) {
      fieldErrors.imageUrl = "URL hình ảnh không được để trống.";
    } else if (!isValidResourcePath(trimmedImage)) {
      fieldErrors.imageUrl = "URL hình ảnh không hợp lệ.";
    }

    if (!Number.isInteger(rawPosition) || rawPosition <= 0) {
      fieldErrors.position = "Vị trí phải là số nguyên dương.";
    }

    const startError = validateStartDate(trimmedStart);
    if (startError) {
      fieldErrors.startDate = startError;
    }

    const endError = validateEndDate(trimmedEnd, trimmedStart);
    if (endError) {
      fieldErrors.endDate = endError;
    }

    const titleDuplicate = banners.some(
      (banner) =>
        banner.title.trim().toLowerCase() === normalizedTitle &&
        (!editingBanner || banner.id !== editingBanner.id)
    );
    if (!fieldErrors.title && titleDuplicate) {
      fieldErrors.title = "Tiêu đề banner đã tồn tại.";
    }

    const positionDuplicate = banners.some(
      (banner) =>
        banner.position === rawPosition &&
        (!editingBanner || banner.id !== editingBanner.id)
    );
    if (!fieldErrors.position && positionDuplicate) {
      fieldErrors.position = "Vị trí banner đã được sử dụng.";
    }

    if (Object.keys(fieldErrors).length > 0) {
      setFormErrors(fieldErrors);
      return;
    }

    setFormErrors({});
    setFormErrorMessage(null);
    setIsSubmitting(true);

    const safePosition = Number.isFinite(rawPosition) && rawPosition > 0 ? rawPosition : 1;

    const payload = {
      ...formData,
      title: trimmedTitle,
      subtitle: trimmedSubtitle,
      imageUrl: trimmedImage,
      link: formData.link ? formData.link.trim() : "",
      position: safePosition,
      startDate: trimmedStart,
      endDate: trimmedEnd,
    };
    let customError: string | null = null;
    try {
      const url = editingBanner
        ? `${apiUrl}/banners/${editingBanner.id}`
        : `${apiUrl}/banners`;
      const res = await apiFetch(url, {
        method: editingBanner ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const responseText = await res.text();
      let responseJson: Record<string, unknown> | null = null;
      if (responseText) {
        try {
          responseJson = JSON.parse(responseText) as Record<string, unknown>;
        } catch (parseErr) {
          console.warn("Failed to parse response", parseErr);
        }
      }

      if (!res.ok) {
        const message = responseJson && typeof responseJson.message === "string" && responseJson.message.trim()
          ? responseJson.message.trim()
          : `HTTP ${res.status}`;
        customError = message;
        setFormErrorMessage(message);
        throw new Error(message);
      }

      const persistedId = editingBanner
        ? editingBanner.id
        : String((responseJson?.id as string | number | undefined) ?? Date.now());

      const persistedBanner: Banner = {
        id: persistedId,
        title: payload.title,
        subtitle: payload.subtitle,
        imageUrl: payload.imageUrl,
        link: payload.link,
        position: payload.position,
        isActive: payload.isActive,
        startDate: payload.startDate,
        endDate: payload.endDate,
      };
      const totalAfterSave = editingBanner ? banners.length : banners.length + 1;
      setBanners((prev) => {
        const next = editingBanner
          ? prev.map((banner) =>
              banner.id === editingBanner.id ? { ...banner, ...persistedBanner } : banner
            )
          : [...prev, persistedBanner];
        return next.slice().sort((a, b) => a.position - b.position);
      });

      setIsModalOpen(false);
      setEditingBanner(null);
      setFormErrorMessage(null);
      if (!editingBanner) {
        setFormData({
          title: "",
          subtitle: "",
          imageUrl: "",
          link: "",
          position: Math.max(1, totalAfterSave + 1),
          isActive: true,
          startDate: new Date().toISOString().split("T")[0],
          endDate: "",
        });
      }
    } catch (err) {
      console.error("Failed to save banner", err);
      if (!customError) {
        setFormErrorMessage("Không thể lưu banner. Kiểm tra API.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const triggerImageUpload = () => {
    setUploadError(null);
    if (!canUploadImage) {
      setUploadError("Chưa cấu hình upload preset cho Cloudinary.");
      return;
    }
    fileInputRef.current?.click();
  };

  const handleImageSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!cloudinary.uploadPreset) {
      setUploadError("Chưa cấu hình upload preset cho Cloudinary.");
      return;
    }

    const previousUrl = formData.imageUrl;
    const previewUrl = URL.createObjectURL(file);
    setLocalPreviewUrl(previewUrl);
    setFormData((prev) => ({ ...prev, imageUrl: previewUrl }));
    clearFieldError("imageUrl");

    setUploadingImage(true);
    setUploadError(null);

    try {
      const form = new FormData();
      form.append("file", file);
      form.append("upload_preset", cloudinary.uploadPreset);
      if (cloudinary.folder) {
        form.append("folder", cloudinary.folder);
      }

      const response = await apiFetch(
        `https://api.cloudinary.com/v1_1/${cloudinary.cloudName}/image/upload`,
        {
          method: "POST",
          body: form,
        }
      );

      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        const message = typeof detail.error?.message === "string"
          ? detail.error.message
          : `HTTP ${response.status}`;
        throw new Error(message);
      }

      const data = (await response.json()) as { secure_url?: string };
      if (!data.secure_url) {
        throw new Error("Cloudinary không trả về secure_url.");
      }

      setFormData((prev) => ({ ...prev, imageUrl: data.secure_url ?? prev.imageUrl }));
      clearFieldError("imageUrl");
      setLocalPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
    } catch (err) {
      console.error("Failed to upload image", err);
      setUploadError(
        err instanceof Error ? err.message : "Không thể tải ảnh lên Cloudinary."
      );
      setFormData((prev) => ({ ...prev, imageUrl: previousUrl }));
      setLocalPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const toggleActive = async (id: string) => {
    const target = banners.find((b) => b.id === id);
    if (!target) return;
    try {
      const res = await apiFetch(`${apiUrl}/banners/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !target.isActive }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await loadBanners();
    } catch (err) {
      console.error("Failed to toggle banner", err);
      setError("Không thể cập nhật trạng thái banner.");
    }
  };

  const moveUp = async (id: string) => {
    const index = banners.findIndex((b) => b.id === id);
    if (index > 0) {
      const current = banners[index];
      const prev = banners[index - 1];
      try {
        await Promise.all([
          apiFetch(`${apiUrl}/banners/${current.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ position: prev.position }),
          }),
          apiFetch(`${apiUrl}/banners/${prev.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ position: current.position }),
          }),
        ]);
        await loadBanners();
      } catch (err) {
        console.error("Failed to move banner up", err);
        setError("Không thể thay đổi vị trí banner.");
      }
    }
  };

  const moveDown = async (id: string) => {
    const index = banners.findIndex((b) => b.id === id);
    if (index < banners.length - 1) {
      const current = banners[index];
      const next = banners[index + 1];
      try {
        await Promise.all([
          apiFetch(`${apiUrl}/banners/${current.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ position: next.position }),
          }),
          apiFetch(`${apiUrl}/banners/${next.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ position: current.position }),
          }),
        ]);
        await loadBanners();
      } catch (err) {
        console.error("Failed to move banner down", err);
        setError("Không thể thay đổi vị trí banner.");
      }
    }
  };

  return (
    <div className="banner-manager">
      {/* Header Actions */}
      <div className="banner-manager__head">
        <div>
          <h2 className="banner-manager__title">Quản lý banner</h2>
          <p className="banner-manager__sub">
            {banners.length} banner · {banners.filter((b) => b.isActive).length} đang hiển thị
          </p>
        </div>
      </div>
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
        {error && (
          <div className="banner-manager__error">{error}</div>
        )}

        {loading ? (
          <LoadingState variant="rows" label="Đang tải banner..." />
        ) : filteredBanners.length > 0 ? (
          pagination.items.map((banner, index) => (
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

                  <div className="banner-card__meta">
                    <div>
                      <span className="muted">Ngày bắt đầu: </span>
                      <span>
                        {new Date(banner.startDate).toLocaleDateString(
                          "vi-VN"
                        )}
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
                      disabled={(pagination.page - 1) * pagination.pageSize + index === 0 || loading || isSubmitting}
                      className="bm-btn bm-btn-outline"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => moveDown(banner.id)}
                      disabled={
                        (pagination.page - 1) * pagination.pageSize + index === filteredBanners.length - 1 ||
                        loading ||
                        isSubmitting
                      }
                      className="bm-btn bm-btn-outline"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => toggleActive(banner.id)}
                      disabled={loading || isSubmitting}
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
                      disabled={loading || isSubmitting}
                      className="bm-btn bm-btn-outline-primary"
                    >
                      <Edit2 className="w-4 h-4" />
                      Sửa
                    </button>
                    <button
                      onClick={() => requestDelete(banner)}
                      disabled={loading || isSubmitting || isDeleting}
                      className="bm-btn bm-btn-outline-danger"
                    >
                      <Trash2 className="w-4 h-4" />
                      Xóa
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="banner-manager__empty">
            <Image className="empty__icon" />
            <p className="empty__text">Chưa có banner nào</p>
          </div>
        )}
      </div>
      <Pagination {...pagination} label="banner" />

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 my-8">
            <h3 className="text-gray-900 mb-4">
              {editingBanner ? "Chỉnh sửa banner" : "Thêm banner mới"}
            </h3>
            {formErrorMessage && (
              <div className="form-error-banner">{formErrorMessage}</div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Tiêu đề
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((prev) => {
                      clearFieldError("title");
                      return { ...prev, title: e.target.value };
                    })
                  }
                  className={getInputClass("title")}
                />
                {formErrors.title && (
                  <p className="form-error-text">{formErrors.title}</p>
                )}
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  Phụ đề
                </label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={(e) =>
                    setFormData((prev) => {
                      clearFieldError("subtitle");
                      return { ...prev, subtitle: e.target.value };
                    })
                  }
                  className={getInputClass("subtitle")}
                />
                {formErrors.subtitle && (
                  <p className="form-error-text">{formErrors.subtitle}</p>
                )}
              </div>

              <div>
                <label className="block text-sm text-gray-700 mb-1">
                  URL hình ảnh
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={formData.imageUrl}
                    onChange={(e) =>
                      setFormData((prev) => {
                        clearFieldError("imageUrl");
                        return { ...prev, imageUrl: e.target.value };
                      })
                    }
                    className={`${getInputClass("imageUrl")} pr-12`}
                    placeholder="https://example.com/banner.jpg hoặc /assets/banner.png"
                  />
                  <button
                    type="button"
                    onClick={triggerImageUpload}
                    className="absolute inset-y-0 right-0 px-3 flex items-center justify-center text-blue-600 hover:text-blue-700 disabled:text-gray-400"
                    disabled={uploadingImage || !canUploadImage}
                    title={canUploadImage ? "Tải ảnh từ máy" : "Thiếu cấu hình Cloudinary"}
                  >
                    <UploadCloud className="w-5 h-5" />
                  </button>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageSelected}
                />
                <div className="mt-2 flex items-center gap-3 flex-wrap">
                  {uploadingImage && (
                    <span className="text-sm text-blue-600">Đang tải ảnh lên...</span>
                  )}
                  {uploadError && (
                    <span className="form-error-text">{uploadError}</span>
                  )}
                  {!uploadError && !canUploadImage && (
                    <span className="text-sm text-gray-500">
                      Thiết lập biến môi trường VITE_CLOUDINARY_UPLOAD_PRESET.
                    </span>
                  )}
                </div>
                {formErrors.imageUrl && (
                  <p className="form-error-text">{formErrors.imageUrl}</p>
                )}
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


              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Vị trí
                  </label>
                  <input
                    type="number"
                    value={formData.position}
                    onChange={(e) =>
                      setFormData((prev) => {
                        clearFieldError("position");
                        const parsed = Number.parseInt(e.target.value, 10);
                        return {
                          ...prev,
                          position: Number.isNaN(parsed) ? 0 : parsed,
                        };
                      })
                    }
                    className={getInputClass("position")}
                    min="1"
                  />
                  {formErrors.position && (
                    <p className="form-error-text">{formErrors.position}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Ngày bắt đầu
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) =>
                      setFormData((prev) => {
                        clearFieldError("startDate");
                        return { ...prev, startDate: e.target.value };
                      })
                    }
                    onBlur={(e) => {
                      const message = validateStartDate(e.target.value);
                      setFieldError("startDate", message);
                    }}
                    onInvalid={(event) => event.preventDefault()}
                    className={getInputClass("startDate")}
                  />
                  {formErrors.startDate && (
                    <p className="form-error-text">{formErrors.startDate}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm text-gray-700 mb-1">
                    Ngày kết thúc
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) =>
                      setFormData((prev) => {
                        clearFieldError("endDate");
                        return { ...prev, endDate: e.target.value };
                      })
                    }
                    onBlur={(e) => {
                      const message = validateEndDate(e.target.value, formData.startDate);
                      setFieldError("endDate", message);
                    }}
                    onInvalid={(event) => event.preventDefault()}
                    className={getInputClass("endDate")}
                  />
                  {formErrors.endDate && (
                    <p className="form-error-text">{formErrors.endDate}</p>
                  )}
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
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  {isSubmitting
                    ? "Đang lưu..."
                    : editingBanner
                    ? "Cập nhật"
                    : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {bannerPendingDelete && (
        <div className="fixed inset-0 bg-gray-900/30 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-sm w-full p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-1">
                Xác nhận xóa banner
              </h3>
              <p className="text-sm text-gray-600">
                Bạn có chắc chắn muốn xóa "{bannerPendingDelete.title}"? Hành động này không thể hoàn tác.
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={cancelDelete}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                disabled={isDeleting}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-70"
                disabled={isDeleting}
              >
                {isDeleting ? "Đang xóa..." : "Xóa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
