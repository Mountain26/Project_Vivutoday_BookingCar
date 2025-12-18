import "../styles/Station.css";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useEffect, useState } from "react";
import axios from "axios";

type Station = {
  id: number;
  stations_name: string;
  image: string;
  wallpaper?: string;
  descriptions?: string;
  location?: string;
  created_at?: string;
  updated_at?: string;
};

// Use Vite's import.meta.glob to load images that exist under src/assets/img/Station
const modules = import.meta.glob("../assets/img/Station/*", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
const availableImages: Record<string, string> = {};
Object.keys(modules).forEach((p) => {
  const parts = p.split("/");
  const filename = parts[parts.length - 1];
  availableImages[filename] = modules[p];
});

export default function BenXeContent() {
  const navigate = useNavigate();
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetchPage = async () => {
      const url = `http://localhost:8080/stations?_page=${page}&_limit=${PAGE_SIZE}`;
      try {
        const res = await axios.get<Station[]>(url);
        const totalHeader = (res.headers &&
          (res.headers["x-total-count"] || res.headers["X-Total-Count"])) as
          | string
          | undefined;
        if (totalHeader) {
          const t = Math.max(1, Math.ceil(Number(totalHeader) / PAGE_SIZE));
          setTotalPages(t);
          const data = res.data as Station[];
          setStations(data || []);
        } else {
          // fallback: get full list and compute
          const allRes = await axios.get<Station[]>(
            "http://localhost:8080/stations"
          );
          const allData = allRes.data as Station[];
          const total = allData.length;
          const t = Math.max(1, Math.ceil(total / PAGE_SIZE));
          setTotalPages(t);
          const slice = allData.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
          setStations(slice || []);
        }
      } catch (err) {
        console.error("Failed to load stations", err);
        setStations([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPage();
  }, [page]);

  // Resolve image source: allow URLs (absolute/http or root-relative) or map filenames
  const resolveImage = (img?: string) => {
    const placeholder = "/assets/img/Station/placeholder.png";
    if (!img) return placeholder;
    // If it's an absolute URL or starts from root, use it directly
    if (
      img.startsWith("http://") ||
      img.startsWith("https://") ||
      img.startsWith("/")
    ) {
      return img;
    }
    // Otherwise treat it as a filename key into the availableImages map
    return availableImages[img] || placeholder;
  };

  return (
    <div>
      <Header />
      <div className="container">
        <div className="d-flex justify-content-center my-4">
          <div className="title-with-line d-flex align-items-center">
            <div className="yellow-line-vertical"></div>
            <h2 className="fw-bold m-0 ms-3 title-text">BẾN XE</h2>
          </div>
        </div>

        {loading ? (
          <p>Đang tải danh sách bến xe...</p>
        ) : (
          <>
            <div className="row g-4">
              {stations.map((item) => (
                <div
                  key={item.id}
                  className="col-12 col-sm-6 col-md-4 col-lg-3"
                >
                  <div
                    className="card h-100 shadow-sm station-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate("/post")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") navigate("/post");
                    }}
                  >
                    <img
                      src={resolveImage(item.image)}
                      alt={item.stations_name}
                      className="card-img-top"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          "/assets/img/Station/placeholder.png";
                      }}
                    />
                    <div className="card-body">
                      <h5 className="card-title fw-semibold">
                        {item.stations_name}
                      </h5>
                      <p className="card-text text-muted">
                        {item.descriptions}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination controls */}
            <div className="d-flex justify-content-center align-items-center gap-2 mt-4">
              <button
                className="btn rounded-circle border border-dark text-dark pagination-btn"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                ‹
              </button>

              {Array.from({ length: Math.max(1, totalPages) }).map((_, idx) => {
                const p = idx + 1;
                return (
                  <button
                    key={p}
                    className={`btn rounded-pill pagination-btn ${
                      p === page ? "active" : ""
                    }`}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                className="btn rounded-circle border border-dark text-dark pagination-btn"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                ›
              </button>
            </div>
          </>
        )}

        <p
          className=" text-muted mt-4 mx-auto"
          style={{ maxWidth: "700px", textAlign: "center" }}
        >
          Tập hợp các bến xe và thông tin chi tiết lịch trình, giờ khởi hành của
          các nhà xe có tại bến.
        </p>
      </div>
      <Footer />
    </div>
  );
}
