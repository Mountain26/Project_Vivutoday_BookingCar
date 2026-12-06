import LoadingState from "../components/LoadingState";
import { apiFetch } from "../api/http";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styles from "../styles/SeatSelection.module.css";
import { Phone, User, Mail, MapPin } from "lucide-react";
import { API_BASE_URL } from "../api/config";

type SeatType = "normal" | "vip";

type SeatStatus = "available" | "booked" | "holding";

type Seat = {
  id: string;
  label: string;
  type: SeatType;
  status: SeatStatus;
};

const MAX_SELECTION = 4;

type StationOption = {
  id: string;
  label: string;
  address?: string;
  time?: string;
};

type SchedulePayload = {
  id: string;
  tripId?: string;
  busId?: string;
  routeId?: string | number;
  routeLabel?: string;
  departureLabel?: string;
  arrivalLabel?: string;
  busPlate?: string;
  seatPrices?: Record<SeatType, number>;
  pickUpStations?: StationOption[];
  dropOffStations?: StationOption[];
  defaultPickUpStationId?: string;
  defaultDropOffStationId?: string;
  seatMapId?: string;
  standardPrice?: number;
  vipPrice?: number;
};

type RoutePayload = {
  id: string;
  fromStationId?: string | number;
  toStationId?: string | number;
  name?: string;
};

type StationPayload = {
  id: string;
  stations_name?: string;
  address?: string;
  location?: string;
};

type SeatMapPayload = {
  id: string;
  scheduleId: string;
  seatLayout: string[][];
  seatCatalog: Seat[];
};

type SeatSelectionState = {
  scheduleId?: string;
  selectedSeatIds?: string[];
  passengerInfo?: {
    phone?: string;
    fullName?: string;
    email?: string;
    pickUpStationId?: string;
    dropOffStationId?: string;
  };
};

// Uses shared API_BASE_URL from ../api/config
const DEFAULT_SCHEDULE_ID = "";

const SeatSelection = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationState = useMemo<SeatSelectionState | null>(
    () => (location.state as SeatSelectionState | null) ?? null,
    [location.state]
  );
  const [scheduleData, setScheduleData] = useState<SchedulePayload | null>(null);
  const [seatMapData, setSeatMapData] = useState<SeatMapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>(
    () => navigationState?.selectedSeatIds ?? []
  );
  const [phone, setPhone] = useState(() => navigationState?.passengerInfo?.phone ?? "");
  const [fullName, setFullName] = useState(() => navigationState?.passengerInfo?.fullName ?? "");
  const [email, setEmail] = useState(() => navigationState?.passengerInfo?.email ?? "");
  const [pickUpStation, setPickUpStation] = useState(
    () => navigationState?.passengerInfo?.pickUpStationId ?? ""
  );
  const [dropOffStation, setDropOffStation] = useState(
    () => navigationState?.passengerInfo?.dropOffStationId ?? ""
  );
  const [pickUpOptions, setPickUpOptions] = useState<StationOption[]>([]);
  const [dropOffOptions, setDropOffOptions] = useState<StationOption[]>([]);
  const [touchedFields, setTouchedFields] = useState<{
    phone: boolean;
    fullName: boolean;
    email: boolean;
  }>({
    phone: false,
    fullName: false,
    email: false,
  });
  const [formError, setFormError] = useState("");

  const scheduleId = useMemo(() => {
    const stateId = navigationState?.scheduleId;
    const queryId = new URLSearchParams(location.search).get("scheduleId");
    return stateId ?? queryId ?? DEFAULT_SCHEDULE_ID;
  }, [location.search, navigationState?.scheduleId]);

  useEffect(() => {
    const fetchSchedule = async () => {
      try {
        setLoading(true);

        if (!scheduleId) {
          setFetchError("Không xác định được lịch trình. Vui lòng thử lại sau.");
          return;
        }

        setPickUpOptions([]);
        setDropOffOptions([]);

        const [scheduleResponse, seatMapResponse] = await Promise.all([
          apiFetch(`${API_BASE_URL}/schedules/${scheduleId}`),
          apiFetch(`${API_BASE_URL}/seatMaps?scheduleId=${scheduleId}`),
        ]);

        if (!scheduleResponse.ok) {
          throw new Error(`Failed to load schedule ${scheduleResponse.status}`);
        }

        if (!seatMapResponse.ok) {
          throw new Error(`Failed to load seat map ${seatMapResponse.status}`);
        }

        const schedule = (await scheduleResponse.json()) as SchedulePayload;
        let seatMaps = (await seatMapResponse.json()) as SeatMapPayload[];

        if ((!seatMaps || seatMaps.length === 0) && schedule.seatMapId) {
          const fallbackResponse = await apiFetch(`${API_BASE_URL}/seatMaps/${schedule.seatMapId}`);
          if (fallbackResponse.ok) {
            const fallbackSeatMap = (await fallbackResponse.json()) as SeatMapPayload | null;
            seatMaps = fallbackSeatMap ? [fallbackSeatMap] : [];
          }
        }

        if ((!seatMaps || seatMaps.length === 0) && schedule.id) {
          const secondaryResponse = await apiFetch(
            `${API_BASE_URL}/seatMaps?scheduleId=${encodeURIComponent(String(schedule.id))}`
          );
          if (secondaryResponse.ok) {
            const secondarySeatMaps = (await secondaryResponse.json()) as SeatMapPayload[];
            if (secondarySeatMaps.length) {
              seatMaps = secondarySeatMaps;
            }
          }
        }

        const seatMap = seatMaps?.[0];

        if (!seatMap) {
          throw new Error("No seat map found for schedule");
        }

        const normalizeScheduleOption = (option: StationOption): StationOption => {
          return {
            id: String(option.id),
            label:
              option.label ?? option.address ?? (option.time ? `Thời gian ${option.time}` : String(option.id)),
            address: option.address,
            time: option.time,
          };
        };

        const safeFetchJson = async <T,>(endpoint: string): Promise<T | null> => {
          try {
            const response = await apiFetch(endpoint);
            if (!response.ok) {
              return null;
            }
            return (await response.json()) as T;
          } catch {
            return null;
          }
        };

        const fromStationRecord = (station: StationPayload | null | undefined): StationOption | null => {
          if (!station) {
            return null;
          }
          return {
            id: String(station.id),
            label:
              station.stations_name ?? station.address ?? station.location ?? `Bến xe ${station.id}`,
            address: station.address,
          };
        };

        let computedPickUps = Array.isArray(schedule.pickUpStations)
          ? schedule.pickUpStations.map((station) => normalizeScheduleOption(station)).filter((station) => Boolean(station.label && station.id))
          : [];

        let computedDropOffs = Array.isArray(schedule.dropOffStations)
          ? schedule.dropOffStations
              .map((station) => normalizeScheduleOption(station))
              .filter((station) => Boolean(station.label && station.id))
          : [];

        if ((!computedPickUps.length || !computedDropOffs.length) && schedule.routeId) {
          const encodedRouteId = encodeURIComponent(String(schedule.routeId));
          const route = await safeFetchJson<RoutePayload>(`${API_BASE_URL}/routes/${encodedRouteId}`);

          if (route) {
            if (!computedPickUps.length && route.fromStationId) {
              const fromStation = await safeFetchJson<StationPayload>(
                `${API_BASE_URL}/stations/${encodeURIComponent(String(route.fromStationId))}`
              );
              const option = fromStationRecord(fromStation);
              if (option) {
                computedPickUps = [option];
              }
            }

            if (!computedDropOffs.length && route.toStationId) {
              const toStation = await safeFetchJson<StationPayload>(
                `${API_BASE_URL}/stations/${encodeURIComponent(String(route.toStationId))}`
              );
              const option = fromStationRecord(toStation);
              if (option) {
                computedDropOffs = [option];
              }
            }
          }
        }

        if (!computedPickUps.length) {
          computedPickUps = [
            {
              id: schedule.defaultPickUpStationId ? String(schedule.defaultPickUpStationId) : "pickup",
              label: schedule.departureLabel ?? schedule.routeLabel ?? "Điểm đón",
            },
          ];
        }

        if (!computedDropOffs.length) {
          computedDropOffs = [
            {
              id: schedule.defaultDropOffStationId ? String(schedule.defaultDropOffStationId) : "dropoff",
              label: schedule.arrivalLabel ?? schedule.routeLabel ?? "Điểm trả",
            },
          ];
        }

        const defaultPickUpId = schedule.defaultPickUpStationId
          ? String(schedule.defaultPickUpStationId)
          : computedPickUps[0]?.id ?? "";
        const defaultDropOffId = schedule.defaultDropOffStationId
          ? String(schedule.defaultDropOffStationId)
          : computedDropOffs[0]?.id ?? "";

        setScheduleData(schedule);
        setSeatMapData(seatMap);
        setPickUpOptions(computedPickUps);
        setDropOffOptions(computedDropOffs);

        const requestedPickUpId = navigationState?.passengerInfo?.pickUpStationId;
        const requestedDropOffId = navigationState?.passengerInfo?.dropOffStationId;

        const resolvedPickUpId =
          (requestedPickUpId && computedPickUps.some((station) => station.id === requestedPickUpId)
            ? requestedPickUpId
            : defaultPickUpId) ?? "";
        const resolvedDropOffId =
          (requestedDropOffId && computedDropOffs.some((station) => station.id === requestedDropOffId)
            ? requestedDropOffId
            : defaultDropOffId) ?? "";

        setPickUpStation(resolvedPickUpId);
        setDropOffStation(resolvedDropOffId);
        setFetchError("");
      } catch (error) {
        console.error("SeatSelection load error", error);
        if (error instanceof Error && error.message.toLowerCase().includes("seat map")) {
          setFetchError("Không tìm thấy sơ đồ ghế cho lịch trình này.");
        } else {
          setFetchError("Không thể tải dữ liệu lịch trình. Vui lòng thử lại sau.");
        }
      } finally {
        setLoading(false);
      }
    };

    void fetchSchedule();
  }, [scheduleId, navigationState]);

  useEffect(() => {
    if (!seatMapData) {
      return;
    }

    const validSeatIds = new Set(
      seatMapData.seatCatalog.filter((seat) => seat.status === "available").map((seat) => seat.id)
    );

    setSelectedSeatIds((current) => {
      const filtered = current.filter((seatId) => validSeatIds.has(seatId));
      if (filtered.length === current.length && filtered.every((id, index) => id === current[index])) {
        return current;
      }
      return filtered;
    });
  }, [seatMapData]);

  useEffect(() => {
    if (!scheduleId) return;
    let active = true;
    const refresh = async () => {
      try {
        const response = await apiFetch(`${API_BASE_URL}/seatMaps?scheduleId=${encodeURIComponent(scheduleId)}`);
        if (!response.ok) return;
        const maps = await response.json();
        if (active && maps[0]) setSeatMapData(maps[0]);
      } catch { /* Retry without discarding passenger input. */ }
    };
    const timer = window.setInterval(refresh, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [scheduleId]);

  const trimmedPhone = phone.trim();
  const trimmedFullName = fullName.trim();
  const trimmedEmail = email.trim();
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const seatCatalogMap = useMemo(() => {
    if (!seatMapData) {
      return {} as Record<string, Seat>;
    }

    return seatMapData.seatCatalog.reduce((accumulator, seat) => {
      accumulator[seat.id] = seat;
      return accumulator;
    }, {} as Record<string, Seat>);
  }, [seatMapData]);

  const seatPrices = useMemo(() => {
    if (!scheduleData) {
      return { normal: 0, vip: 0 } as Record<SeatType, number>;
    }

    if (scheduleData.seatPrices) {
      return scheduleData.seatPrices;
    }

    const normalPrice = scheduleData.standardPrice ?? 0;
    const vipPrice = scheduleData.vipPrice ?? normalPrice;

    return {
      normal: normalPrice,
      vip: vipPrice,
    } as Record<SeatType, number>;
  }, [scheduleData]);
  const seatColumns = seatMapData?.seatLayout ?? [];
  const selectedPickUpOption = pickUpOptions.find((station) => station.id === pickUpStation) ?? null;
  const selectedDropOffOption =
    dropOffOptions.find((station) => station.id === dropOffStation) ?? null;
  const pickUpDisplayLabel = selectedPickUpOption?.label ?? "Không tìm thấy điểm đón";
  const dropOffDisplayLabel = selectedDropOffOption?.label ?? "Không tìm thấy điểm trả";
  const hasMultiplePickUps = pickUpOptions.length > 1;
  const hasMultipleDropOffs = dropOffOptions.length > 1;

  const selectedSeats = useMemo(
    () =>
      selectedSeatIds
        .map((id) => seatCatalogMap[id])
        .filter((seat): seat is Seat => Boolean(seat))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [selectedSeatIds, seatCatalogMap]
  );

  const totalAmount = useMemo(
    () =>
      selectedSeats.reduce((sum, seat) => {
        return sum + seatPrices[seat.type];
      }, 0),
    [selectedSeats, seatPrices]
  );

  const formatCurrency = (value: number) =>
    value.toLocaleString("vi-VN", {
      style: "currency",
      currency: "VND",
      maximumFractionDigits: 0,
    });

  const phoneError = !trimmedPhone
    ? "Vui lòng nhập số điện thoại."
    : !/^0[35789]\d{8}$/.test(trimmedPhone)
    ? "Số điện thoại Việt Nam không hợp lệ."
    : trimmedPhone.length !== 10
    ? "Số điện thoại phải gồm 10 chữ số."
    : "";

  const fullNameError = !trimmedFullName
    ? "Vui lòng nhập họ tên."
    : trimmedFullName.length < 3
    ? "Họ và tên phải có ít nhất 3 ký tự."
    : "";

  const emailError = !trimmedEmail
    ? "Vui lòng nhập email."
    : !emailPattern.test(trimmedEmail)
    ? "Email không hợp lệ."
    : "";

  const shouldShowPhoneError = touchedFields.phone && Boolean(phoneError);
  const shouldShowFullNameError = touchedFields.fullName && Boolean(fullNameError);
  const shouldShowEmailError = touchedFields.email && Boolean(emailError);

  const handleSeatToggle = (seatId: string) => {
    const seat = seatCatalogMap[seatId];
    if (!seat || seat.status !== "available") {
      return;
    }

    setSelectedSeatIds((prev) => {
      const alreadySelected = prev.includes(seatId);

      if (alreadySelected) {
        const next = prev.filter((id) => id !== seatId);
        if (formError && (formError.includes("tối đa") || formError.includes("chọn ít nhất"))) {
          setFormError("");
        }
        return next;
      }

      if (prev.length >= MAX_SELECTION) {
        setFormError(`Mỗi lần đặt chỉ tối đa ${MAX_SELECTION} vé. Vui lòng bỏ bớt ghế đã chọn.\nNếu muốn đặt nhiều hơn 4 ghế vui lòng liên hệ tổng đài để được hỗ trợ!`);
        return prev;
      }

      if (formError && (formError.includes("tối đa") || formError.includes("chọn ít nhất"))) {
        setFormError("");
      }

      return [...prev, seatId];
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouchedFields({ phone: true, fullName: true, email: true });

    if (!scheduleData || !seatMapData) {
      setFormError("Dữ liệu lịch trình chưa sẵn sàng. Vui lòng thử lại sau.");
      return;
    }

    const missingSeat = !selectedSeats.length;
    const missingFields: string[] = [];

    if (phoneError) {
      missingFields.push("số điện thoại hợp lệ");
    }

    if (fullNameError) {
      missingFields.push("họ tên hợp lệ");
    }

    if (selectedSeats.length > MAX_SELECTION) {
      setFormError(`Mỗi lần đặt chỉ tối đa ${MAX_SELECTION} vé. Vui lòng bỏ bớt ghế đã chọn.\nNếu muốn đặt nhiều hơn 4 ghế vui lòng liên hệ tổng đài để được hỗ trợ!`);
      return;
    }

    if (emailError) {
      missingFields.push("email hợp lệ");
    }

    if (missingSeat || missingFields.length) {
      const text = missingSeat
        ? "Vui lòng chọn ít nhất một ghế trước khi thanh toán."
        : `Vui lòng nhập ${missingFields.join(" và ")} để tiếp tục.`;

      setFormError(text);
      return;
    }

    setFormError("");

    const sanitizedPhone = trimmedPhone;
    const sanitizedFullName = trimmedFullName;
    const sanitizedEmail = trimmedEmail;

    const pickUpStationLabel = pickUpDisplayLabel;
    const dropOffStationLabel = dropOffDisplayLabel;

    navigate("/payment", {
      state: {
        scheduleId: scheduleData.id,
        selectedSeats,
        totalAmount,
        passengerInfo: {
          phone: sanitizedPhone,
          fullName: sanitizedFullName,
          email: sanitizedEmail,
          pickUpStation: pickUpStationLabel,
          dropOffStation: dropOffStationLabel,
          pickUpStationId: pickUpStation,
          dropOffStationId: dropOffStation,
        },
      },
    });
  };

  if (loading) {
    return (
      <div className={styles.pageWrapper}>
        <LoadingState variant="rows" label="Đang tải dữ liệu lịch trình..." />
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className={styles.pageWrapper}>
        <p className={styles.formError}>{fetchError}</p><button type="button" onClick={() => navigate("/ticket")}>Tìm chuyến xe</button>
      </div>
    );
  }

  if (!scheduleData || !seatMapData) {
    return (
      <div className={styles.pageWrapper}>
        <p className={styles.formError}>Không tìm thấy thông tin lịch trình.</p>
      </div>
    );
  }

  return (
    <div className={styles.pageWrapper}>
      <section className={styles.leftPane}>
        <header className={styles.sectionHeader}>
          <h1>Chọn chỗ ngồi</h1>
          <p>Vui lòng chọn ghế cho chuyến đi của bạn.</p>
        </header>
        <div className={styles.legend}>
          <span className={`${styles.legendItem} ${styles.legendAvailable}`}>Ghế trống</span>
          <span className={`${styles.legendItem} ${styles.legendSelected}`}>Ghế đang chọn</span>
          <span className={`${styles.legendItem} ${styles.legendBooked}`}>Ghế đã đặt</span>
        </div>
        <div className={styles.seatMap}>
          <div className={styles.floorSection}>
            <div className={styles.seatLayout}>
              {seatColumns.map((column, columnIndex) => (
                <div key={`column-${columnIndex}`} className={styles.seatColumn}>
                  {column.map((seatId) => {
                    const seat = seatCatalogMap[seatId];

                    if (!seat) {
                      return null;
                    }

                    const isSelected = selectedSeatIds.includes(seat.id);
                    const seatStatusClass =
                      seat.status !== "available"
                        ? styles.seatBooked
                        : isSelected
                        ? styles.seatSelected
                        : styles.seatAvailable;

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        className={`${styles.seatButton} ${seatStatusClass}`}
                        disabled={seat.status !== "available"}
                        aria-pressed={isSelected}
                        aria-label={`Ghế ${seat.label}, ${seat.status === "holding" ? "đang được giữ" : seat.status === "booked" ? "đã đặt" : "còn trống"}`}
                        onClick={() => handleSeatToggle(seat.id)}
                      >
                        <span className={styles.seatLabel}>{seat.label}</span>
                        <span className={styles.seatType}>
                          {seat.type === "vip" ? "VIP" : "Thường"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className={styles.noticeBlock}>
          <p>
            <em>
              Để được giải đáp thắc mắc về dịch vụ của công ty, quý khách vui lòng liên hệ
              <span className={styles.contactHighlight}> 1900 0152</span>
            </em>
          </p>
          <p className={styles.noticeTitle}>Lưu ý:</p>
          <p>
            <em>
              Mỗi lần đặt vé trực tuyến, quý khách được đặt
              <span className={styles.noticeStrong}> tối đa {MAX_SELECTION} vé</span>. Mong quý khách thông cảm!
            </em>
          </p>
        </div>
      </section>

      <aside className={styles.rightPane}>
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.formHeader}>
            <h2>Thông tin khách hàng</h2>
          </div>

          <label className={styles.formControl}>
            <span>Số điện thoại</span>
            <div
              className={`${styles.inputWrapper} ${shouldShowPhoneError ? styles.inputError : ""}`}
            >
              <Phone className={styles.inputIcon} size={18} aria-hidden="true" />
              <input
                className={styles.inputField}
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                onBlur={() => setTouchedFields((prev) => ({ ...prev, phone: true }))}
                placeholder="Nhập số điện thoại"
              />
            </div>
            {shouldShowPhoneError && (
              <span className={styles.errorMessage}>{phoneError}</span>
            )}
          </label>

          <label className={styles.formControl}>
            <span>Họ và tên</span>
            <div
              className={`${styles.inputWrapper} ${shouldShowFullNameError ? styles.inputError : ""}`}
            >
              <User className={styles.inputIcon} size={18} aria-hidden="true" />
              <input
                className={styles.inputField}
                type="text"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                onBlur={() => setTouchedFields((prev) => ({ ...prev, fullName: true }))}
                placeholder="Nhập họ tên"
              />
            </div>
            {shouldShowFullNameError && (
              <span className={styles.errorMessage}>{fullNameError}</span>
            )}
          </label>

          <label className={styles.formControl}>
            <span>Email</span>
            <div className={`${styles.inputWrapper} ${shouldShowEmailError ? styles.inputError : ""}`}>
              <Mail className={styles.inputIcon} size={18} aria-hidden="true" />
              <input
                className={styles.inputField}
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                onBlur={() => setTouchedFields((prev) => ({ ...prev, email: true }))}
                placeholder="Nhập email"
              />
            </div>
            {shouldShowEmailError && (
              <span className={styles.errorMessage}>{emailError}</span>
            )}
          </label>

          <label className={styles.formControl}>
            <span>Điểm đón</span>
            <div className={styles.inputWrapper}>
              <MapPin className={styles.inputIcon} size={18} aria-hidden="true" />
              {hasMultiplePickUps ? (
                <select
                  className={styles.selectField}
                  value={pickUpStation}
                  onChange={(event) => setPickUpStation(event.target.value)}
                  disabled={!pickUpOptions.length}
                >
                  {pickUpOptions.map((station) => (
                    <option key={station.id} value={station.id}>
                      {station.label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className={styles.staticField}>{pickUpDisplayLabel}</div>
              )}
            </div>
          </label>

          <label className={styles.formControl}>
            <span>Điểm trả</span>
            <div className={styles.inputWrapper}>
              <MapPin className={styles.inputIcon} size={18} aria-hidden="true" />
              {hasMultipleDropOffs ? (
                <select
                  className={styles.selectField}
                  value={dropOffStation}
                  onChange={(event) => setDropOffStation(event.target.value)}
                  disabled={!dropOffOptions.length}
                >
                  {dropOffOptions.map((station) => (
                    <option key={station.id} value={station.id}>
                      {station.label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className={styles.staticField}>{dropOffDisplayLabel}</div>
              )}
            </div>
          </label>

          <div className={styles.summaryBox}>
            <h3>Ghế đã chọn</h3>
            {selectedSeats.length ? (
              <div className={styles.selectedSeatList}>
                {selectedSeats.map((seat) => (
                  <div key={seat.id} className={styles.selectedSeatCard}>
                    <span className={styles.selectedSeatLabel}>{seat.label}</span>
                    <div className={styles.selectedSeatMeta}>
                      <span>{seat.type === "vip" ? "VIP" : "Thường"}</span>
                      <span>•</span>
                      <span>{formatCurrency(seatPrices[seat.type])}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.emptySeats}>Chưa có ghế nào được chọn.</p>
            )}

            <div className={styles.totalLine}>
              <span>Tổng tiền</span>
              <strong>{formatCurrency(totalAmount)}</strong>
            </div>
          </div>

          {formError && <p role="alert" className={styles.formError}>{formError}</p>}

          <button className={styles.payButton} type="submit">
            Thanh toán
          </button>
        </form>
      </aside>
    </div>
  );
};

export default SeatSelection;
