import LoadingState from "../components/LoadingState";
import Pagination from "../components/Pagination";
import logo from "../assets/img/goviet-logo.webp";
import { API_BASE_URL } from "../api/config";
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
  const PAGE_SIZE = 6;
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const fetchPage = async () => {
      setLoading(true);
      const url = `${API_BASE_URL}/stations?_page=${page}&_limit=${PAGE_SIZE}`;
      try {
        const res = await axios.get<Station[]>(url, { signal: controller.signal });
        const totalHeader = (res.headers &&
          (res.headers["x-total-count"] || res.headers["X-Total-Count"])) as
          | string
          | undefined;
        if (totalHeader) {
          setTotal(Number(totalHeader));
          const t = Math.max(1, Math.ceil(Number(totalHeader) / PAGE_SIZE));
          setPage(current => Math.min(current, t));
          const data = res.data as Station[];
          setStations(data || []);
        } else {
          // fallback: get full list and compute
          const allRes = await axios.get<Station[]>(
            `${API_BASE_URL}/stations`, { signal: controller.signal }
          );
          const allData = allRes.data as Station[];
          const total = allData.length;
          setTotal(total);
          const t = Math.max(1, Math.ceil(total / PAGE_SIZE));
          setPage(current => Math.min(current, t));
          const slice = allData.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
          setStations(slice || []);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error("Failed to load stations", err);
        setStations([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchPage();
    return () => controller.abort();
  }, [page]);

  // Resolve image source: allow URLs (absolute/http or root-relative) or map filenames
  const resolveImage = (img?: string) => {
    const placeholder = logo;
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
      <div className="container catalog-page">
        <div className="d-flex justify-content-center my-4">
          <div className="title-with-line d-flex align-items-center">
            <div className="yellow-line-vertical"></div>
            <h2 className="fw-bold m-0 ms-3 title-text">Bến xe</h2>
          </div>
        </div>

        {loading ? (
          <LoadingState variant="cards" label="Đang tải danh sách bến xe..." />
        ) : (
          <>
            <div className="row g-4">
              {stations.map((item) => (
                <div
                  key={item.id}
                  className="col-12 col-sm-6 col-lg-4"
                >
                  <div
                    className="card h-100 shadow-sm station-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate(`/stations/${item.id}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") navigate(`/stations/${item.id}`);
                    }}
                  >
                    <img
                      src={resolveImage(item.image)}
                      alt={item.stations_name}
                      className="card-img-top"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          logo;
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
            <Pagination total={total} page={page} pageSize={PAGE_SIZE} onPageChange={setPage} label="bến xe" />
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
