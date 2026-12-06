import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, CalendarDays, Search } from "lucide-react";
import { apiFetch } from "../api/http";
import { API_BASE_URL } from "../api/config";
import styles from "../styles/HeroSearch.module.css";
import heroImage from "../assets/img/goviet-banner.png";
export default function HeroSearch() {
  const navigate = useNavigate();
  const [locations, setLocations] = useState<{
    departures: string[];
    destinations: string[];
  }>({ departures: [], destinations: [] });
  const [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [date, setDate] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    apiFetch(`${API_BASE_URL}/locations`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Không tải được điểm đi/đến");
        return response.json();
      })
      .then(setLocations)
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Chưa tải được điểm đi và điểm đến. Bạn có thể mở trang tìm chuyến để thử lại.",
          );
      });
    return () => controller.abort();
  }, []);
  return (
    <section className={styles.hero} aria-label="Tìm vé xe GoViet">
      <div className={styles.bannerTop}>
        <img
          className={styles.bannerImage}
          src={heroImage}
          alt="GoViet – Hệ thống đặt vé xe toàn quốc"
          width="2172"
          height="724"
        />
        <form
          className={styles.floatingBox}
          onSubmit={(event) => {
            event.preventDefault();
            if (!from || !to) {
              setError("Chọn điểm khởi hành và điểm đến để tìm chuyến.");
              return;
            }
            if (from === to) {
              setError("Điểm đi và điểm đến phải khác nhau.");
              return;
            }
            navigate(
              `/ticket?${new URLSearchParams({ from, to, ...(date ? { date } : {}) })}`,
            );
          }}
        >
          <div className={styles.searchGrid}>
            <label className={styles.field}>
              <MapPin size={21} aria-hidden="true" />
              <span>
                <span className={styles.fieldLabel}>Điểm khởi hành</span>
                <select
                  value={from}
                  onChange={(event) => {
                    setFrom(event.target.value);
                    setError("");
                  }}
                  aria-label="Điểm khởi hành"
                >
                  <option value="">Chọn điểm khởi hành</option>
                  {locations.departures.map((city) => (
                    <option key={city}>{city}</option>
                  ))}
                </select>
              </span>
            </label>
            <label className={styles.field}>
              <MapPin size={21} aria-hidden="true" />
              <span>
                <span className={styles.fieldLabel}>Điểm đến</span>
                <select
                  value={to}
                  onChange={(event) => {
                    setTo(event.target.value);
                    setError("");
                  }}
                  aria-label="Điểm đến"
                >
                  <option value="">Chọn điểm đến</option>
                  {locations.destinations.map((city) => (
                    <option key={city}>{city}</option>
                  ))}
                </select>
              </span>
            </label>
            <label className={styles.field}>
              <CalendarDays size={21} aria-hidden="true" />
              <span>
                <span className={styles.fieldLabel}>Ngày khởi hành</span>
                <input
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  aria-label="Ngày khởi hành"
                />
              </span>
            </label>
            <button type="submit" className={styles.searchButton}>
              <Search size={21} aria-hidden="true" />
              TÌM CHUYẾN XE
            </button>
          </div>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
