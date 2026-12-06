import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { articles } from "../data/articles";
import { articleImage } from "../data/articleVisuals";
import "../styles/global.css";

export default function MediaMentions() {
  const viewport = useRef<HTMLDivElement>(null);
  const visible = 6;
  const [page, setPage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [compact, setCompact] = useState(
    () => window.matchMedia("(max-width: 600px)").matches,
  );
  const pageCount = Math.ceil(articles.length / visible);
  const pages = Array.from({ length: pageCount }, (_, index) =>
    articles.slice(index * visible, (index + 1) * visible),
  );

  useEffect(() => {
    const query = window.matchMedia("(max-width: 600px)");
    const sync = () => setCompact(query.matches);
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const resize = () => {
      setPage(0);
      viewport.current?.scrollTo({ left: 0, behavior: "instant" });
    };
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    if (compact || paused || interacting || pageCount < 2) return;
    const timer = window.setInterval(() => {
      const element = viewport.current;
      if (!element || document.hidden) return;
      const current = Math.round(element.scrollLeft / element.clientWidth);
      const next = (current + 1) % pageCount;
      element.scrollTo({
        left: next * element.clientWidth,
        behavior:
          next === 0 ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
      });
    }, 3000);
    return () => window.clearInterval(timer);
  }, [pageCount, paused, interacting, compact]);

  const goTo = (index: number) => {
    const element = viewport.current;
    if (element)
      element.scrollTo({
        left: ((index + pageCount) % pageCount) * element.clientWidth,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
  };

  const card = (article: (typeof articles)[number]) => (
    <Link
      className="home-guide-card"
      to={`/news/${article.slug}`}
      key={article.slug}
    >
      <img src={articleImage(article.slug)} alt="" loading="lazy" />
      <div className="home-guide-body">
        <h3>{article.title}</h3>
        <p>{article.summary}</p>
        <span>
          Đọc hướng dẫn <ArrowRight size={16} />
        </span>
      </div>
    </Link>
  );

  return (
    <section className="home-guides" aria-label="Cẩm nang cho chuyến đi">
      <div className="home-guides-heading">
        <h2>Cẩm nang cho chuyến đi</h2>
        <div className="home-guides-controls">
          <Link to="/news">
            Xem tất cả <ArrowRight size={16} />
          </Link>
          {!compact && (
            <>
              <button
                type="button"
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? "Tiếp tục chạy cẩm nang" : "Tạm dừng cẩm nang"}
              >
                {paused ? <Play size={17} /> : <Pause size={17} />}
              </button>
              <button
                type="button"
                onClick={() => goTo(page - 1)}
                aria-label="Cẩm nang trước"
              >
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                onClick={() => goTo(page + 1)}
                aria-label="Cẩm nang tiếp"
              >
                <ChevronRight size={20} />
              </button>
            </>
          )}
        </div>
      </div>
      {compact ? (
        <div className="home-guides-strip">{articles.map(card)}</div>
      ) : (
        <div
          className="home-guides-viewport"
          ref={viewport}
          onMouseEnter={() => setInteracting(true)}
          onMouseLeave={() => setInteracting(false)}
          onTouchStart={() => setInteracting(true)}
          onTouchEnd={() => setInteracting(false)}
          onTouchCancel={() => setInteracting(false)}
          onFocusCapture={() => setInteracting(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              setInteracting(false);
          }}
          onScroll={() => {
            const element = viewport.current;
            if (element?.clientWidth)
              setPage(Math.round(element.scrollLeft / element.clientWidth));
          }}
        >
          {pages.map((items, index) => (
            <div
              className="home-guides-page"
              key={`${visible}-${index}`}
              role="group"
              aria-label={`Nhóm bài viết ${index + 1} trên ${pageCount}`}
            >
              {items.map(card)}
            </div>
          ))}
        </div>
      )}
      {!compact && (
        <div className="home-guides-pagination" aria-label="Chọn nhóm cẩm nang">
          {pages.map((_, index) => (
            <button
              key={index}
              type="button"
              className={index === page ? "is-active" : ""}
              aria-label={`Nhóm cẩm nang ${index + 1}`}
              aria-current={index === page ? "true" : undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
