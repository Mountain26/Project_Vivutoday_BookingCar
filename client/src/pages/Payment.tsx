import LoadingState from "../components/LoadingState";
import { API_BASE_URL } from "../api/config";
import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { getPaymentProviders } from "../api/paymentProviderApi";
import { useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import styles from "../styles/Payment.module.css";
import { rememberTicket } from "../api/http";
import { useRef } from "react";

export type SeatInfo = {
  id: string;
  label: string;
  type: "normal" | "vip";
};

export type StationInfo = {
  id: string;
  label: string;
  address?: string;
  time?: string;
};

export type PassengerInfo = {
  phone: string;
  fullName: string;
  email?: string;
  pickUpStation: string;
  dropOffStation: string;
  pickUpStationId?: string;
  dropOffStationId?: string;
};

type LocationState = {
  scheduleId: string;
  selectedSeats: SeatInfo[];
  totalAmount: number;
  passengerInfo: PassengerInfo;
};

export type SchedulePayload = {
  id: string;
  tripId: string;
  busId: string;
  routeLabel: string;
  departureLabel: string;
  arrivalLabel?: string;
  busPlate: string;
  pickUpStations: StationInfo[];
  dropOffStations: StationInfo[];
};

type RawSchedulePayload = Partial<SchedulePayload> & {
  routeName?: string;
  departureTime?: string;
  arrivalTime?: string;
  vehiclePlate?: string;
  date?: string;
  routeId?: string | number;
  vehicleId?: string | number;
};

type TicketStatus = "pending_payment" | "waiting_confirmation" | "paid" | "cancelled" | "expired";


type PaymentMethod = {
  id: string;
  name?: string;
  code?: string;
  label?: string;
  description?: string;
  logo?: string;
  apiKey?: string;
  secretKey?: string;
  isActive?: boolean;
  fees?: number;
  qrCodeUrl?: string;
  active?: boolean;
};

type PaymentRecord = {
  id: string;
  ticketId: string;
  paymentMethodId: string;
  status: "pending" | "success" | "failed";
  amount: number;
  qrCodeUrl?: string | null;
  providerResult?: unknown;
  instructions?: string;
  accountNumber?: string;
  accountName?: string;
  bankName?: string;
  createdAt: string;
  updatedAt: string;
};

export type TicketRecord = {
  id: string;
  ticketCode: string;
  scheduleId: string;
  seats: SeatInfo[];
  totalAmount: number;
  passengerInfo: PassengerInfo;
  status: TicketStatus;
  holdExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  paymentId: string;
  accessToken?: string;
};




const formatCurrency = (value: number) =>
  value.toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  });

const normalizeStations = (stations?: StationInfo[]): StationInfo[] =>
  Array.isArray(stations) ? stations : [];

const stringFromValue = (value: unknown): string | undefined => {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return undefined;
};

const stringWithFallback = (value: unknown, fallback: string): string =>
  stringFromValue(value) ?? fallback;

const formatDateTimeLabel = (time?: unknown, date?: unknown): string | undefined => {
  const timeText = stringFromValue(time);
  const dateText = stringFromValue(date);

  if (timeText && dateText) {
    return `${timeText} • ${dateText}`;
  }

  return timeText ?? dateText ?? undefined;
};


const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | undefined;

  const seats = state?.selectedSeats ?? [];
  const amount = state?.totalAmount ?? 0;
  const checkoutKey = `vivu-checkout:${location.key}`;
  const [initialRequestKey] = useState(() => {
    const saved = sessionStorage.getItem(`${checkoutKey}:request`);
    const key = saved || crypto.randomUUID();
    sessionStorage.setItem(`${checkoutKey}:request`, key);
    return key;
  });
  const requestKey = useRef(initialRequestKey);
  const submitLock = useRef(false);
  const scheduleId = state?.scheduleId;
  const hasState = Boolean(state);

  const [scheduleInfo, setScheduleInfo] = useState<SchedulePayload | null>(null);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [ticketRecord, setTicketRecord] = useState<TicketRecord | null>(() => {
    const saved = sessionStorage.getItem(checkoutKey);
    try { return saved ? JSON.parse(saved) : null; } catch { return null; }
  });
  const [paymentRecord, setPaymentRecord] = useState<PaymentRecord | null>(null);
  // Trạng thái order (chuẩn hóa, chỉ lấy từ order)
  const [orderStatus, setOrderStatus] = useState<"pending" | "confirmed" | "cancelled" | null>(null);
    // Persist ticketRecord và status vào localStorage khi thay đổi
    useEffect(() => {
      if (ticketRecord) {
        sessionStorage.setItem(checkoutKey, JSON.stringify(ticketRecord));
      } else {
        sessionStorage.removeItem(checkoutKey);
      }
    }, [ticketRecord, checkoutKey]);

  const [loading, setLoading] = useState(Boolean(state));
  const [fetchError, setFetchError] = useState("");
  const [creatingHold, setCreatingHold] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [nowTick, setNowTick] = useState(Date.now());

  useEffect(() => {
    if (!scheduleId) {
      setLoading(false);
      if (hasState) {
        setFetchError("Thiếu thông tin lịch trình.");
      }
      return;
    }

    let cancelled = false;

    const fetchData = async () => {
      try {
        const [scheduleResponse, providers] = await Promise.all([
          axios.get(`${API_BASE_URL}/schedules/${scheduleId}`),
          getPaymentProviders(),
        ]);

        const schedule = scheduleResponse.data as RawSchedulePayload;
        const normalizedSchedule: SchedulePayload = {
          ...schedule,
          id: stringWithFallback(schedule.id, scheduleId ?? ""),
          tripId: stringWithFallback(schedule.tripId ?? schedule.routeId, scheduleId ?? ""),
          busId: stringWithFallback(schedule.busId ?? schedule.vehicleId, scheduleId ?? ""),
          routeLabel: stringWithFallback(schedule.routeLabel ?? schedule.routeName, "Chuyến xe"),
          departureLabel: stringWithFallback(
            schedule.departureLabel ?? formatDateTimeLabel(schedule.departureTime, schedule.date),
            "Chưa cập nhật thời gian khởi hành"
          ),
          arrivalLabel:
            schedule.arrivalLabel ??
            formatDateTimeLabel(schedule.arrivalTime, schedule.date) ??
            undefined,
          busPlate: stringWithFallback(
            schedule.busPlate ?? schedule.vehiclePlate,
            "Đang cập nhật biển số"
          ),
          pickUpStations: normalizeStations(schedule.pickUpStations),
          dropOffStations: normalizeStations(schedule.dropOffStations),
        };
        // Lấy các provider đang hoạt động
        const activeProviders = (providers as import("../api/paymentProviderApi").PaymentProvider[]).filter((p) => p.isActive);
        // Map sang format PaymentMethod cũ nếu cần
        const methods: PaymentMethod[] = activeProviders.map((p) => ({
          id: p.id,
          label: p.name,
          description: p.description,
          logo: p.logo,
          fees: p.fees,
        }));

        if (cancelled) {
          return;
        }

        setScheduleInfo(normalizedSchedule);
        setPaymentMethods(methods);
        setSelectedMethodId((previous) => {
          if (previous && methods.some((method) => method.id === previous)) {
            return previous;
          }
          return methods[0]?.id ?? null;
        });
        setFetchError(methods.length ? "" : "Hiện chưa có hình thức thanh toán được cấu hình.");
      } catch (error) {
        console.error("Payment load error", error);
        if (!cancelled) {
          setFetchError("Không thể tải thông tin thanh toán. Vui lòng thử lại sau.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void fetchData();

    return () => {
      cancelled = true;
    };
  }, [scheduleId, hasState]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const status = ticketRecord?.status;
  const statusToneClass = () => {
    if (!status) {
      return styles.statusPending;
    }
    if (status === "pending_payment") {
      return styles.statusPending;
    }
    if (status === "waiting_confirmation") {
      return styles.statusReview;
    }
    if (status === "paid") {
      return styles.statusSuccess;
    }
    if (status === "cancelled") {
      return styles.statusCancelled;
    }
    if (status === "expired") {
      return styles.statusExpired;
    }
    return styles.statusPending;
  };

  const selectedMethod = paymentMethods.find((method) => method.id === selectedMethodId) ?? null;

  const pickUpStationDetail = useMemo(() => {
    if (!scheduleInfo || !state?.passengerInfo?.pickUpStationId) {
      return undefined;
    }
    return scheduleInfo.pickUpStations?.find(
      (station) => station.id === state.passengerInfo?.pickUpStationId
    );
  }, [scheduleInfo, state?.passengerInfo?.pickUpStationId]);

  const dropOffStationDetail = useMemo(() => {
    if (!scheduleInfo || !state?.passengerInfo?.dropOffStationId) {
      return undefined;
    }
    return scheduleInfo.dropOffStations?.find(
      (station) => station.id === state.passengerInfo?.dropOffStationId
    );
  }, [scheduleInfo, state?.passengerInfo?.dropOffStationId]);

  const holdCountdown = useMemo(() => {
    if (!ticketRecord?.holdExpiresAt) {
      return null;
    }
    const diff = Date.parse(ticketRecord.holdExpiresAt) - nowTick;
    if (Number.isNaN(diff) || diff <= 0) {
      return "00:00";
    }
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  }, [ticketRecord?.holdExpiresAt, nowTick]);

  const handleSelectPayment = (optionId: string) => {
    if (creatingHold || confirming) {
      return;
    }

    const nextPayment = paymentMethods.find((method) => method.id === optionId);
    if (!nextPayment) {
      return;
    }

    if (ticketRecord && ["pending_payment", "waiting_confirmation"].includes(ticketRecord.status)) {
      void Swal.fire({
        icon: "info",
        title: "Không thể đổi phương thức",
        text: "Vui lòng hủy yêu cầu hiện tại trước khi chọn phương thức khác.",
        confirmButtonText: "Đóng",
      });
      return;
    }

    setSelectedMethodId(optionId);
  };

  const handleCreateTicket = async () => {
    if (submitLock.current || !state || !scheduleInfo || !selectedMethodId) {
      return;
    }

    if (!seats.length || amount <= 0) {
      void Swal.fire({
        icon: "warning",
        title: "Chưa đủ thông tin",
        text: "Vui lòng kiểm tra lại ghế và giá vé.",
        confirmButtonText: "Đóng",
      });
      return;
    }

    try {
      submitLock.current = true;
      setCreatingHold(true);
      const response = await axios.post(`${API_BASE_URL}/tickets`, {
        scheduleId: scheduleInfo.id,
        seatIds: seats.map((seat) => seat.id),
        passengerInfo: state.passengerInfo,
        totalAmount: amount,
        paymentMethodId: selectedMethodId,
      }, { headers: { "Idempotency-Key": requestKey.current } });

      const payload = response.data as {
        ticket: TicketRecord;
        payment: PaymentRecord;
        paymentMethod: PaymentMethod;
      };

      // Xóa cache localStorage để luôn lấy trạng thái mới nhất từ API
      sessionStorage.removeItem(checkoutKey);
      localStorage.removeItem("vivu_ticketStatus");
      rememberTicket(payload.ticket);
      setTicketRecord(payload.ticket);
      setPaymentRecord(payload.payment);
      setSelectedMethodId(payload.payment.paymentMethodId);

      await Swal.fire({
        icon: "success",
        title: "Đã giữ ghế thành công",
        text: "Vui lòng hoàn tất thanh toán trong thời gian giữ chỗ.",
        confirmButtonText: "Đóng",
      });
    } catch (error) {
      console.error("Create ticket failed", error);
      let message = "Ghế đã được khách khác chọn. Vui lòng thử lại.";
      if (axios.isAxiosError(error)) {
        message = error.response?.data?.message || `Không thể giữ ghế (mã lỗi ${error.response?.status})`;
      } else if (error instanceof Error) {
        message = error.message;
      }
      await Swal.fire({
        icon: "error",
        title: "Không thể giữ ghế",
        text: message,
        confirmButtonText: "Đóng",
      });
    } finally {
      submitLock.current = false;
      setCreatingHold(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!ticketRecord || !paymentRecord || confirming || cancelling) {
      return;
    }

    try {
      setConfirming(true);
      const response = await axios.post(`${API_BASE_URL}/tickets/${ticketRecord.id}/confirm-payment`, { status: "success" });

      const payload = response.data as {
        ticket: TicketRecord;
        payment: PaymentRecord;
      };

      rememberTicket(payload.ticket);
      setTicketRecord(payload.ticket);
      setPaymentRecord(payload.payment);
      // ...existing code...

      await Swal.fire({
        icon: "success",
        title: "Đã gửi xác nhận thanh toán",
        text: "Vui lòng đợi nhà xe xác nhận giao dịch.",
        confirmButtonText: "Đóng",
      });
    } catch (error) {
      console.error("Confirm payment failed", error);
      let message = "Vui lòng thử lại sau.";
      if (axios.isAxiosError(error)) {
        message = error.response?.data?.message || `Không thể xác nhận thanh toán (mã lỗi ${error.response?.status})`;
      } else if (error instanceof Error) {
        message = error.message;
      }
      await Swal.fire({
        icon: "error",
        title: "Không thể xác nhận",
        text: message,
        confirmButtonText: "Đóng",
      });
    } finally {
      setConfirming(false);
    }
  };

  const handleCancelTicket = async () => {
    if (!ticketRecord || cancelling || confirming) {
      return;
    }

    try {
      setCancelling(true);
      await axios.post(`${API_BASE_URL}/tickets/${ticketRecord.id}/cancel`);
      setTicketRecord(null);
      setPaymentRecord(null);
      requestKey.current = crypto.randomUUID();
      sessionStorage.setItem(`${checkoutKey}:request`, requestKey.current);

      await Swal.fire({
        icon: "success",
        title: "Đã hủy yêu cầu",
        text: "Giữ ghế đã được giải phóng.",
        confirmButtonText: "Đóng",
      });
    } catch (error) {
      console.error("Cancel ticket failed", error);
      let message = "Vui lòng thử lại sau.";
      if (axios.isAxiosError(error)) {
        message = error.response?.data?.message || `Không thể hủy vé (mã lỗi ${error.response?.status})`;
      } else if (error instanceof Error) {
        message = error.message;
      }
      await Swal.fire({
        icon: "error",
        title: "Không thể hủy",
        text: message,
        confirmButtonText: "Đóng",
      });
    } finally {
      setCancelling(false);
    }
  };

  const handleBack = async () => {
    if (ticketRecord && ["pending_payment", "waiting_confirmation"].includes(ticketRecord.status)) {
      const result = await Swal.fire({
        icon: "warning",
        title: "Rời trang thanh toán?",
        text: "Bạn sẽ mất giữ ghế nếu quay lại. Tiếp tục?",
        showCancelButton: true,
        confirmButtonText: "Tiếp tục",
        cancelButtonText: "Ở lại",
      });
      if (!result.isConfirmed) {
        return;
      }
      try {
        await axios.post(`${API_BASE_URL}/tickets/${ticketRecord.id}/cancel`);
      } catch (error) {
        console.error("Auto cancel on back failed", error);
      }
    }

    if (!state) {
      navigate("/seat-selection");
      return;
    }

    const seatIds = seats.map((seat) => seat.id);
    const passengerState = {
      phone: state.passengerInfo.phone,
      fullName: state.passengerInfo.fullName,
      email: state.passengerInfo.email,
      pickUpStationId: state.passengerInfo.pickUpStationId,
      dropOffStationId: state.passengerInfo.dropOffStationId,
    };

    navigate("/seat-selection", {
      state: {
        ...(scheduleInfo?.id ? { scheduleId: scheduleInfo.id } : scheduleId ? { scheduleId } : {}),
        ...(seatIds.length ? { selectedSeatIds: seatIds } : {}),
        passengerInfo: passengerState,
      },
    });
  };

  useEffect(() => {
    if (!ticketRecord?.id) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const { data } = await axios.get<{ ticket: TicketRecord; payment: PaymentRecord }>(`${API_BASE_URL}/tickets/${ticketRecord.id}`);
        if (cancelled) return;
        rememberTicket(data.ticket);
        setTicketRecord(data.ticket);
        setPaymentRecord(data.payment);
        setOrderStatus(data.ticket.status === 'paid' ? 'confirmed' : ['cancelled', 'expired'].includes(data.ticket.status) ? 'cancelled' : data.ticket.status === 'waiting_confirmation' ? 'pending' : null);
      } catch { /* Keep the last known status and retry on the next poll. */ }
    };
    void poll();
    const timer = window.setInterval(poll, 5000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [ticketRecord?.id]);

  const handleViewTicket = () => {
    if (!ticketRecord || !scheduleInfo || orderStatus !== "confirmed") {
      void Swal.fire({
        icon: "info",
        title: "Vé chưa khả dụng",
        text: "Vui lòng hoàn tất thanh toán hoặc chờ nhà xe xác nhận.",
        confirmButtonText: "Đóng",
      });
      return;
    }

    const passengerInfo = state?.passengerInfo;
    if (!passengerInfo) {
      return;
    }

    const pickUpInfo: StationInfo =
      pickUpStationDetail ?? {
        id: passengerInfo.pickUpStationId ?? "custom-pick",
        label: passengerInfo.pickUpStation,
      };
    const dropOffInfo: StationInfo =
      dropOffStationDetail ?? {
        id: passengerInfo.dropOffStationId ?? "custom-drop",
        label: passengerInfo.dropOffStation,
      };

    navigate(`/booking-success?ticketId=${ticketRecord.id}`, {
      state: {
        ticket: ticketRecord,
        schedule: scheduleInfo,
        passengerInfo,
        seats: ticketRecord.seats,
        totalAmount: ticketRecord.totalAmount,
        pickUpStation: pickUpInfo,
        dropOffStation: dropOffInfo,
      },
    });
  };

  if (!state) {
    return (
      <div className={styles.missingState}>
        <div className={styles.missingCard}>
          <h2>Chưa có thông tin thanh toán</h2>
          <p>Vui lòng chọn ghế và nhập thông tin khách hàng trước khi tới bước thanh toán.</p>
          <button type="button" onClick={() => navigate("/ticket") }>
            Quay lại chọn ghế
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.missingState}>
        <div className={styles.missingCard}>
          <LoadingState variant="inline" label="Đang tải thông tin thanh toán" />
          <p>Vui lòng chờ trong giây lát.</p>
        </div>
      </div>
    );
  }

  if (fetchError || !scheduleInfo) {
    return (
      <div className={styles.missingState}>
        <div className={styles.missingCard}>
          <h2>Không thể tải dữ liệu</h2>
          <p>{fetchError || "Vui lòng thử lại hoặc quay lại chọn ghế."}</p>
          <button type="button" onClick={handleBack}>
            Quay lại chọn ghế
          </button>
        </div>
      </div>
    );
  }

  const ticketStatus = ticketRecord?.status ?? null;
  const ticketIsActive =
    ticketRecord && ["pending_payment", "waiting_confirmation"].includes(ticketRecord.status);
  const isPendingPayment = ticketStatus === "pending_payment";
  const isWaitingConfirmation = ticketStatus === "waiting_confirmation";

  const canStartNewHold =
    !ticketIsActive && !creatingHold && seats.length > 0 && amount > 0 && Boolean(selectedMethod);

  let primaryActionLabel = "Giữ ghế & thanh toán";
  let primaryActionDisabled = !canStartNewHold;
  let primaryActionHandler: () => Promise<void> | void = handleCreateTicket;

  if (creatingHold && !ticketRecord) {
    primaryActionLabel = "Đang giữ ghế...";
    primaryActionDisabled = true;
    primaryActionHandler = () => undefined;
  }

  if (ticketRecord) {
    if (isPendingPayment) {
      primaryActionLabel = confirming ? "Đang xác nhận..." : "Tôi đã thanh toán";
      primaryActionDisabled = !paymentRecord || confirming || cancelling || holdCountdown === "00:00" || !(paymentRecord.qrCodeUrl || paymentRecord.accountNumber || paymentRecord.instructions);
      primaryActionHandler = handleConfirmPayment;
    } else if (isWaitingConfirmation) {
      primaryActionLabel = "Chờ nhà xe xác nhận";
      primaryActionDisabled = true;
      primaryActionHandler = () => undefined;
    } else {
      primaryActionLabel =
        ticketStatus === "paid"
          ? "Đã thanh toán"
          : ticketStatus === "cancelled"
          ? "Đã hủy"
          : "Đã hết hạn";
      primaryActionDisabled = true;
      primaryActionHandler = () => undefined;
    }
  }

  // Đã loại bỏ khai báo trùng, chỉ giữ canViewTicketOrder phía trên
  // Đã loại bỏ khai báo trùng, chỉ giữ canCancelHold phía trên

  // Map trạng thái order sang UI
  const ORDER_STATUS_LABEL: Record<string, string> = {
    pending: "Chờ nhà xe xác nhận",
    confirmed: "Nhà xe đã xác nhận",
    cancelled: "Đã hủy",
  };
  const statusDisplay = ticketRecord?.status === "pending_payment" ? "Đang giữ ghế, chờ thanh toán" : ticketRecord?.status === "expired" ? "Đã hết hạn giữ chỗ" : orderStatus ? ORDER_STATUS_LABEL[orderStatus] : "Chưa tạo yêu cầu";
  // QR code only shows after ticket is held (paymentRecord exists and status is pending_payment)
    const showQRCode = Boolean(paymentRecord?.qrCodeUrl && ticketRecord?.status === "pending_payment");
    // Chỉ hiện nút xem vé khi order đã xác nhận
    const canViewTicket = orderStatus === "confirmed";
    // Chỉ hiện nút hủy khi ticket đang chờ thanh toán
    const canCancelHold = ticketRecord?.status === "pending_payment" && !cancelling;
  // Ensure qrImageSource is string or undefined, never null
  const qrImageSource = (paymentRecord?.qrCodeUrl ?? undefined) || undefined;
  // Show tick after user confirms payment (status is waiting_confirmation)
  const showTick = orderStatus === "pending";

  return (
    <div className={styles.wrapper}>
      <div className={styles.leftColumn}>
        <section className={styles.infoCard}>
          <div className={`${styles.infoCardHeader} ${styles.tripHeader}`}>
            <div>
              <h1 className="h1">Thông tin chuyến</h1>
              <p className={styles.routeText}>{scheduleInfo.routeLabel}</p>
            </div>
            <span className={styles.plateBadge}>{scheduleInfo.busPlate}</span>
          </div>
          <div className={styles.tripDetails}>
            <div className={styles.tripMeta}>
              <span className={styles.metaLabel}>Thời gian</span>
              <span className={styles.metaValue}>{scheduleInfo.departureLabel}</span>
            </div>
            <div className={styles.tripMeta}>
              <span className={styles.metaLabel}>Điểm đón</span>
              <div className={styles.metaContent}>
                <div className={styles.metaPrimary}>
                  <span className={styles.metaValue}>
                    {pickUpStationDetail?.label ?? state.passengerInfo.pickUpStation}
                  </span>
                  {pickUpStationDetail?.time ? (
                    <span className={styles.metaBadge}>{pickUpStationDetail.time}</span>
                  ) : null}
                </div>
                {pickUpStationDetail?.address ? (
                  <span className={styles.metaAddress}>{pickUpStationDetail.address}</span>
                ) : null}
              </div>
            </div>
            <div className={styles.tripMeta}>
              <span className={styles.metaLabel}>Điểm trả</span>
              <div className={styles.metaContent}>
                <div className={styles.metaPrimary}>
                  <span className={styles.metaValue}>
                    {dropOffStationDetail?.label ?? state.passengerInfo.dropOffStation}
                  </span>
                  {dropOffStationDetail?.time ? (
                    <span className={styles.metaBadge}>{dropOffStationDetail.time}</span>
                  ) : null}
                </div>
                {dropOffStationDetail?.address ? (
                  <span className={styles.metaAddress}>{dropOffStationDetail.address}</span>
                ) : null}
              </div>
            </div>
            <div className={styles.tripMeta}>
              <span className={styles.metaLabel}>Ghế đã chọn</span>
              <div className={styles.metaContent}>
                {seats.length ? (
                  <>
                    <div className={styles.selectedSeatChips}>
                      {seats.map((seat) => (
                        <span key={seat.id} className={styles.seatChip}>
                          <span>{seat.label}</span>
                          <span className={styles.seatChipType}>
                            {seat.type === "vip" ? "VIP" : "Thường"}
                          </span>
                        </span>
                      ))}
                    </div>
                    <span className={styles.metaHint}>{seats.length} ghế đã chọn</span>
                  </>
                ) : (
                  <span className={styles.metaValue}>Chưa có ghế.</span>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className={styles.infoCard}>
          <div className={styles.infoCardHeader}>
            <h2>Thông tin liên hệ</h2>
          </div>
          <div className={styles.passengerDetails}>
            <div>
              <span className={styles.detailLabel}>Họ và tên</span>
              <strong>{state.passengerInfo.fullName}</strong>
            </div>
            <div>
              <span className={styles.detailLabel}>Số điện thoại</span>
              <strong>{state.passengerInfo.phone}</strong>
            </div>
            <div>
              <span className={styles.detailLabel}>Email</span>
              <strong>{state.passengerInfo.email ?? "-"}</strong>
            </div>
          </div>
        </section>
      </div>

      <div className={styles.rightColumn}>
        <section className={styles.paymentCard}>
          <div className={styles.paymentHeader}>
            <div>
              <h2>Chọn phương thức thanh toán</h2>
              <p>Quét mã QR sau khi chọn nhà cung cấp phù hợp.</p>
            </div>
            {selectedMethod ? (
              <span className={styles.activeProviderBadge}>{selectedMethod.label}</span>
            ) : null}
          </div>
          <div className={styles.paymentMethods}>
            {paymentMethods.map((method) => {
              const isActive = method.id === selectedMethodId;
              const logoUrl = method.logo && method.logo.trim() ? method.logo : undefined;
              return (
                <button
                  key={method.id}
                  type="button"
                  className={`${styles.paymentMethod} ${isActive ? styles.paymentMethodActive : ""}`}
                  onClick={() => handleSelectPayment(method.id)}
                  disabled={creatingHold || confirming}
                  aria-pressed={isActive}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt={method.label || 'Logo'}
                        style={{ width: 28, height: 28, objectFit: 'contain', borderRadius: 6, background: '#f3f4f6', marginRight: 8 }}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = 'https://res.cloudinary.com/dcew6wv4a/image/upload/v1717140000/default_payment_logo.png';
                        }}
                      />
                    ) : (
                      <img
                        src={'https://res.cloudinary.com/dcew6wv4a/image/upload/v1717140000/default_payment_logo.png'}
                        alt="No logo"
                        style={{ width: 28, height: 28, objectFit: 'contain', borderRadius: 6, background: '#f3f4f6', marginRight: 8 }}
                      />
                    )}
                    <span className={styles.paymentMethodName}>{method.label}</span>
                  </span>
                  {method.description ? (
                    <span className={styles.paymentMethodDescription}>{method.description}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {ticketRecord && <p style={{overflowWrap: 'anywhere'}}>Mã vé: <strong>{ticketRecord.ticketCode}</strong></p>}
          {paymentRecord && ticketRecord?.status === 'pending_payment' && <div className={styles.statusHint}>
            {paymentRecord.bankName && <p>Ngân hàng: <strong>{paymentRecord.bankName}</strong></p>}
            {paymentRecord.accountNumber && <p>Số tài khoản: <strong>{paymentRecord.accountNumber}</strong></p>}
            {paymentRecord.accountName && <p>Người nhận: <strong>{paymentRecord.accountName}</strong></p>}
            {paymentRecord.instructions && <p style={{whiteSpace: 'pre-wrap'}}>{paymentRecord.instructions}</p>}
            {!paymentRecord.qrCodeUrl && !paymentRecord.accountNumber && !paymentRecord.instructions && <p>Phương thức này chưa có thông tin nhận tiền. Vui lòng liên hệ nhà xe hoặc hủy yêu cầu để chọn phương thức khác.</p>}
            <p>Nội dung thanh toán: {ticketRecord.ticketCode}</p>
          </div>}
          {/* Show QR code only after holding seat, and tick after confirming payment */}
          {showQRCode && qrImageSource ? (
            <img src={qrImageSource} alt="QR thanh toán" className={styles.qrImage} />
          ) : null}
          {showTick ? (
            <div className={styles.tickContainer}>
              <svg width="80" height="80" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="40" cy="40" r="40" fill="#4CAF50"/>
                <path d="M24 42L36 54L56 34" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <div className={styles.tickMessage}>
                Bạn đã xác nhận thanh toán, vui lòng chờ nhà xe xác nhận!
              </div>
            </div>
          ) : null}
          <div className={`${styles.statusBox} ${statusToneClass()}`}>
            <span>Trạng thái</span>
            <strong>{statusDisplay}</strong>
          </div>
          {ticketRecord?.holdExpiresAt && status === "pending_payment" ? (
            <div className={styles.statusHint}>
              Giữ ghế còn: <strong>{holdCountdown}</strong>
            </div>
          ) : null}
          {status === "waiting_confirmation" ? (
            <div className={styles.statusHint}>Vui lòng đợi nhà xe xác nhận giao dịch.</div>
          ) : null}
          {status === "paid" ? (
            <div className={styles.statusHint}>Nhà xe đã xác nhận và hoàn tất giao dịch.</div>
          ) : null}
          <div className={styles.totalSummary}>
            <span>Tổng tiền</span>
            <strong>{formatCurrency(ticketRecord?.totalAmount ?? amount)}</strong>
          </div>
          <div className={styles.actions}>
            {/* Chỉ hiển thị 1 nút chính: giữ ghế/thanh toán hoặc xác nhận hoặc đã thanh toán */}
            {(!ticketRecord || isPendingPayment) && (
              <button
                type="button"
                className={styles.confirmButton}
                onClick={() => {
                  void primaryActionHandler();
                }}
                disabled={primaryActionDisabled}
              >
                {primaryActionLabel}
              </button>
            )}
            {/* Khi order đã xác nhận, chỉ hiện nút xem vé */}
            {canViewTicket && (
              <button
                type="button"
                className={styles.viewTicketButton}
                onClick={handleViewTicket}
              >
                Xem vé
              </button>
            )}
            {/* Nút hủy chỉ hiện khi ticket đang chờ thanh toán */}
            {canCancelHold && (
              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => {
                  void handleCancelTicket();
                }}
                disabled={cancelling}
              >
                {cancelling ? "Đang hủy..." : "Hủy yêu cầu"}
              </button>
            )}
            <button type="button" className={styles.backButton} onClick={() => void handleBack()}>
              Quay lại chọn ghế
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Payment;
