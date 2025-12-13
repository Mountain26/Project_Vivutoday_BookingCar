import { useState } from "react";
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

export function RatingManager() {
  const [ratings, setRatings] = useState<Rating[]>([
    {
      id: "1",
      customerName: "Nguyễn Văn A",
      companyName: "Phương Trang",
      routeName: "TP.HCM - Đà Lạt",
      rating: 5,
      comment:
        "Xe chạy đúng giờ, tài xế lái xe an toàn, phục vụ tốt. Rất hài lòng!",
      date: "2025-12-10",
      isVisible: true,
      sentiment: "positive",
    },
    {
      id: "2",
      customerName: "Trần Thị B",
      companyName: "Mai Linh",
      routeName: "TP.HCM - Vũng Tàu",
      rating: 4,
      comment: "Xe sạch sẽ, điều hòa mát. Tuy nhiên lái xe hơi nhanh một chút.",
      date: "2025-12-09",
      isVisible: true,
      sentiment: "positive",
    },
    {
      id: "3",
      customerName: "Lê Văn C",
      companyName: "Thành Bưởi",
      routeName: "TP.HCM - Nha Trang",
      rating: 2,
      comment: "Xe khởi hành trễ 30 phút, ghế ngồi không thoải mái. Thất vọng!",
      date: "2025-12-08",
      isVisible: true,
      sentiment: "negative",
    },
    {
      id: "4",
      customerName: "Phạm Thị D",
      companyName: "Phương Trang",
      routeName: "TP.HCM - Đà Lạt",
      rating: 1,
      comment: "Nội dung vi phạm, ngôn từ không phù hợp",
      date: "2025-12-07",
      isVisible: false,
      sentiment: "negative",
    },
    {
      id: "5",
      customerName: "Hoàng Văn E",
      companyName: "Mai Linh",
      routeName: "TP.HCM - Vũng Tàu",
      rating: 5,
      comment: "Dịch vụ tuyệt vời, nhân viên nhiệt tình. Sẽ sử dụng lại!",
      date: "2025-12-06",
      isVisible: true,
      sentiment: "positive",
    },
  ]);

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

  const toggleVisibility = (id: string) => {
    setRatings(
      ratings.map((r) => (r.id === id ? { ...r, isVisible: !r.isVisible } : r))
    );
  };

  const handleDelete = (id: string) => {
    if (confirm("Bạn có chắc chắn muốn xóa đánh giá này?")) {
      setRatings(ratings.filter((r) => r.id !== id));
    }
  };

  const stats = {
    total: ratings.length,
    positive: ratings.filter((r) => r.sentiment === "positive").length,
    negative: ratings.filter((r) => r.sentiment === "negative").length,
    hidden: ratings.filter((r) => !r.isVisible).length,
    averageRating: (
      ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length
    ).toFixed(1),
  };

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
        {filteredRatings.map((rating) => (
          <div
            key={rating.id}
            className={`rm-card ${rating.isVisible ? "" : "rm-card--hidden"}`}
          >
            <div className="rm-card__inner">
              <div className="rm-card__content">
                <div className="rm-card__header">
                  <div>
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
                        className={`icon-star ${
                          i < rating.rating ? "filled" : "dim"
                        }`}
                      />
                    ))}
                  </div>
                  <span
                    className={`chip ${
                      rating.sentiment === "positive"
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
                  className={`rm-btn ${
                    rating.isVisible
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
    </div>
  );
}
