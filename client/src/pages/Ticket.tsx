import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "../styles/Ticket.module.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import banner from "../assets/img/vivu-phone-banner.png.png";

export type StationOption = {
  value: string;
  label: string;
};

export type TripItem = {
  id: string;
  name: string;
  rating: number;
  reviews: number;
  type: string;
  isVip?: boolean;
  isDiscount?: boolean;
  from: string;
  to: string;
  departTime: string;
  arriveTime: string;
  price: number;
  seatsLeft: number;
  departStation: string;
  arriveStation: string;
  duration: string;
  busPlate?: string;
  dateNote: string;
  image: string;
  bookedSeats?: string[];
  pickUpStations?: StationOption[];
  dropOffStations?: StationOption[];
};

const API_URL = "http://localhost:8080/trips";

const FALLBACK_TRIPS: TripItem[] = [
  {
    id: "1",
    name: "Vip Phương Huy Luxury",
    rating: 4.5,
    reviews: 21,
    type: "Limousine 9 chỗ",
    isVip: true,
    isDiscount: true,
    from: "Hà Nội",
    to: "Hải Phòng",
    departTime: "21:00",
    arriveTime: "22:30",
    price: 220000,
    seatsLeft: 10,
    departStation: "Ha Noi Office - Co Linh",
    arriveStation: "Hai Phong",
    duration: "1h30'",
    busPlate: "15B-028.68",
    dateNote: "*Thuộc chuyến 21:00 Hà Nội - Hải Phòng",
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ0_D0BJFheKtxLDNnobOuU4YZiWrGP_l72Ew&s",
  },
  {
    id: "2",
    name: "Hoàng Anh Limousine (Hải Phòng)",
    rating: 4.5,
    reviews: 310,
    type: "Limousine 9 chỗ",
    isVip: true,
    isDiscount: false,
    from: "Hà Nội",
    to: "Hải Phòng",
    departTime: "21:15",
    arriveTime: "23:50",
    price: 450000,
    seatsLeft: 10,
    departStation: "Ha Noi Office - Co Linh",
    arriveStation: "Hai Phong",
    duration: "2h35'",
    busPlate: "29B-456.78",
    dateNote: "*Thuộc chuyến 21:15 Hà Nội - Hải Phòng",
    image:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ0_D0BJFheKtxLDNnobOuU4YZiWrGP_l72Ew&s",
  },
];

function parseMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function Ticket() {
  const navigate = useNavigate();
  const [trips, setTrips] = useState<TripItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [from, setFrom] = useState<string>("");
  const [to, setTo] = useState<string>("");
  const [date, setDate] = useState<string>("");
  const [appliedFilter, setAppliedFilter] = useState<{ from: string; to: string }>({
    from: "",
    to: "",
  });
  const [sortTime, setSortTime] = useState<string>("Giờ đi");
  const [sortPrice, setSortPrice] = useState<string>("Mức giá");
  const [onlyDiscount, setOnlyDiscount] = useState<boolean>(false);
  const [onlyVip, setOnlyVip] = useState<boolean>(false);
  const [maxPrice, setMaxPrice] = useState<number>(2000000);
  const [brandKeyword, setBrandKeyword] = useState<string>("");
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [expandedTrip, setExpandedTrip] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>("image");

  useEffect(() => {
    let cancelled = false;
    fetch(API_URL)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch trips");
        return res.json();
      })
      .then((data: TripItem[]) => {
        if (!cancelled) {
          setTrips(Array.isArray(data) && data.length > 0 ? data : FALLBACK_TRIPS);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTrips(FALLBACK_TRIPS);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const fromOptions = useMemo(
    () => Array.from(new Set(trips.map((t) => t.from))),
    [trips]
  );

  const toOptions = useMemo(
    () => Array.from(new Set(trips.map((t) => t.to))),
    [trips]
  );

  const allBrands = useMemo(
    () => Array.from(new Set(trips.map((t) => t.name))),
    [trips]
  );

  const visibleBrands = useMemo(() => {
    const q = brandKeyword.trim().toLowerCase();
    if (!q) return allBrands;
    return allBrands.filter((brand) => brand.toLowerCase().includes(q));
  }, [allBrands, brandKeyword]);

  const toggleDetails = (tripId: string) => {
    if (expandedTrip === tripId) {
      setExpandedTrip(null);
    } else {
      setExpandedTrip(tripId);
      setActiveTab("cancel");
    }
  };

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((item) => item !== brand) : [...prev, brand]
    );
  };

  const handleSearch = () => {
    setAppliedFilter({ from, to });
  };

  const handleClearFilters = () => {
    setFrom("");
    setTo("");
    setDate("");
    setAppliedFilter({ from: "", to: "" });
    setOnlyDiscount(false);
    setOnlyVip(false);
    setMaxPrice(2000000);
    setBrandKeyword("");
    setSelectedBrands([]);
    setSortTime("Giờ đi");
    setSortPrice("Mức giá");
  };

  const filteredTrips = useMemo(() => {
    const result = trips.filter((trip) => {
      if (appliedFilter.from && trip.from !== appliedFilter.from) return false;
      if (appliedFilter.to && trip.to !== appliedFilter.to) return false;
      if (onlyDiscount && !trip.isDiscount) return false;
      if (onlyVip && !trip.isVip) return false;
      if (trip.price > maxPrice) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(trip.name)) {
        return false;
      }
      return true;
    });

    if (sortPrice === "Giá tăng dần") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortPrice === "Giá giảm dần") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortTime === "Giờ đến") {
      result.sort((a, b) => parseMinutes(a.arriveTime) - parseMinutes(b.arriveTime));
    } else {
      result.sort((a, b) => parseMinutes(a.departTime) - parseMinutes(b.departTime));
    }

    return result;
  }, [trips, appliedFilter, onlyDiscount, onlyVip, maxPrice, selectedBrands, sortPrice, sortTime]);

  const discountCount = trips.filter((t) => t.isDiscount).length;
  const vipCount = trips.filter((t) => t.isVip).length;

  const handleBookTrip = (trip: TripItem) => {
    navigate("/seat-selection", {
      state: {
        trip,
        selectedDate: date,
      },
    });
  };

  return (
    <div>
      <Header />
      <div className={styles.wrapper}>
        <h2 className={styles.title}>
          {appliedFilter.from || appliedFilter.to ? (
            <>
              <span>{appliedFilter.from || "Tất cả điểm đi"}</span> Đến{" "}
              <span>{appliedFilter.to || "Tất cả điểm đến"}</span>
            </>
          ) : (
            <>
              <span>Tất Cả Tuyến Xe</span> • <span>Vivutoday</span>
            </>
          )}
        </h2>
        <div className={styles.cardRow}>
          <div className={styles.card}>
            <div className={styles.cardLabel}>Điểm Khởi Hành</div>
            <select
              className={styles.cardSelect}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            >
              <option value="">Tất cả điểm khởi hành</option>
              {fromOptions.map((city) => (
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
              <option value="">Tất cả điểm đến</option>
              {toOptions.map((city) => (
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
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <button type="button" className={styles.searchBtn} onClick={handleSearch}>
            <i
              className="fa-solid fa-magnifying-glass"
              style={{ color: "#ffffff" }}
            ></i>
            <span>TÌM CHUYẾN XE</span>
          </button>
        </div>

        {/* Sort Header */}
        <div className={styles.resultsHeader}>
          <span className={styles.resultsNote}>
            Tìm thấy {filteredTrips.length} chuyến xe • Sắp xếp theo
          </span>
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
                  checked={onlyDiscount}
                  onChange={(e) => setOnlyDiscount(e.target.checked)}
                />{" "}
                Chuyến giảm giá ({discountCount})
              </label>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={onlyVip}
                  onChange={(e) => setOnlyVip(e.target.checked)}
                />{" "}
                Xe VIP Limousine ({vipCount})
              </label>

              <div className={styles.filterTitle}>
                Giá vé tối đa ({new Intl.NumberFormat("vi-VN").format(maxPrice)} đ)
              </div>
              <input
                type="range"
                min="100000"
                max="2000000"
                step="50000"
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className={styles.range}
              />
              <div className={styles.rangeLabels}>
                <span>100.000</span>
                <span>2.000.000</span>
              </div>

              <div className={styles.filterTitle}>Nhà xe</div>
              <input
                type="text"
                placeholder="Tìm tên nhà xe..."
                value={brandKeyword}
                onChange={(e) => setBrandKeyword(e.target.value)}
                className={styles.textInput}
              />
              <div className={styles.checkboxList}>
                {visibleBrands.map((brand) => (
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
                onClick={handleClearFilters}
              >
                Xóa đã chọn
              </button>
            </div>
          </aside>

          <section className={styles.results}>
            {loading ? (
              <div className={styles.tripCard} style={{ justifyContent: "center", padding: "32px" }}>
                Đang tải danh sách chuyến xe từ server...
              </div>
            ) : filteredTrips.length === 0 ? (
              <div
                className={styles.tripCard}
                style={{
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "12px",
                  padding: "32px",
                }}
              >
                <p>Không tìm thấy chuyến xe phù hợp với bộ lọc hiện tại.</p>
                <button
                  type="button"
                  className={styles.clearBtn}
                  onClick={handleClearFilters}
                >
                  Hiển thị tất cả chuyến xe
                </button>
              </div>
            ) : (
              filteredTrips.map((trip) => (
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

                    <div className={styles.ticketType}>
                      {trip.type} • {trip.from} → {trip.to}
                    </div>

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
                            className={`${styles.tab} ${
                              activeTab === "image" ? styles.activeTab : ""
                            }`}
                            onClick={() => setActiveTab("image")}
                          >
                            Hình ảnh
                          </div>
                          <div
                            className={`${styles.tab} ${
                              activeTab === "cancel" ? styles.activeTab : ""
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
                                    Trước 24h
                                    <br />
                                    giờ khởi hành
                                  </td>
                                  <td>
                                    0%
                                    <br />
                                    giá trị đơn hàng
                                  </td>
                                </tr>
                                <tr>
                                  <td>
                                    Trong vòng 24h
                                    <br />
                                    trước chuyến đi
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
                      type="button"
                      className={styles.bookButton}
                      onClick={() => handleBookTrip(trip)}
                    >
                      <i className="fa-solid fa-bus-simple"></i>
                      Chọn xe
                    </button>
                  </div>
                </div>
              ))
            )}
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
