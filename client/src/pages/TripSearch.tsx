import LoadingState from "../components/LoadingState";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { API_BASE_URL } from "../api/config";
import styles from "../styles/Ticket.module.css";
import logo from "../assets/img/goviet-logo.webp";

type Station = {
  id: string;
  stations_name: string;
  location: string;
  status?: string;
};
type Company = { id: string; name: string; image?: string; status?: string };
type Vehicle = {
  id: string;
  name: string;
  plate: string;
  vip?: boolean;
  status?: string;
};
type Route = {
  id: string;
  name: string;
  fromStationId: string;
  toStationId: string;
  estimatedTime?: string;
  status?: string;
};
type Schedule = {
  id: string;
  routeId: string;
  companyId: string;
  vehicleId: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  standardPrice: number;
  vipPrice?: number;
  status?: string;
};
type SeatMap = {
  scheduleId: string;
  availableSeats: number;
};
type Data = {
  stations: Station[];
  companies: Company[];
  vehicles: Vehicle[];
  routes: Route[];
  schedules: Schedule[];
  seatMaps: SeatMap[];
};
const active = (record: { status?: string } | undefined) =>
  !!record && (!record.status || record.status === "active");
export default function TripSearch() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [from, setFrom] = useState(() => params.get("from") || "");
  const [to, setTo] = useState(() => params.get("to") || "");
  const [date, setDate] = useState(() => params.get("date") || "");
  const [company, setCompany] = useState("");
  const [vip, setVip] = useState(() => params.get("vip") === "true");
  const [sort, setSort] = useState("time");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(true);
  const [retry, setRetry] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const controller = new AbortController();
    const get = <T,>(resource: string) =>
      axios
        .get<T[]>(`${API_BASE_URL}/${resource}`, { signal: controller.signal })
        .then((r) => r.data);
    Promise.all([
      get<Station>("stations"),
      get<Company>("companies"),
      get<Vehicle>("vehicles"),
      get<Route>("routes"),
      get<Schedule>("schedules"),
      get<SeatMap>("seat-availability"),
    ])
      .then(([stations, companies, vehicles, routes, schedules, seatMaps]) => {
        setData({ stations, companies, vehicles, routes, schedules, seatMaps });
        setError("");
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Không tải được lịch chạy. Vui lòng kiểm tra kết nối và thử lại.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    const timer = window.setInterval(() => {
      setNow(Date.now());
      get<SeatMap>("seat-availability")
        .then((seatMaps) =>
          setData((current) => (current ? { ...current, seatMaps } : current)),
        )
        .catch(() => {
          /* Retry on the next refresh. */
        });
    }, 5000);
    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [retry]);
  const cities = [
    ...new Set(
      (data?.stations || [])
        .filter(active)
        .map((s) => s.location)
        .filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b, "vi"));
  const trips = useMemo(() => {
    if (!data) return [];
    return data.schedules
      .flatMap((schedule) => {
        const route = data.routes.find(
          (r) => String(r.id) === String(schedule.routeId),
        );
        const carrier = data.companies.find(
          (c) => String(c.id) === String(schedule.companyId),
        );
        const vehicle = data.vehicles.find(
          (v) => String(v.id) === String(schedule.vehicleId),
        );
        const departure = data.stations.find(
          (s) => String(s.id) === String(route?.fromStationId),
        );
        const arrival = data.stations.find(
          (s) => String(s.id) === String(route?.toStationId),
        );
        const map = data.seatMaps.find(
          (m) => String(m.scheduleId) === String(schedule.id),
        );
        if (
          !active(schedule) ||
          !active(route) ||
          !active(carrier) ||
          !active(vehicle) ||
          !departure ||
          !arrival ||
          !carrier ||
          !vehicle ||
          !route
        )
          return [];
        if (
          Date.parse(`${schedule.date}T${schedule.departureTime}:00+07:00`) <=
            now ||
          !Number.isFinite(schedule.standardPrice) ||
          schedule.standardPrice <= 0
        )
          return [];
        if (
          (from && departure.location !== from) ||
          (to && arrival.location !== to) ||
          (date && schedule.date !== date) ||
          (company && String(carrier.id) !== company) ||
          (vip && !vehicle.vip)
        )
          return [];
        return [
          {
            schedule,
            route,
            carrier,
            vehicle,
            departure,
            arrival,
            availableSeats: map?.availableSeats ?? 0,
          },
        ];
      })
      .sort((a, b) =>
        sort === "price-asc"
          ? a.schedule.standardPrice - b.schedule.standardPrice
          : sort === "price-desc"
            ? b.schedule.standardPrice - a.schedule.standardPrice
            : `${a.schedule.date} ${a.schedule.departureTime}`.localeCompare(
                `${b.schedule.date} ${b.schedule.departureTime}`,
              ),
      );
  }, [data, from, to, date, company, vip, sort, now]);
  const pagination = usePagination(trips, 10, JSON.stringify([from, to, date, company, vip, sort]));
  return (
    <>
      <Header />
      <main className={styles.wrapper}>
        <h1 className={styles.title}>
          {from && to ? `${from} đến ${to}` : "Tìm chuyến xe phù hợp"}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (from && from === to) {
              setFormError("Điểm đi và điểm đến phải khác nhau.");
              return;
            }
            setFormError("");
            pagination.onPageChange(1);
            setParams({
              ...(from ? { from } : {}),
              ...(to ? { to } : {}),
              ...(date ? { date } : {}),
            });
          }}
        >
          <div className={styles.cardRow}>
            <label className={styles.card}>
              Điểm khởi hành
              <select
                className={styles.cardSelect}
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  pagination.onPageChange(1);
                }}
              >
                <option value="">Tất cả điểm đi</option>
                {cities.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            </label>
            <label className={styles.card}>
              Điểm đến
              <select
                className={styles.cardSelect}
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  pagination.onPageChange(1);
                }}
              >
                <option value="">Tất cả điểm đến</option>
                {cities.map((city) => (
                  <option key={city}>{city}</option>
                ))}
              </select>
            </label>
            <label className={styles.card}>
              Ngày đi
              <input
                className={styles.cardSelect}
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  pagination.onPageChange(1);
                }}
              />
            </label>
            <button className={styles.bookButton} type="submit">
              Tìm chuyến
            </button>
          </div>
          {formError && <p role="alert">{formError}</p>}
        </form>
        <div className={styles.resultsLayout}>
          <aside className={styles.filters}>
            <h2>Bộ lọc</h2>
            <label>
              Nhà xe
              <select
                className={styles.textInput}
                value={company}
                onChange={(e) => {
                  setCompany(e.target.value);
                  pagination.onPageChange(1);
                }}
              >
                <option value="">Tất cả nhà xe</option>
                {data?.companies.filter(active).map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={vip}
                onChange={(e) => {
                  setVip(e.target.checked);
                  pagination.onPageChange(1);
                }}
              />
              Xe VIP
            </label>
            <label>
              Sắp xếp
              <select
                className={styles.textInput}
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  pagination.onPageChange(1);
                }}
              >
                <option value="time">Khởi hành sớm nhất</option>
                <option value="price-asc">Giá tăng dần</option>
                <option value="price-desc">Giá giảm dần</option>
              </select>
            </label>
            <button
              className={styles.clearBtn}
              onClick={() => {
                setCompany("");
                setVip(false);
                setSort("time");
                pagination.onPageChange(1);
              }}
            >
              Xóa bộ lọc
            </button>
          </aside>
          <section className={styles.results} aria-label="Kết quả tìm chuyến">
            {loading ? (
              <LoadingState variant="rows" label="Đang tải lịch chạy…" />
            ) : error ? (
              <div role="alert">
                <p>{error}</p>
                <button
                  onClick={() => {
                    setLoading(true);
                    setRetry((v) => v + 1);
                  }}
                >
                  Thử lại
                </button>
              </div>
            ) : (
              <>
                <p>{trips.length} chuyến phù hợp</p>
                {!trips.length && (
                  <div className={styles.emptyState}>
                    <h2>Chưa có chuyến phù hợp</h2>
                    <p>
                      Thử đổi ngày đi hoặc điểm đón/trả. Hệ thống chỉ hiển thị
                      lịch chạy sắp khởi hành.
                    </p>
                    <Link to="/routes">Xem các tuyến đường</Link>
                  </div>
                )}
                {pagination.items.map(
                    ({
                      schedule,
                      route,
                      carrier,
                      vehicle,
                      departure,
                      arrival,
                      availableSeats,
                    }) => (
                      <article key={schedule.id} className={styles.tripCard}>
                        <div className={styles.ticketImage}>
                          <img
                            src={
                              carrier.image?.startsWith("http")
                                ? carrier.image
                                : logo
                            }
                            alt={carrier.name}
                            onError={(e) => {
                              e.currentTarget.src = logo;
                              e.currentTarget.onerror = null;
                            }}
                          />
                        </div>
                        <div className={styles.ticketDetails}>
                          <h2 className={styles.ticketName}>{carrier.name}</h2>
                          <p>
                            {vehicle.name} · {vehicle.plate}
                          </p>
                          <div className={styles.journeyInfo}>
                            <strong className={styles.time}>
                              {schedule.departureTime}
                            </strong>
                            <span>
                              {route.estimatedTime || "Theo lịch nhà xe"}
                            </span>
                            <strong className={styles.time}>
                              {schedule.arrivalTime}
                            </strong>
                          </div>
                          <div className={styles.stations}>
                            <span>{departure.stations_name}</span>
                            <span>→</span>
                            <span>{arrival.stations_name}</span>
                          </div>
                          <p>Ngày khởi hành: {schedule.date}</p>
                          <details>
                            <summary>Thông tin chuyến và đổi trả</summary>
                            <p>
                              {route.name}. Điểm đón/trả cụ thể được xác nhận ở
                              bước chọn ghế.
                            </p>
                            <Link to="/policies/doi-tra-hoan-tien">
                              Xem hướng dẫn đổi, hủy và hoàn tiền
                            </Link>
                          </details>
                        </div>
                        <div className={styles.priceSection}>
                          <p>
                            Từ{" "}
                            <strong className={styles.price}>
                              {schedule.standardPrice.toLocaleString("vi-VN")} đ
                            </strong>
                          </p>
                          <p>{availableSeats} ghế trống</p>
                          <button
                            className={styles.bookButton}
                            disabled={!availableSeats}
                            onClick={() =>
                              navigate("/seat-selection", {
                                state: { scheduleId: String(schedule.id) },
                              })
                            }
                          >
                            Chọn xe
                          </button>
                        </div>
                      </article>
                    ),
                  )}
                <Pagination {...pagination} label="chuyến xe" />
              </>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
