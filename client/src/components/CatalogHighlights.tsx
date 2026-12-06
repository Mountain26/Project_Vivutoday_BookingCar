import { ArrowUpRight, MapPin } from "lucide-react";
import LoadingState from "./LoadingState";
import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import "../styles/global.css";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../api/config";
import styles from "../styles/FeaturedRoutes.module.css";
import logo from "../assets/img/goviet-logo.webp";
type Item = {
  id: string;
  name?: string;
  stations_name?: string;
  image?: string;
  price?: number;
  location?: string;
  status?: string;
};
const images = import.meta.glob("../assets/img/**/*", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
export default function CatalogHighlights({
  resource,
  title,
}: {
  resource: "routes" | "companies" | "stations";
  title: string;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      axios.get<Item[]>(`${API_BASE_URL}/${resource}`, {
        signal: controller.signal,
      }),
      resource === "routes"
        ? axios.get<
            {
              routeId: string;
              date: string;
              departureTime: string;
              standardPrice: number;
              status?: string;
            }[]
          >(`${API_BASE_URL}/schedules`, { signal: controller.signal })
        : Promise.resolve({ data: [] }),
    ])
      .then(([{ data }, schedules]) =>
        setItems(
          data
            .filter((item) => !item.status || item.status === "active")
            .sort((a, b) => Number(Boolean(b.image)) - Number(Boolean(a.image)))
            .map((item) => {
              if (resource !== "routes") return item;
              const prices = schedules.data
                .filter(
                  (s) =>
                    String(s.routeId) === String(item.id) &&
                    (!s.status || s.status === "active") &&
                    Date.parse(`${s.date}T${s.departureTime}:00+07:00`) >
                      Date.now(),
                )
                .map((s) => s.standardPrice)
                .filter((price) => Number.isFinite(price) && price > 0);
              return {
                ...item,
                price: prices.length ? Math.min(...prices) : undefined,
              };
            }),
        ),
      )
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Chưa tải được danh sách. Vui lòng thử lại sau.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [resource]);
  const pagination = usePagination(items, 6, resource);
  const base =
    resource === "routes"
      ? "/post-route"
      : resource === "companies"
        ? "/companies"
        : "/stations";
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitleWrap}>
          <h2 className={styles.sectionTitle}>{title}</h2>
        </div>
        <Link
          to={
            resource === "routes"
              ? "/routes"
              : resource === "companies"
                ? "/information"
                : "/station"
          }
        >
          Xem tất cả
        </Link>
      </div>
      {loading && (
        <div className="catalog-status"><LoadingState variant="cards" label="Đang tải thông tin hành trình…" /></div>
      )}
      {error && (
        <p className="catalog-status" role="status">
          {error}
        </p>
      )}
      <div className="catalog-highlights paginated-card-grid">
        {pagination.items.map((item) => {
          const name = item.name || item.stations_name || "Xem chi tiết";
          const image =
            item.image &&
            (/^https?:\/\//.test(item.image) || item.image.startsWith("/")
              ? item.image
              : Object.entries(images).find(([path]) =>
                  path.endsWith(`/${item.image}`),
                )?.[1]);
          return (
            <Link
              key={item.id}
              to={`${base}/${item.id}`}
              className={styles.card}
              style={{ textDecoration: "none", color: "inherit" }}
            >
              <div className={styles.cardImage}>
                <img
                  src={image || logo}
                  style={{
                    objectFit: image ? "cover" : "contain",
                    padding: image ? 0 : 24,
                  }}
                  alt={name}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.src = logo;
                    e.currentTarget.onerror = null;
                  }}
                />
              </div>
              <div className={styles.cardBody}>
                <h3 className={styles.route}>{name}</h3>
                {resource === "routes" && item.price != null && (
                  <p className={styles.price}>Từ <strong>{item.price.toLocaleString("vi-VN")} đ</strong></p>
                )}
                {item.location && <p className={styles.location}><MapPin size={15} aria-hidden="true"/>{item.location}</p>}
                <span className={styles.cardLink}>Xem chi tiết <ArrowUpRight size={17} aria-hidden="true"/></span>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="catalog-pagination"><Pagination {...pagination} label={title} /></div>
      {!loading && !items.length && !error && (
        <p>Chưa có thông tin được cập nhật.</p>
      )}
    </section>
  );
}
