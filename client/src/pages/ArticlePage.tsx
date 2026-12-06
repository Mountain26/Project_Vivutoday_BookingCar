import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Clock3, ChevronRight } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { articles, policies } from "../data/articles";
import { articleImage } from "../data/articleVisuals";
import "../styles/Content.css";
export default function ArticlePage({ policy = false }: { policy?: boolean }) {
  const { slug } = useParams();
  const collection = policy ? policies : articles;
  const pagination = usePagination(collection, policy ? 10 : 6, `${policy}:${slug || "index"}`);
  const article = collection.find((item) => item.slug === slug);
  const base = policy ? "/policies" : "/news";
  const related = collection.filter((item) => item.slug !== slug).slice(0, 3);
  return (
    <>
      <Header />
      <main className={`content-page story-page ${!slug ? "story-index" : ""}`}>
        <nav className="story-breadcrumb" aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link>
          <ChevronRight size={14} />
          <Link to={base}>{policy ? "Hỗ trợ" : "Cẩm nang chuyến đi"}</Link>
          {article && (
            <>
              <ChevronRight size={14} />
              <span>{article.title}</span>
            </>
          )}
        </nav>
        {!slug ? (
          <>
            <div className="story-index-heading">
              <div>
                <h1>
                  {policy ? "Thông tin hỗ trợ" : "Cẩm nang cho mỗi hành trình"}
                </h1>
                <p>
                  Lên kế hoạch dễ hơn với kinh nghiệm đi xe, hướng dẫn đặt vé và
                  thông tin điểm đến.
                </p>
              </div>
              <Link className="story-text-link" to="/ticket">
                Tìm chuyến xe <ArrowRight size={17} />
              </Link>
            </div>
            <div className={`story-feed ${policy ? "" : "story-card-feed paginated-card-grid"}`}>
              {pagination.items.map((item) => (
                <article
                  key={item.slug}
                  className={`story-feed-item ${policy ? "story-policy-item" : ""}`}
                >
                  {!policy && (
                    <Link
                      to={`${base}/${item.slug}`}
                      tabIndex={-1}
                      aria-hidden="true"
                    >
                      <img
                        src={articleImage(item.slug)}
                        alt=""
                        loading="lazy"
                      />
                    </Link>
                  )}
                  <div>
                    <h2>
                      <Link to={`${base}/${item.slug}`}>{item.title}</Link>
                    </h2>
                    <p>{item.summary}</p>
                    <Link
                      className="story-text-link"
                      to={`${base}/${item.slug}`}
                    >
                      {policy ? "Xem chính sách" : "Đọc bài viết"}
                      <ArrowRight size={15} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
            <Pagination {...pagination} label={policy ? "chính sách" : "bài viết"} />
          </>
        ) : article ? (
          <>
            <div className="story-layout">
              <article className="story-body">
                <header className="story-header">
                  <h1>{article.title}</h1>
                  <div className="story-meta">
                    <span>
                      GoViet ·{" "}
                      {policy ? "Thông tin hỗ trợ" : "Cẩm nang hành trình"}
                    </span>
                    <span>
                      <Clock3 size={15} />
                      {Math.max(
                        2,
                        Math.ceil(
                          article.sections
                            .map((section) => section.text)
                            .join(" ")
                            .split(/\s+/).length / 170,
                        ),
                      )}{" "}
                      phút đọc
                    </span>
                  </div>
                  <p className="content-intro">{article.summary}</p>
                </header>
                <details className="story-mobile-toc">
                  <summary>Trong bài viết</summary>
                  <nav aria-label="Mục lục bài viết trên điện thoại">
                    {article.sections.map((section, index) => (
                      <a key={section.title} href={`#muc-${index + 1}`}>
                        {section.title}
                      </a>
                    ))}
                  </nav>
                </details>
                {!policy && (
                  <figure className="story-figure">
                    <img src={articleImage(article.slug)} alt={article.title} />
                  </figure>
                )}
                {article.sections.map((section, index) => (
                  <section
                    className="story-section"
                    id={`muc-${index + 1}`}
                    key={section.title}
                  >
                    <h2>{section.title}</h2>
                    <p>{section.text}</p>
                  </section>
                ))}
                <div className="story-end">
                  <h2>Sẵn sàng cho chuyến đi tiếp theo?</h2>
                  <p>
                    Chọn điểm đi, điểm đến và ngày khởi hành để xem lịch chạy
                    đang có trên hệ thống.
                  </p>
                  <Link className="story-primary-link" to="/ticket">
                    Tìm chuyến xe <ArrowRight size={17} />
                  </Link>
                </div>
              </article>
              <aside className="story-aside">
                <div className="story-toc">
                  <h2>Trong bài viết</h2>
                  <nav aria-label="Mục lục bài viết">
                    {article.sections.map((section, index) => (
                      <a key={section.title} href={`#muc-${index + 1}`}>
                        {section.title}
                      </a>
                    ))}
                  </nav>
                  <div className="story-toc-help">
                    <h3>Hành trình rõ ràng hơn</h3>
                    <p>Kiểm tra điểm đón, giờ đi và giá ghế trước khi đặt.</p>
                    <Link to="/check-ticket">
                      Tra cứu vé đã đặt <ArrowRight size={15} />
                    </Link>
                    <Link to="/contact">
                      Liên hệ hỗ trợ <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              </aside>
            </div>
            <section className="story-related">
              <div className="story-related-heading">
                <h2>
                  {policy ? "Thông tin liên quan" : "Có thể bạn muốn đọc"}
                </h2>
                <Link to={base}>
                  Xem tất cả <ArrowRight size={16} />
                </Link>
              </div>
              <div>
                {related.map((item) => (
                  <article key={item.slug}>
                    {!policy && (
                      <Link to={`${base}/${item.slug}`}>
                        <img
                          src={articleImage(item.slug)}
                          alt=""
                          loading="lazy"
                        />
                      </Link>
                    )}
                    <h3>
                      <Link to={`${base}/${item.slug}`}>{item.title}</Link>
                    </h3>
                    <p>{item.summary}</p>
                  </article>
                ))}
              </div>
            </section>
          </>
        ) : (
          <>
            <h1>Không tìm thấy bài viết</h1>
            <p>Đường dẫn có thể đã thay đổi.</p>
            <Link to={base}>Xem các bài viết khác</Link>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
