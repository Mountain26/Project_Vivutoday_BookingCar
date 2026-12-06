import LoadingState from "../components/LoadingState";
import Pagination from "../components/Pagination";
import type { Station, Route as RouteRecord } from "../types/catalog";
import logo from "../assets/img/goviet-logo.webp";
import { API_BASE_URL } from "../api/config";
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
  const PAGE_SIZE = 6;
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const fetchPage = async () => {
      setLoading(true);
      try {
        const routesUrl = `${API_BASE_URL}/routes?_page=${page}&_limit=${PAGE_SIZE}`;
        const [routesRes, stationsRes] = await Promise.all([
          axios.get<RouteRecord[]>(routesUrl, { signal: controller.signal }),
          axios.get<Station[]>(`${API_BASE_URL}/stations`, { signal: controller.signal }),
        ]);

        const totalHeader = (routesRes.headers &&
          (routesRes.headers["x-total-count"] ||
            routesRes.headers["X-Total-Count"])) as string | undefined;

        const stations = stationsRes.data;
        const stationById = new Map<string, Station>();
        stations.forEach((s) => stationById.set(String(s.id), s));

        const mapRoute = (r: RouteRecord): RouteItem => {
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
          setTotal(Number(totalHeader));
          const t = Math.max(1, Math.ceil(Number(totalHeader) / PAGE_SIZE));
          setPage(current => Math.min(current, t));
          const dataRaw = routesRes.data;
          setRoutes((dataRaw || []).map(mapRoute));
        } else {
          const allRes = await axios.get<RouteRecord[]>(`${API_BASE_URL}/routes`, { signal: controller.signal });
          const allDataRaw = allRes.data;
          const total = allDataRaw.length;
          setTotal(total);
          const t = Math.max(1, Math.ceil(total / PAGE_SIZE));
          setPage(current => Math.min(current, t));
          const slice = allDataRaw.map(mapRoute).slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
          setRoutes(slice || []);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Failed to load routes", err);
        setRoutes([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchPage();
    return () => controller.abort();
  }, [page]);

  const defaultImage = logo;

  return (
    <div>
      <Header />
      <div className="container catalog-page">
        <div className="d-flex justify-content-center my-4">
          <div className="title-with-line d-flex align-items-center">
            <div className="yellow-line-vertical"></div>
            <h3 className="fw-bold m-0 ms-3 title-text">Tuyến đường</h3>
          </div>
        </div>

        {loading ? (
          <LoadingState variant="cards" label="Đang tải danh sách tuyến đường..." />
        ) : (
          <>
            <div className="row g-4">
              {routes.map((r) => (
                <div key={r.id} className="col-12 col-sm-6 col-lg-4">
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

            <Pagination total={total} page={page} pageSize={PAGE_SIZE} onPageChange={setPage} label="tuyến đường" />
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
