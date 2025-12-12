import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import styles from "../styles/Payment.module.css";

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
  paymentId?: string;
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

type PaymentPayload = {
  id: string;
  scheduleId: string;
  provider: string;
  methodCode?: string;
  description?: string;
  qrCodeUrl: string;
  pendingLabel: string;
  reviewLabel: string;
  successLabel: string;
};

export type TicketRecord = {
  id?: number | string;
  ticketCode: string;
  scheduleId: string;
  paymentId: string;
  seats: SeatInfo[];
  totalAmount: number;
  passengerInfo: PassengerInfo;
  status: string;
  createdAt: string;
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";

const formatCurrency = (value: number) =>
  value.toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  });

const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | undefined;

  const seats = state?.selectedSeats ?? [];
  const amount = state?.totalAmount ?? 0;
  const scheduleId = state?.scheduleId;
  const paymentId = state?.paymentId;
  const hasState = Boolean(state);

  const [scheduleInfo, setScheduleInfo] = useState<SchedulePayload | null>(null);
  const [paymentOptions, setPaymentOptions] = useState<PaymentPayload[]>([]);
  const [paymentDetails, setPaymentDetails] = useState<PaymentPayload | null>(null);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(Boolean(state));
  const [fetchError, setFetchError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [ticketRecord, setTicketRecord] = useState<TicketRecord | null>(null);

  useEffect(() => {
    if (!scheduleId) {
      setLoading(false);
      if (hasState) {
        setFetchError("Thiếu thông tin lịch trình.");
      }
      return;
    }

    let ignore = false;

    const fetchData = async () => {
      try {
        const [scheduleResponse, paymentsResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/schedules/${scheduleId}`),
          fetch(`${API_BASE_URL}/payments?scheduleId=${scheduleId}`),
        ]);

        if (!scheduleResponse.ok) {
          throw new Error(`Failed to load schedule ${scheduleResponse.status}`);
        }

        if (!paymentsResponse.ok) {
          throw new Error(`Failed to load payments ${paymentsResponse.status}`);
        }

        const schedule = (await scheduleResponse.json()) as SchedulePayload;
        const payments = (await paymentsResponse.json()) as PaymentPayload[];

        if (ignore) {
          return;
        }

        if (!payments.length) {
          setScheduleInfo(schedule);
          setPaymentOptions([]);
          setPaymentDetails(null);
          setTicketRecord(null);
          setFetchError("Hiện chưa có hình thức thanh toán được cấu hình.");
          return;
        }

        const defaultPayment =
          (paymentId ? payments.find((option) => option.id === paymentId) : undefined) ??
          payments[0];

        if (!defaultPayment) {
          throw new Error("Missing default payment option");
        }

        setScheduleInfo(schedule);
        setPaymentOptions(payments);
        setPaymentDetails(defaultPayment);
        setStatus(defaultPayment.pendingLabel);
        setTicketRecord(null);
        setFetchError("");
      } catch (error) {
        console.error("Payment load error", error);
        if (!ignore) {
          setFetchError("Không thể tải thông tin thanh toán. Vui lòng thử lại sau.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    void fetchData();

    return () => {
      ignore = true;
    };
  }, [scheduleId, paymentId, hasState]);

  const statusToneClass = () => {
    if (!paymentDetails) {
      return styles.statusPending;
    }
    if (status === paymentDetails.pendingLabel) {
      return styles.statusPending;
    }
    if (status === paymentDetails.successLabel) {
      return styles.statusSuccess;
    }
    return styles.statusReview;
  };

  const pickUpStationDetail = useMemo(() => {
    if (!scheduleInfo || !state?.passengerInfo.pickUpStationId) {
      return undefined;
    }
    return scheduleInfo.pickUpStations.find(
      (station) => station.id === state.passengerInfo.pickUpStationId
    );
  }, [scheduleInfo, state?.passengerInfo?.pickUpStationId]);

  const dropOffStationDetail = useMemo(() => {
    if (!scheduleInfo || !state?.passengerInfo.dropOffStationId) {
      return undefined;
    }
    return scheduleInfo.dropOffStations.find(
      (station) => station.id === state.passengerInfo.dropOffStationId
    );
  }, [scheduleInfo, state?.passengerInfo?.dropOffStationId]);

  const handleSelectPayment = (optionId: string) => {
    if (submitting) {
      return;
    }

    if (!paymentOptions.length || paymentDetails?.id === optionId) {
      return;
    }

    const nextPayment = paymentOptions.find((option) => option.id === optionId);
    if (!nextPayment) {
      return;
    }

    setPaymentDetails(nextPayment);
    setStatus(nextPayment.pendingLabel);
    setTicketRecord(null);
  };

  const handleConfirm = async () => {
    if (
      !state ||
      !scheduleInfo ||
      !paymentDetails ||
      status !== paymentDetails.pendingLabel ||
      submitting
    ) {
      return;
    }

    try {
      setSubmitting(true);
      const passengerInfo = state.passengerInfo;

      const ticketCode = `VVT-${Date.now()}`;
      const createdAt = new Date().toISOString();
      const ticketPayload: TicketRecord = {
        ticketCode,
        scheduleId: scheduleInfo.id,
        paymentId: paymentDetails.id,
        seats,
        totalAmount: amount,
        passengerInfo,
        status: paymentDetails.reviewLabel,
        createdAt,
      };

      const response = await fetch(`${API_BASE_URL}/tickets`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(ticketPayload),
      });

      if (!response.ok) {
        throw new Error(`Failed to create ticket ${response.status}`);
      }

      const savedTicket = (await response.json()) as TicketRecord;
      setStatus(paymentDetails.reviewLabel);
      setTicketRecord(savedTicket);

      await Swal.fire({
        icon: "success",
        title: "Thanh toán đã gửi",
        text: "Chúng tôi đã ghi nhận thông tin. Vui lòng chờ nhà xe xác nhận.",
        confirmButtonText: "Đóng",
      });
    } catch (error) {
      console.error("Ticket creation failed", error);
      await Swal.fire({
        icon: "error",
        title: "Không thể tạo vé",
        text: "Vui lòng thử lại hoặc liên hệ tổng đài 1900 0152.",
        confirmButtonText: "Đóng",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    navigate("/seat-selection");
  };

  useEffect(() => {
    if (!ticketRecord?.id || !paymentDetails) {
      return;
    }

    if (ticketRecord.status === paymentDetails.successLabel) {
      setStatus(paymentDetails.successLabel);
      return;
    }

    let cancelled = false;

    const intervalId = window.setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/tickets/${ticketRecord.id}`);
        if (!response.ok) {
          return;
        }
        const updatedTicket = (await response.json()) as TicketRecord;
        if (cancelled) {
          return;
        }
        setTicketRecord(updatedTicket);
        if (updatedTicket.status) {
          setStatus(updatedTicket.status);
        }
      } catch (error) {
        console.error("Ticket polling failed", error);
      }
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [ticketRecord?.id, paymentDetails]);

  const handleViewTicket = () => {
    if (!ticketRecord || !scheduleInfo || !paymentDetails || status !== paymentDetails.successLabel) {
      void Swal.fire({
        icon: "info",
        title: "Vé chưa được xác nhận",
        text: "Nhà xe đang kiểm tra thanh toán. Vui lòng đợi thêm ít phút.",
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

    navigate("/booking-success", {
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
          <button type="button" onClick={handleBack}>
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
          <h2>Đang tải thông tin thanh toán</h2>
          <p>Vui lòng chờ trong giây lát.</p>
        </div>
      </div>
    );
  }

  if (fetchError || !scheduleInfo || !paymentDetails) {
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

  const canConfirm =
    Boolean(paymentDetails) &&
    status === paymentDetails?.pendingLabel &&
    !submitting &&
    seats.length > 0 &&
    amount > 0;

  const canViewTicket =
    Boolean(paymentDetails) &&
    Boolean(ticketRecord) &&
    status === paymentDetails?.successLabel;

  return (
    <div className={styles.wrapper}>
      <div className={styles.leftColumn}>
        <section className={styles.infoCard}>
          <header className={styles.tripHeader}>
            <div>
              <h1 className="h1">Thông tin chuyến</h1>
              <p className={styles.routeText}>{scheduleInfo.routeLabel}</p>
            </div>
            <span className={styles.plateBadge}>{scheduleInfo.busPlate}</span>
          </header>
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
          <header>
            <h2>Thông tin liên hệ</h2>
          </header>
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
          <header className={styles.paymentHeader}>
            <div>
              <h2>Chọn phương thức thanh toán</h2>
              <p>Quét mã QR sau khi chọn nhà cung cấp phù hợp.</p>
            </div>
            {paymentDetails ? (
              <span className={styles.activeProviderBadge}>{paymentDetails.provider}</span>
            ) : null}
          </header>
          <div className={styles.paymentMethods}>
            {paymentOptions.map((option) => {
              const isActive = option.id === paymentDetails?.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  className={`${styles.paymentMethod} ${
                    isActive ? styles.paymentMethodActive : ""
                  }`}
                  onClick={() => handleSelectPayment(option.id)}
                  disabled={submitting}
                  aria-pressed={isActive}
                >
                  <span className={styles.paymentMethodName}>{option.provider}</span>
                  {option.description ? (
                    <span className={styles.paymentMethodDescription}>{option.description}</span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {paymentDetails ? (
            <img
              src={paymentDetails.qrCodeUrl}
              alt={`QR ${paymentDetails.provider}`}
              className={styles.qrImage}
            />
          ) : null}
          <div className={`${styles.statusBox} ${statusToneClass()}`}>
            <span>Trạng thái</span>
            <strong>{status}</strong>
          </div>
          <div className={styles.totalSummary}>
            <span>Tổng tiền</span>
            <strong>{formatCurrency(amount)}</strong>
          </div>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.confirmButton}
              onClick={() => {
                void handleConfirm();
              }}
              disabled={!canConfirm}
            >
              {submitting ? "Đang xử lý..." : "Tôi đã thanh toán"}
            </button>
            <button
              type="button"
              className={styles.viewTicketButton}
              onClick={handleViewTicket}
              disabled={!canViewTicket}
            >
              {canViewTicket ? "Xem vé" : "Chờ xác nhận"}
            </button>
            <button type="button" className={styles.backButton} onClick={handleBack}>
              Quay lại chọn ghế
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Payment;
