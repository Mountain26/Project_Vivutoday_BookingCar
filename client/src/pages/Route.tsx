import "../styles/Route.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useEffect, useState } from "react";
import axios from "axios";

type RouteItem = {
  id: number;
  departure: string;
  arrival: string;
  distance: number;
  estimated_time: number; // in hours
  image?: string;
};

export default function RoutePage() {
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetchPage = async () => {
      const url = `http://localhost:8080/routes?_page=${page}&_limit=${PAGE_SIZE}`;
      try {
        const res = await axios.get<RouteItem[]>(url);
        const totalHeader = (res.headers &&
          (res.headers["x-total-count"] || res.headers["X-Total-Count"])) as
          | string
          | undefined;
        if (totalHeader) {
          const t = Math.max(1, Math.ceil(Number(totalHeader) / PAGE_SIZE));
          setTotalPages(t);
          const data = res.data as RouteItem[];
          setRoutes(data || []);
        } else {
          const allRes = await axios.get<RouteItem[]>(
            "http://localhost:8080/routes"
          );
          const allData = allRes.data as RouteItem[];
          const total = allData.length;
          const t = Math.max(1, Math.ceil(total / PAGE_SIZE));
          setTotalPages(t);
          const slice = allData.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
          setRoutes(slice || []);
        }
      } catch (err) {
        console.error("Failed to load routes", err);
        setRoutes([]);
      } finally {
        setLoading(false);
      }
    };

    fetchPage();
  }, [page]);

  const defaultImage = "/assets/img/Station/placeholder.png";

  return (
    <div>
      <Header />
      <div className="container py-5">
        <div className="d-flex justify-content-center my-4">
          <div className="title-with-line d-flex align-items-center">
            <div className="yellow-line-vertical"></div>
            <h1 className="fw-bold m-0 ms-3 title-text">TUYẾN ĐƯỜNG</h1>
          </div>
        </div>

        {loading ? (
          <p>Đang tải danh sách tuyến đường...</p>
        ) : (
          <>
            <div className="row g-4">
              {routes.map((r) => (
                <div key={r.id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                  <div className="card h-100 shadow-sm station-card">
                    <img
                      src={r.image || defaultImage}
                      alt={`${r.departure} - ${r.arrival}`}
                      className="card-img-top"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          defaultImage;
                      }}
                    />
                    <div className="card-body">
                      <h5 className="card-title fw-semibold">
                        Đặt vé xe tuyến {r.departure} đi {r.arrival}
                      </h5>
                      <p className="card-text text-muted">
                        Bạn đang tìm kiếm một chuyến xe chất lượng cao từ
                        {r.departure} đến {r.arrival}...
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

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

        <p className=" text-muted mt-4 mx-auto" style={{ maxWidth: "700px" }}>
          Danh sách các tuyến đường mẫu. Ảnh hiển thị mặc định nếu không có dữ
          liệu ảnh.
        </p>
      </div>
      <Footer />
    </div>
  );
}
