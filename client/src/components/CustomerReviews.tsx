import LoadingState from "./LoadingState";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Quote,
  Star,
} from "lucide-react";
import { apiFetch } from "../api/http";
import { API_BASE_URL } from "../api/config";
import avatar1 from "../assets/img/avatar1.jpg";
import avatar2 from "../assets/img/avatar2.jpg";
import avatar3 from "../assets/img/avatar3.jpg";
import avatar4 from "../assets/img/avatar4.jpg";
import avatar5 from "../assets/img/avatar6.jpeg";
import logo from "../assets/img/goviet-logo.webp";
import styles from "../styles/CustomerReviews.module.css";

type Review = {
  id: string | number;
  name: string;
  rating: number;
  comment: string;
  country?: string;
  avatarKey?: string;
  avatarUrl?: string;
  approved?: boolean;
  companyName?: string;
  routeName?: string;
};
const avatars: Record<string, string> = {
  avatar1,
  avatar2,
  avatar3,
  avatar4,
  avatar5,
};

export default function CustomerReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await apiFetch(
        `${API_BASE_URL}/customerReviews?approved=true&_sort=createdAt&_order=desc&_limit=24`,
        { signal: controller.signal },
      );
      if (!response.ok)
        throw new Error("Không tải được đánh giá. Vui lòng thử lại.");
      const records: Review[] = await response.json();
      const published = records.filter(
        (review) => review.approved === true && review.name && review.comment,
      );
      if (controller.signal.aborted) return;
      setReviews(published);
      setActiveIndex((current) =>
        Math.min(current, Math.max(0, published.length - 1)),
      );
      setError("");
    } catch {
      if (!controller.signal.aborted)
        setError("Không tải được đánh giá. Vui lòng thử lại.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const update = () => {
      void load();
    };
    const storage = (event: StorageEvent) => {
      if (event.key === "reviews-updated") update();
    };
    window.addEventListener("reviews-updated", update);
    window.addEventListener("storage", storage);
    return () => {
      request.current?.abort();
      window.removeEventListener("reviews-updated", update);
      window.removeEventListener("storage", storage);
    };
  }, [load]);

  useEffect(() => {
    if (paused || interacting || reviews.length < 2) return;
    const timer = window.setInterval(() => {
      if (!document.hidden)
        setActiveIndex((current) => (current + 1) % reviews.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [activeIndex, reviews.length, paused, interacting]);

  const current = reviews[activeIndex];
  const dotStart = Math.max(0, Math.min(activeIndex - 2, reviews.length - 5));
  const dotIndices = Array.from(
    { length: Math.min(5, reviews.length) },
    (_, index) => dotStart + index,
  );
  const move = (step: number) =>
    setActiveIndex((index) => (index + step + reviews.length) % reviews.length);
  return (
    <section
      className={styles.section}
      aria-labelledby="customer-reviews-heading"
    >
      <div className={styles.container}>
        <div className={styles.heading}>
          <h2 id="customer-reviews-heading">Khách hàng nói gì về GoViet</h2>
          <p>Những trải nghiệm được khách hàng chia sẻ sau hành trình.</p>
        </div>
        {loading ? (
          <LoadingState variant="rows" label="Đang tải đánh giá…" count={1} />
        ) : error && !current ? (
          <div className={styles.state} role="alert">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void load();
              }}
            >
              Thử lại
            </button>
          </div>
        ) : !current ? (
          <div className={styles.state}>
            Chưa có đánh giá được duyệt. Nhận xét của bạn sẽ xuất hiện sau khi
            được kiểm tra.
          </div>
        ) : (
          <div
            className={styles.carousel}
            onMouseEnter={() => setInteracting(true)}
            onMouseLeave={() => setInteracting(false)}
            onFocusCapture={() => setInteracting(true)}
            onBlurCapture={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                setInteracting(false);
            }}
          >
            <div className={styles.review} key={current.id}>
              <Quote
                size={34}
                className={styles.quoteIcon}
                aria-hidden="true"
              />
              <blockquote>{current.comment}</blockquote>
              <div className={styles.person}>
                <img
                  src={
                    current.avatarUrl ||
                    avatars[current.avatarKey || ""] ||
                    logo
                  }
                  alt=""
                  width="52"
                  height="52"
                  onError={(event) => {
                    event.currentTarget.src = logo;
                    event.currentTarget.onerror = null;
                  }}
                />
                <div>
                  <strong>{current.name}</strong>
                  <span>
                    {current.companyName ||
                      current.country ||
                      "Khách hàng GoViet"}
                  </span>
                </div>
                <div
                  className={styles.stars}
                  aria-label={`Đánh giá ${Math.max(0, Math.min(5, Math.round(current.rating)))} trên 5 sao`}
                >
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      size={17}
                      fill={index < current.rating ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              </div>
              {current.routeName && (
                <p className={styles.route}>{current.routeName}</p>
              )}
            </div>
            <div className={styles.controls}>
              <div className={styles.dots}>
                {dotIndices.map((index) => (
                  <button
                    key={index}
                    type="button"
                    className={index === activeIndex ? styles.activeDot : ""}
                    aria-label={`Chuyển tới đánh giá ${index + 1}`}
                    aria-current={index === activeIndex ? "true" : undefined}
                    onClick={() => setActiveIndex(index)}
                  />
                ))}
              </div>
              <div className={styles.actions}>
                <span className={styles.count}>
                  {activeIndex + 1} / {reviews.length}
                </span>
                <button
                  type="button"
                  onClick={() => setPaused((value) => !value)}
                  aria-label={
                    paused ? "Tiếp tục chạy đánh giá" : "Tạm dừng đánh giá"
                  }
                >
                  {paused ? <Play size={17} /> : <Pause size={17} />}
                </button>
                <button
                  type="button"
                  disabled={reviews.length < 2}
                  onClick={() => move(-1)}
                  aria-label="Đánh giá trước"
                >
                  <ChevronLeft size={20} />
                </button>
                <button
                  type="button"
                  disabled={reviews.length < 2}
                  onClick={() => move(1)}
                  aria-label="Đánh giá tiếp"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
