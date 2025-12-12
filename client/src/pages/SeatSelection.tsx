import { type FormEvent, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "../styles/SeatSelection.module.css";
import { Phone, User, Mail, MapPin } from "lucide-react";

type SeatType = "normal" | "vip";

type SeatStatus = "available" | "booked";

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
  tripId: string;
  busId: string;
  routeLabel: string;
  departureLabel: string;
  arrivalLabel?: string;
  busPlate: string;
  seatPrices: Record<SeatType, number>;
  pickUpStations: StationOption[];
  dropOffStations: StationOption[];
  defaultPickUpStationId?: string;
  defaultDropOffStationId?: string;
  seatMapId: string;
  paymentId: string;
};

type SeatMapPayload = {
  id: string;
  scheduleId: string;
  seatLayout: string[][];
  seatCatalog: Seat[];
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";
const SCHEDULE_ID = "schedule-hanoi-danang-20251212";

const SeatSelection = () => {
  const navigate = useNavigate();
  const [scheduleData, setScheduleData] = useState<SchedulePayload | null>(null);
  const [seatMapData, setSeatMapData] = useState<SeatMapPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [phone, setPhone] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [pickUpStation, setPickUpStation] = useState("");
  const [dropOffStation, setDropOffStation] = useState("");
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

  useEffect(() => {
    const fetchSchedule = async () => {
      try {
        setLoading(true);
        const [scheduleResponse, seatMapResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/schedules/${SCHEDULE_ID}`),
          fetch(`${API_BASE_URL}/seatMaps?scheduleId=${SCHEDULE_ID}`),
        ]);

        if (!scheduleResponse.ok) {
          throw new Error(`Failed to load schedule ${scheduleResponse.status}`);
        }

        if (!seatMapResponse.ok) {
          throw new Error(`Failed to load seat map ${seatMapResponse.status}`);
        }

        const schedule = (await scheduleResponse.json()) as SchedulePayload;
        const seatMaps = (await seatMapResponse.json()) as SeatMapPayload[];
        const seatMap = seatMaps[0];

        if (!seatMap) {
          throw new Error("No seat map found for schedule");
        }

        setScheduleData(schedule);
        setSeatMapData(seatMap);
        setPickUpStation(
          schedule.defaultPickUpStationId ?? schedule.pickUpStations[0]?.id ?? ""
        );
        setDropOffStation(
          schedule.defaultDropOffStationId ?? schedule.dropOffStations[0]?.id ?? ""
        );
        setFetchError("");
      } catch (error) {
        console.error("SeatSelection load error", error);
        setFetchError("Không thể tải dữ liệu lịch trình. Vui lòng thử lại sau.");
      } finally {
        setLoading(false);
      }
    };

    void fetchSchedule();
  }, []);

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

  const seatPrices = scheduleData?.seatPrices ?? { normal: 0, vip: 0 };
  const seatColumns = seatMapData?.seatLayout ?? [];
  const pickUpStations = scheduleData?.pickUpStations ?? [];
  const dropOffStations = scheduleData?.dropOffStations ?? [];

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
    : !/^\d+$/.test(trimmedPhone)
    ? "Số điện thoại chỉ được chứa chữ số."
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
    if (!seat || seat.status === "booked") {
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
        setFormError(`Mỗi lần đặt chỉ tối đa ${MAX_SELECTION} vé. Vui lòng bỏ bớt ghế đã chọn.`);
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
      setFormError(`Mỗi lần đặt chỉ tối đa ${MAX_SELECTION} vé. Vui lòng bỏ bớt ghế đã chọn.`);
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

    const pickUpStationLabel =
      pickUpStations.find((station) => station.id === pickUpStation)?.label ?? pickUpStation;
    const dropOffStationLabel =
      dropOffStations.find((station) => station.id === dropOffStation)?.label ?? dropOffStation;

    navigate("/payment", {
      state: {
        scheduleId: scheduleData.id,
        paymentId: scheduleData.paymentId,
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
        <p>Đang tải dữ liệu lịch trình...</p>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className={styles.pageWrapper}>
        <p className={styles.formError}>{fetchError}</p>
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
                      seat.status === "booked"
                        ? styles.seatBooked
                        : isSelected
                        ? styles.seatSelected
                        : styles.seatAvailable;

                    return (
                      <button
                        key={seat.id}
                        type="button"
                        className={`${styles.seatButton} ${seatStatusClass}`}
                        disabled={seat.status === "booked"}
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
                placeholder="Nhập email (nếu có)"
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
              <select
                className={styles.selectField}
                value={pickUpStation}
                onChange={(event) => setPickUpStation(event.target.value)}
              >
                {pickUpStations.map((station) => (
                  <option key={station.id} value={station.id}>
                    {station.label}
                  </option>
                ))}
              </select>
            </div>
          </label>

          <label className={styles.formControl}>
            <span>Điểm trả</span>
            <div className={styles.inputWrapper}>
              <MapPin className={styles.inputIcon} size={18} aria-hidden="true" />
              <select
                className={styles.selectField}
                value={dropOffStation}
                onChange={(event) => setDropOffStation(event.target.value)}
              >
                {dropOffStations.map((station) => (
                  <option key={station.id} value={station.id}>
                    {station.label}
                  </option>
                ))}
              </select>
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

          {formError && <p className={styles.formError}>{formError}</p>}

          <button className={styles.payButton} type="submit">
            Thanh toán
          </button>
        </form>
      </aside>
    </div>
  );
};

export default SeatSelection;
