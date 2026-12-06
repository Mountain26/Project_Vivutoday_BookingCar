import LoadingState from "./LoadingState";
import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import { apiFetch } from "../api/http";
import { API_BASE_URL } from "../api/config";
import { useEffect, useMemo, useState } from "react";
import "../styles/RatingManager.css";
import {
  Search,
  Star,
  Eye,
  EyeOff,
  Trash2,
  ThumbsUp,
  ThumbsDown,
} from "lucide-react";

interface Rating {
  id: string;
  customerName: string;
  companyName: string;
  routeName: string;
  rating: number;
  comment: string;
  date: string;
  isVisible: boolean;
  sentiment: "positive" | "negative" | "neutral";
}

type ApiReview = {
  id: number | string;
  name: string;
  rating: number;
  comment: string;
  approved?: boolean;
  country?: string;
  createdAt?: string;
};

export function RatingManager() {
  const apiBase = API_BASE_URL;
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const mapApiToUi = (item: ApiReview): Rating => {
    const score = Math.max(1, Math.min(5, Number(item.rating) || 5));
    const sentiment: Rating["sentiment"] = score >= 4 ? "positive" : score <= 2 ? "negative" : "neutral";
    return {
      id: String(item.id),
      customerName: item.name || "Khách hàng",
      companyName: item.country || "",
      routeName: "",
      rating: score,
      comment: item.comment || "",
      date: item.createdAt || new Date().toISOString(),
      isVisible: item.approved === true,
      sentiment,
    };
  };

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await apiFetch(`${apiBase}/customerReviews`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: ApiReview[] = await res.json();
        setRatings(data.map(mapApiToUi));
        setError(null);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg || "Không tải được danh sách đánh giá");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [apiBase]);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterSentiment, setFilterSentiment] = useState<string>("all");
  const [filterVisibility, setFilterVisibility] = useState<string>("all");

  const filteredRatings = ratings.filter((rating) => {
    const matchesSearch =
      rating.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rating.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rating.routeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rating.comment.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSentiment =
      filterSentiment === "all" || rating.sentiment === filterSentiment;
    const matchesVisibility =
      filterVisibility === "all" ||
      (filterVisibility === "visible" && rating.isVisible) ||
      (filterVisibility === "hidden" && !rating.isVisible);

    return matchesSearch && matchesSentiment && matchesVisibility;
  });
  const pagination = usePagination(filteredRatings, 10, JSON.stringify([searchTerm,filterSentiment,filterVisibility]));

  const toggleVisibility = async (id: string) => {
    const target = ratings.find((r) => r.id === id);
    if (!target) return;
    const nextVisible = !target.isVisible;
    // Optimistic update
    setRatings(ratings.map((r) => (r.id === id ? { ...r, isVisible: nextVisible } : r)));
    try {
      const response = await apiFetch(`${apiBase}/customerReviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ approved: nextVisible }),
      });
      if (!response.ok) throw new Error("Không cập nhật được đánh giá");
      // Notify other views (Introduce) to refresh
      window.dispatchEvent(new Event("reviews-updated"));
      localStorage.setItem("reviews-updated", String(Date.now()));
    } catch {
      // rollback on error
      setRatings(ratings.map((r) => (r.id === id ? { ...r, isVisible: !nextVisible } : r)));
      alert("Không thể cập nhật trạng thái hiển thị");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bạn có chắc chắn muốn xóa đánh giá này?")) return;
    const prev = ratings;
    setRatings(ratings.filter((r) => r.id !== id));
    try {
      const res = await apiFetch(`${apiBase}/customerReviews/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      // Notify other views (Introduce) to refresh
      window.dispatchEvent(new Event("reviews-updated"));
      localStorage.setItem("reviews-updated", String(Date.now()));
    } catch {
      alert("Xóa không thành công");
      setRatings(prev);
    }
  };

  const stats = useMemo(() => ({
    total: ratings.length,
    positive: ratings.filter((r) => r.sentiment === "positive").length,
    negative: ratings.filter((r) => r.sentiment === "negative").length,
    hidden: ratings.filter((r) => !r.isVisible).length,
    averageRating: ratings.length
      ? (ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1)
      : "0.0",
  }), [ratings]);

  return (
    <div className="rating-manager">
      {/* Stats */}
      <div className="rm-stats">
        <div className="rm-stat">
          <p className="muted-sm">Tổng đánh giá</p>
          <p className="text-strong">{stats.total}</p>
        </div>
        <div className="rm-stat">
          <p className="muted-sm">Trung bình</p>
          <div className="icon-row">
            <Star className="icon-star filled" />
            <p className="text-strong">{stats.averageRating}</p>
          </div>
        </div>
        <div className="rm-stat">
          <p className="muted-sm">Tích cực</p>
          <div className="icon-row">
            <ThumbsUp className="icon pos" />
            <p className="text-strong">{stats.positive}</p>
          </div>
        </div>
        <div className="rm-stat">
          <p className="muted-sm">Tiêu cực</p>
          <div className="icon-row">
            <ThumbsDown className="icon neg" />
            <p className="text-strong">{stats.negative}</p>
          </div>
        </div>
        <div className="rm-stat">
          <p className="muted-sm">Đã ẩn</p>
          <div className="icon-row">
            <EyeOff className="icon" />
            <p className="text-strong">{stats.hidden}</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="rm-filters">
        <div className="rm-search">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder="Tìm kiếm đánh giá..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input search"
          />
        </div>
        <div className="rm-selects">
          <select
            value={filterSentiment}
            onChange={(e) => setFilterSentiment(e.target.value)}
            className="select"
          >
            <option value="all">Tất cả cảm xúc</option>
            <option value="positive">Tích cực</option>
            <option value="negative">Tiêu cực</option>
            <option value="neutral">Trung lập</option>
          </select>
          <select
            value={filterVisibility}
            onChange={(e) => setFilterVisibility(e.target.value)}
            className="select"
          >
            <option value="all">Tất cả</option>
            <option value="visible">Đang hiển thị</option>
            <option value="hidden">Đã ẩn</option>
          </select>
        </div>
      </div>

      {/* Ratings List */}
      <div className="rm-list">
        {loading && (
          <LoadingState variant="rows" label="Đang tải đánh giá..." />
        )}
        {error && !loading && (
          <div className="rm-empty"><p className="muted">{error}</p></div>
        )}
        {pagination.items.map((rating) => (
          <div
            key={rating.id}
            className={`rm-card ${rating.isVisible ? "" : "rm-card--hidden"}`}
          >
            <div className="rm-card__inner">
              <div className="rm-card__content">
                <div className="rm-card__header">
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div
                      aria-hidden="true"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        background: "#E5E7EB",
                        color: "#111827",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 600,
                      }}
                    >
                      {(() => {
                        const name = (rating.customerName || "").trim();
                        if (!name) return "?";
                        const parts = name.split(/\s+/);
                        const last = parts[parts.length - 1] || "";
                        return (last.charAt(0) || "?").toUpperCase();
                      })()}
                    </div>
                    <div className="rm-card__title">
                      <h3 className="title">{rating.customerName}</h3>
                      {!rating.isVisible && (
                        <span className="chip chip--danger">Đã ẩn</span>
                      )}
                    </div>
                    <div className="rm-meta">
                      <span className="meta-item">{rating.companyName}</span>
                      <span className="sep">•</span>
                      <span className="meta-item">{rating.routeName}</span>
                      <span className="sep">•</span>
                      <span className="meta-item">
                        {new Date(rating.date).toLocaleDateString("vi-VN")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rm-stars">
                  <div className="stars">
                    {Array.from({ length: 5 }, (_, i) => (
                      <Star
                        key={i}
                        className={`icon-star ${i < rating.rating ? "filled" : "dim"
                          }`}
                      />
                    ))}
                  </div>
                  <span
                    className={`chip ${rating.sentiment === "positive"
                      ? "chip--success"
                      : rating.sentiment === "negative"
                        ? "chip--danger"
                        : "chip--neutral"
                      }`}
                  >
                    {rating.sentiment === "positive" && "Tích cực"}
                    {rating.sentiment === "negative" && "Tiêu cực"}
                    {rating.sentiment === "neutral" && "Trung lập"}
                  </span>
                </div>

                <p className="rm-comment">{rating.comment}</p>
              </div>

              <div className="rm-card__actions">
                <button
                  onClick={() => toggleVisibility(rating.id)}
                  className={`rm-btn ${rating.isVisible
                    ? "rm-btn-outline-warning"
                    : "rm-btn-outline-success"
                    }`}
                >
                  {rating.isVisible ? (
                    <>
                      <EyeOff className="icon-sm" />
                      Ẩn
                    </>
                  ) : (
                    <>
                      <Eye className="icon-sm" />
                      Hiện
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleDelete(rating.id)}
                  className="rm-btn rm-btn-outline-danger"
                >
                  <Trash2 className="icon-sm" />
                  Xóa
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredRatings.length === 0 && (
          <div className="rm-empty">
            <p className="muted">Không tìm thấy đánh giá nào</p>
          </div>
        )}
      </div>
      <Pagination {...pagination} label="đánh giá" />
    </div>
  );
}
