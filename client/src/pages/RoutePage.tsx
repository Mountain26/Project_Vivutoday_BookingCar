import "../styles/RoutePage.css";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useEffect, useState } from "react";
import axios from "axios";

type RouteItem = {
  id: string;
  departure: string;
  arrival: string;
  distance: number;
  estimatedTime: string;
  image?: string;
};

export default function RoutePage() {
  const navigate = useNavigate();
  const [routes, setRoutes] = useState<RouteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetchPage = async () => {
      try {
        const routesUrl = `http://localhost:8080/routes?_page=${page}&_limit=${PAGE_SIZE}`;
        const [routesRes, stationsRes] = await Promise.all([
          axios.get<any[]>(routesUrl),
          axios.get<any[]>("http://localhost:8080/stations"),
        ]);

        const totalHeader = (routesRes.headers &&
          (routesRes.headers["x-total-count"] ||
            routesRes.headers["X-Total-Count"])) as string | undefined;

        const stations = stationsRes.data as any[];
        const stationById = new Map<string, any>();
        stations.forEach((s) => stationById.set(String(s.id), s));

        const mapRoute = (r: any): RouteItem => {
          const from = stationById.get(String(r.fromStationId));
          const to = stationById.get(String(r.toStationId));
          const departure =
            from?.location || from?.stations_name || r.fromStation || "";
          const arrival =
            to?.location || to?.stations_name || r.toStation || "";
          return {
            id: String(r.id),
            departure,
            arrival,
            distance: Number(r.distance ?? 0),
            estimatedTime: r.estimatedTime || "",
            image: r.image || undefined,
          };
        };

        if (totalHeader) {
          const t = Math.max(1, Math.ceil(Number(totalHeader) / PAGE_SIZE));
          setTotalPages(t);
          const dataRaw = routesRes.data as any[];
          setRoutes((dataRaw || []).map(mapRoute));
        } else {
          const allRes = await axios.get<any[]>("http://localhost:8080/routes");
          const allDataRaw = allRes.data as any[];
          const total = allDataRaw.length;
          const t = Math.max(1, Math.ceil(total / PAGE_SIZE));
          setTotalPages(t);
          const slice = allDataRaw.map(mapRoute).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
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
      <div className="container">
        <div className="d-flex justify-content-center my-4">
          <div className="title-with-line d-flex align-items-center">
            <div className="yellow-line-vertical"></div>
            <h3 className="fw-bold m-0 ms-3 title-text">TUYẾN ĐƯỜNG</h3>
          </div>
        </div>

        {loading ? (
          <p>Đang tải danh sách tuyến đường...</p>
        ) : (
          <>
            <div className="row g-4">
              {routes.map((r) => (
                <div key={r.id} className="col-12 col-sm-6 col-md-4 col-lg-3">
                  <div
                    className="card h-100 shadow-sm station-card"
                    role="button"
                    tabIndex={0}
                    aria-label={`Xem chi tiết tuyến ${r.departure} đến ${r.arrival}`}
                    onClick={() => navigate(`/post-route/${r.id}`)}
                    onKeyDown={(e) => {
                      if (
                        e.key === "Enter" ||
                        e.key === " " ||
                        e.key === "Spacebar"
                      ) {
                        navigate(`/post-route/${r.id}`);
                      }
                    }}
                  >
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

        <p
          className=" text-muted mt-4 mx-auto"
          style={{ maxWidth: "700px", textAlign: "center" }}
        >
          Danh sách các tuyến đường mẫu. Ảnh hiển thị mặc định nếu không có dữ
          liệu ảnh.
        </p>
      </div>
      <Footer />
    </div>
  );
}
