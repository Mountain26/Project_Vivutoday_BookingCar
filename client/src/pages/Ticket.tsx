import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import styles from "../styles/Ticket.module.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import banner from "../assets/img/vivu-phone-banner.png.png";
import { API_BASE_URL } from "../api/config";

function Ticket() {
  const navigate = useNavigate();
  const location = useLocation();
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [date, setDate] = useState<string>("");
  const [sortTime, setSortTime] = useState<string>("Giờ đi");
  const [sortPrice, setSortPrice] = useState<string>("Mức giá");
  const [expandedTrip, setExpandedTrip] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<string>("image");
  const [brandFilter, setBrandFilter] = useState<string>("");
  const [vipOnly, setVipOnly] = useState<boolean>(false);
  const [discountOnly, setDiscountOnly] = useState<boolean>(false);
  const [timeRange, setTimeRange] = useState<[number, number]>([0, 1439]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 2000000]);
  const [allTickets, setAllTickets] = useState<any[]>([]);
  const [companies, setCompanies] = useState<Record<number, any>>({});
  const [stations, setStations] = useState<Record<number, any>>({});
  const [routes, setRoutes] = useState<Record<number, any>>({});
  const [schedules, setSchedules] = useState<Record<number, any>>({});
  const [vehicles, setVehicles] = useState<Record<number, any>>({});
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const activeCities = useMemo(() => {
    const names = Object.values(stations)
      .filter((s: any) => (s?.status || "active") === "active")
      .map((s: any) => s?.location)
      .filter(Boolean) as string[];
    return Array.from(new Set(names)).sort((a, b) => a.localeCompare(b));
  }, [stations]);
  const brandOptions = useMemo(() => {
    // Only include active companies in brand filter
    const names = Object.values(companies)
      .filter((c: any) => (c?.status || "active") === "active")
      .map((c: any) => c?.name)
      .filter(Boolean) as string[];
    return Array.from(new Set(names)).sort((a, b) => a.localeCompare(b));
  }, [companies]);
  const isDefaultFilters = useMemo(() => {
    return (
      brandFilter === "" &&
      vipOnly === false &&
      discountOnly === false &&
      timeRange[0] === 0 &&
      timeRange[1] === 1439 &&
      priceRange[0] === 0 &&
      priceRange[1] === 2000000
    );
  }, [brandFilter, vipOnly, discountOnly, timeRange, priceRange]);
  const [page, setPage] = useState<number>(1);
  const pageSize = 5;

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const queryFrom = params.get("from")?.trim() ?? "";
    const queryTo = params.get("to")?.trim() ?? "";

    if (queryFrom) setFrom(queryFrom);
    if (queryTo) setTo(queryTo);
  }, [location.search]);

  useEffect(() => {
    const base = API_BASE_URL;
    Promise.all([
      axios.get(base + "/tickets"),
      axios.get(base + "/companies"),
      axios.get(base + "/stations"),
      axios.get(base + "/routes"),
      axios.get(base + "/schedules"),
      axios.get(base + "/vehicles"),
    ])
      .then(([tRes, cRes, sRes, rRes, schRes, vRes]) => {
        setAllTickets(tRes.data || []);
        const cMap: Record<number, any> = {};
        (cRes.data || []).forEach((c: any) => (cMap[c.id] = c));
        setCompanies(cMap);
        const sMap: Record<number, any> = {};
        (sRes.data || []).forEach((s: any) => (sMap[s.id] = s));
        setStations(sMap);
        const rMap: Record<number, any> = {};
        (rRes.data || []).forEach((r: any) => (rMap[r.id] = r));
        setRoutes(rMap);
        const schMap: Record<number, any> = {};
        (schRes.data || []).forEach((sc: any) => (schMap[sc.id] = sc));
        setSchedules(schMap);
        const vMap: Record<number, any> = {};
        (vRes.data || []).forEach((v: any) => (vMap[v.id] = v));
        setVehicles(vMap);
      })
      .catch(() => {
        setAllTickets([]);
      });
  }, []);

  const toggleDetails = (tripId: number) => {
    if (expandedTrip === tripId) {
      setExpandedTrip(null);
    } else {
      setExpandedTrip(tripId);
      setActiveTab("cancel");
    }
  };

  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const trips = useMemo(() => {
    const toMinutes = (hhmm?: string) => {
      if (!hhmm || typeof hhmm !== "string" || !hhmm.includes(":")) {
        return Number.NaN;
      }
      const [hStr, mStr] = hhmm.split(":");
      const h = Number(hStr);
      const m = Number(mStr);
      if (Number.isNaN(h) || Number.isNaN(m)) return Number.NaN;
      return h * 60 + m;
    };
    const normalizeBrand = (b: string) => {
      const name = (b || "").toLowerCase();
      if (name.includes("phuong huy") || name.includes("phương huy"))
        return "Phương Huy";
      if (name.includes("hoang anh") || name.includes("hoàng anh"))
        return "Hoàng Anh";
      if (name.includes("anh huy")) return "Anh Huy";
      if (name.includes("cat ba") || name.includes("cát bà"))
        return "Cát Bà Express";
      if (name.includes("bang phan") || name.includes("bằng phấn"))
        return "Bằng Phấn";
      if (name.includes("hoang long") || name.includes("hoàng long"))
        return "Hoàng Long";
      return "Khác";
    };

    // Enrich tickets with joined admin entities
    const enriched = allTickets.map((t) => {
      const company = companies[t.companyId];
      const vehicle = vehicles[t.vehicleId];
      const route = routes[t.routeId];
      const schedule = schedules[t.scheduleId];
      const fromStation = route ? stations[route.fromStationId] : undefined;
      const toStation = route ? stations[route.toStationId] : undefined;
      const departTime = schedule?.departureTime || t.departTime;
      const arriveTime = schedule?.arrivalTime || t.arriveTime;
      const brand = company?.name || t.brand;
      const vip = vehicle?.vip ?? t.vip;
      const type = vehicle?.name || t.type;
      return {
        ...t,
        brand,
        vip,
        type,
        departTime,
        arriveTime,
        departStation: fromStation?.stations_name || t.departStation,
        arriveStation: toStation?.stations_name || t.arriveStation,
        departCity: fromStation?.location || t.departCity,
        arriveCity: toStation?.location || t.arriveCity,
        name: t.name || brand + " " + (type || "Xe"),
      };
    });

    // Exclude tickets from inactive companies
    let filtered = enriched.filter((t) => {
      const c = companies[t.companyId];
      return (c?.status || "active") === "active";
    });
    if (from) filtered = filtered.filter((t) => t.departCity === from);
    if (to) filtered = filtered.filter((t) => t.arriveCity === to);
    if (date) filtered = filtered.filter((t) => t.date === date);
    if (vipOnly) filtered = filtered.filter((t) => t.vip);
    if (brandFilter)
      filtered = filtered.filter((t) =>
        (t.brand || "").toLowerCase().includes(brandFilter.toLowerCase())
      );
    if (selectedBrands.length > 0)
      filtered = filtered.filter((t) =>
        selectedBrands.includes(normalizeBrand(t.brand))
      );
    filtered = filtered.filter((t) => {
      const dep = toMinutes(t.departTime);
      if (Number.isNaN(dep)) return false;
      return dep >= timeRange[0] && dep <= timeRange[1];
    });
    filtered = filtered.filter(
      (t) => t.price >= priceRange[0] && t.price <= priceRange[1]
    );

    if (sortPrice === "Giá tăng dần")
      filtered = [...filtered].sort((a, b) => a.price - b.price);
    else if (sortPrice === "Giá giảm dần")
      filtered = [...filtered].sort((a, b) => b.price - a.price);
    else if (sortTime === "Giờ đi")
      filtered = [...filtered].sort((a, b) => {
        const aM = toMinutes(a.departTime);
        const bM = toMinutes(b.departTime);
        const aVal = Number.isNaN(aM) ? Number.MAX_SAFE_INTEGER : aM;
        const bVal = Number.isNaN(bM) ? Number.MAX_SAFE_INTEGER : bM;
        return aVal - bVal;
      });
    else if (sortTime === "Giờ đến")
      filtered = [...filtered].sort((a, b) => {
        const aM = toMinutes(a.arriveTime);
        const bM = toMinutes(b.arriveTime);
        const aVal = Number.isNaN(aM) ? Number.MAX_SAFE_INTEGER : aM;
        const bVal = Number.isNaN(bM) ? Number.MAX_SAFE_INTEGER : bM;
        return aVal - bVal;
      });

    const mapped = filtered.map((t) => ({
      ...t,
      brand: normalizeBrand(t.brand),
      dateNote: `*Thuộc chuyến ${t.departTime} ${t.date} ${t.departCity} - ${t.arriveCity}`,
      image:
        "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ0_D0BJFheKtxLDNnobOuU4YZiWrGP_l72Ew&s",
    }));
    const start = (page - 1) * pageSize;
    return mapped.slice(start, start + pageSize);
  }, [allTickets, from, to, date, vipOnly, brandFilter, selectedBrands, sortPrice, sortTime, page, companies, vehicles, routes, schedules, stations, timeRange, priceRange]);

  const totalItems = useMemo(() => {
    const toMinutes = (hhmm?: string) => {
      if (!hhmm || typeof hhmm !== "string" || !hhmm.includes(":")) {
        return Number.NaN;
      }
      const [h, m] = hhmm.split(":").map(Number);
      return h * 60 + m;
    };
    const normalizeBrand = (b: string) => {
      const name = (b || "").toLowerCase();
      if (name.includes("phuong huy") || name.includes("phương huy"))
        return "Phương Huy";
      if (name.includes("hoang anh") || name.includes("hoàng anh"))
        return "Hoàng Anh";
      if (name.includes("anh huy")) return "Anh Huy";
      if (name.includes("cat ba") || name.includes("cát bà"))
        return "Cát Bà Express";
      if (name.includes("bang phan") || name.includes("bằng phấn"))
        return "Bằng Phấn";
      if (name.includes("hoang long") || name.includes("hoàng long"))
        return "Hoàng Long";
      return "Khác";
    };
    // Enrich like in trips useMemo
    const enriched = allTickets.map((t) => {
      const company = companies[t.companyId];
      const vehicle = vehicles[t.vehicleId];
      const route = routes[t.routeId];
      const schedule = schedules[t.scheduleId];
      const fromStation = route ? stations[route.fromStationId] : undefined;
      const toStation = route ? stations[route.toStationId] : undefined;
      const departTime = schedule?.departureTime || t.departTime;
      const arriveTime = schedule?.arrivalTime || t.arriveTime;
      const brand = company?.name || t.brand;
      const vip = vehicle?.vip ?? t.vip;
      const type = vehicle?.name || t.type;
      return {
        ...t,
        brand,
        vip,
        type,
        departTime,
        arriveTime,
        departStation: fromStation?.stations_name || t.departStation,
        arriveStation: toStation?.stations_name || t.arriveStation,
        departCity: fromStation?.location || t.departCity,
        arriveCity: toStation?.location || t.arriveCity,
        name: t.name || brand + " " + (type || "Xe"),
      };
    });

    // Exclude inactive companies from count
    let filtered = enriched.filter((t) => {
      const c = companies[t.companyId];
      return (c?.status || "active") === "active";
    });
    if (from) filtered = filtered.filter((t) => t.departCity === from);
    if (to) filtered = filtered.filter((t) => t.arriveCity === to);
    if (date) filtered = filtered.filter((t) => t.date === date);
    if (vipOnly) filtered = filtered.filter((t) => t.vip);
    if (brandFilter)
      filtered = filtered.filter((t) =>
        (t.brand || "").toLowerCase().includes(brandFilter.toLowerCase())
      );
    if (selectedBrands.length > 0)
      filtered = filtered.filter((t) =>
        selectedBrands.includes(normalizeBrand(t.brand))
      );
    filtered = filtered.filter((t) => {
      const dep = toMinutes(t.departTime);
      if (Number.isNaN(dep)) return false;
      return dep >= timeRange[0] && dep <= timeRange[1];
    });
    filtered = filtered.filter(
      (t) => t.price >= priceRange[0] && t.price <= priceRange[1]
    );
    return filtered.length;
  }, [
    allTickets,
    companies,
    stations,
    routes,
    schedules,
    vehicles,
    from,
    to,
    date,
    brandFilter,
    vipOnly,
    selectedBrands,
    timeRange,
    priceRange,
  ]);

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const canPrev = page > 1;
  const canNext = page < totalPages;
  const pageNumbers = useMemo(() => {
    const maxVisible = 5;
    const pages: (number | string)[] = [];
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    const start = Math.max(2, page - 2);
    const end = Math.min(totalPages - 1, page + 2);
    pages.push(1);
    if (start > 2) pages.push("…");
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages - 1) pages.push("…");
    pages.push(totalPages);
    return pages;
  }, [totalPages, page]);

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };
  return (
    <div>
      <Header />
      <div className={styles.wrapper}>
        <h2 className={styles.title}>
          <span>Hà Nội</span> Đến <span>Hải Phòng</span>
        </h2>
        <div className={styles.cardRow}>
          <div className={styles.card}>
            <div className={styles.cardLabel}>Điểm Khởi Hành</div>
            <select
              className={styles.cardSelect}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            >
              <option value="">Chọn Điểm Khởi Hành</option>
              {activeCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.card}>
            <div className={styles.cardLabel}>Điểm Đến</div>
            <select
              className={styles.cardSelect}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            >
              <option value="">Chọn Điểm Đến</option>
              {activeCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.card}>
            <div className={styles.cardLabel}>Ngày Khởi Hành</div>
            <input
              className={styles.cardInput}
              style={{ textAlign: "center" }}
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <button className={styles.searchBtn}>
            <i
              className="fa-solid fa-magnifying-glass"
              style={{ color: "#ffffff" }}
            ></i>
            <span>TÌM CHUYẾN XE</span>
          </button>
        </div>

        {/* Sort Header */}
        <div className={styles.resultsHeader}>
          <span className={styles.resultsNote}>Sắp xếp theo tuyến đường</span>
          <select
            className={styles.sortSelect}
            value={sortTime}
            onChange={(e) => setSortTime(e.target.value)}
          >
            <option>Giờ đi</option>
            <option>Giờ đến</option>
          </select>
          <select
            className={styles.sortSelect}
            value={sortPrice}
            onChange={(e) => setSortPrice(e.target.value)}
          >
            <option>Mức giá</option>
            <option>Giá tăng dần</option>
            <option>Giá giảm dần</option>
          </select>
        </div>

        {/* Filters and Results */}
        <div className={styles.resultsLayout}>
          <aside className={styles.filters}>
            <div className={styles.filterCard}>
              <div className={styles.filterTitle}>Tiêu chí phổ biến</div>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={discountOnly}
                  onChange={(e) => setDiscountOnly(e.target.checked)}
                />{" "}
                Chuyến giảm giá
              </label>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={vipOnly}
                  onChange={(e) => setVipOnly(e.target.checked)}
                />{" "}
                Xe VIP Limousine
              </label>

              <div className={styles.filterTitle}>Giờ đi</div>
              <input
                type="range"
                min="0"
                max="1439"
                value={timeRange[0]}
                onChange={(e) =>
                  setTimeRange([parseInt(e.target.value), timeRange[1]])
                }
                className={styles.range}
              />
              <div className={styles.rangeLabels}>
                <span>
                  {String(Math.floor(timeRange[0] / 60)).padStart(2, "0")}:
                  {String(timeRange[0] % 60).padStart(2, "0")}
                </span>
                <span>
                  {String(Math.floor(timeRange[1] / 60)).padStart(2, "0")}:
                  {String(timeRange[1] % 60).padStart(2, "0")}
                </span>
              </div>

              <div className={styles.filterTitle}>Giá vé</div>
              <input
                type="range"
                min="0"
                max="2000000"
                value={priceRange[0]}
                onChange={(e) =>
                  setPriceRange([parseInt(e.target.value), priceRange[1]])
                }
                className={styles.range}
              />
              <div className={styles.rangeLabels}>
                <span>{priceRange[0].toLocaleString()}</span>
                <span>{priceRange[1].toLocaleString()}</span>
              </div>

              <div className={styles.filterTitle}>Nhà xe</div>
              <input
                type="text"
                placeholder="Tên nhà xe"
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                className={styles.textInput}
              />
              <div className={styles.checkboxList}>
                {brandOptions.map((brand) => (
                  <label key={brand} className={styles.checkboxRow}>
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(brand)}
                      onChange={() => toggleBrand(brand)}
                    />{" "}
                    {brand}
                  </label>
                ))}
              </div>
              <button
                type="button"
                className={styles.clearBtn}
                disabled={isDefaultFilters && selectedBrands.length === 0}
                onClick={() => {
                  setBrandFilter("");
                  setVipOnly(false);
                  setDiscountOnly(false);
                  setTimeRange([0, 1439]);
                  setPriceRange([0, 2000000]);
                  setSelectedBrands([]);
                }}
              >
                Xóa đã chọn
              </button>
            </div>
          </aside>

          <section className={styles.results}>
            {trips.length === 0 && (
              <div className={styles.emptyState}>Không có xe</div>
            )}
            {trips.map((trip) => (
              <div key={trip.id} className={styles.tripCard}>
                <div className={styles.ticketImage}>
                  <img
                    src={
                      trip.image ||
                      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ0_D0BJFheKtxLDNnobOuU4YZiWrGP_l72Ew&s"
                    }
                    alt={trip.name}
                    width="100"
                    height="100"
                  />
                </div>

                <div className={styles.ticketDetails}>
                  <div className={styles.ticketHeader}>
                    <h2 className={styles.ticketName}>{trip.name}</h2>
                    <div className={styles.rating}>
                      <span className={styles.starIcon}>★</span>
                      {trip.rating}
                    </div>
                    <span className={styles.reviewCount}>
                      • {trip.reviews} Đánh giá
                    </span>
                  </div>

                  <div className={styles.ticketType}>{trip.type}</div>

                  <div className={styles.journeyInfo}>
                    <div className={styles.time}>{trip.departTime}</div>
                    <div className={styles.duration}>
                      <span className={styles.durationTime}>
                        {trip.duration}
                      </span>
                      <span className={styles.arrowIcon}>⇨</span>
                    </div>
                    <div className={styles.time}>{trip.arriveTime}</div>
                  </div>

                  <div className={styles.stations}>
                    <div className={styles.station}>{trip.departStation}</div>
                    <div className={styles.divider}>-</div>
                    <div className={styles.station}>{trip.arriveStation}</div>
                  </div>

                  <div className={styles.information}>
                    <div className={styles.note}>{trip.dateNote}</div>
                    <a
                      className={styles.infoLink}
                      onClick={() => toggleDetails(trip.id)}
                    >
                      Thông tin chi tiết
                    </a>
                  </div>

                  {expandedTrip === trip.id && (
                    <div className={styles.detailsExpanded}>
                      <div className={styles.tabs}>
                        <div
                          className={`${styles.tab} ${activeTab === "image" ? styles.activeTab : ""
                            }`}
                          onClick={() => setActiveTab("image")}
                        >
                          Hình ảnh
                        </div>
                        <div
                          className={`${styles.tab} ${activeTab === "cancel" ? styles.activeTab : ""
                            }`}
                          onClick={() => setActiveTab("cancel")}
                        >
                          Phí hủy
                        </div>
                      </div>

                      {activeTab === "image" && (
                        <div className={styles.imageSection}>
                          <img
                            src={trip.image}
                            alt="Hình ảnh xe"
                            className={styles.detailImage}
                          />
                        </div>
                      )}

                      {activeTab === "cancel" && (
                        <div className={styles.cancelPolicy}>
                          <table className={styles.policyTable}>
                            <thead>
                              <tr>
                                <th>Hủy từ</th>
                                <th>Đến trước</th>
                                <th>Phí hủy</th>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td>Sau khi đặt</td>
                                <td>
                                  06:45
                                  <br />
                                  25/11/2024
                                </td>
                                <td>
                                  0%
                                  <br />
                                  giá trị đơn hàng
                                </td>
                              </tr>
                              <tr>
                                <td>
                                  06:45
                                  <br />
                                  25/11/2024
                                </td>
                                <td>Giờ khởi hành</td>
                                <td>
                                  100%
                                  <br />
                                  giá trị đơn hàng
                                </td>
                              </tr>
                            </tbody>
                          </table>
                          <div className={styles.policyNote}>
                            <div
                              style={{
                                fontWeight: "bold",
                                marginBottom: "6px",
                              }}
                            >
                              Ghi chú:
                            </div>
                            Phí hủy sẽ được tính trên giá gốc, không giảm trừ
                            khuyến mãi hoặc giảm giá; đồng thời không vượt quá
                            số tiền quý khách đã thanh toán.
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className={styles.priceSection}>
                  <div className={styles.gia}>
                    <div className={styles.priceLabel}>
                      Từ{" "}
                      <span className={styles.price}>
                        {new Intl.NumberFormat("vi-VN").format(trip.price)}
                      </span>
                      <span className={styles.currency}> đ</span>
                    </div>
                    <div className={styles.seatsAvailable}>
                      {trip.seatsLeft} Còn trống
                    </div>
                  </div>
                  <button
                    className={styles.bookButton}
                    onClick={() =>
                      navigate("/seat-selection", {
                        state: { scheduleId: String(trip.scheduleId ?? "") },
                      })
                    }
                  >
                    <i className="fa-solid fa-bus-simple"></i>
                    Chọn xe
                  </button>
                </div>
              </div>
            ))}
            <div className={styles.pagination}>
              <button
                disabled={!canPrev}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className={`${styles.pageBtn} ${styles.pageBtnCircle}`}
              >
                ‹
              </button>
              {pageNumbers.map((n, idx) =>
                typeof n === "number" ? (
                  <button
                    key={`p-${n}`}
                    onClick={() => setPage(n)}
                    className={`${styles.pageBtn} ${styles.pageBtnCircle} ${n === page ? styles.pageActive : styles.pageInactive
                      }`}
                  >
                    {n}
                  </button>
                ) : (
                  <span key={`dots-${idx}`} className={styles.pageDots}>
                    …
                  </span>
                )
              )}
              <button
                disabled={!canNext}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className={`${styles.pageBtn} ${styles.pageBtnCircle}`}
              >
                ›
              </button>
            </div>
          </section>
        </div>
      </div>
      <div className={styles.bannerContainer}>
        <img src={banner} alt="" className={styles.bannerImage} />
      </div>
      <Footer />
    </div>
  );
}
export default Ticket;
