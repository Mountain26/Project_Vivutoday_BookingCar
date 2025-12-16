import { useLocation, useNavigate } from "react-router-dom";
import styles from "../styles/BookingSuccess.module.css";
import type { StationInfo } from "./Payment";
import type { SeatInfo } from "./Payment";
import type { PassengerInfo } from "./Payment";
import type { SchedulePayload } from "./Payment";
import type { TicketRecord } from "./Payment";

const formatCurrency = (value: number) =>
  value.toLocaleString("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  });

type LocationState = {
  ticket: TicketRecord;
  schedule: SchedulePayload;
  passengerInfo: PassengerInfo;
  seats: SeatInfo[];
  totalAmount: number;
  pickUpStation?: StationInfo;
  dropOffStation?: StationInfo;
};

const BookingSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | undefined;

  if (!state) {
    return (
      <div className={styles.missingState}>
        <div className={styles.missingCard}>
          <h1>Không tìm thấy thông tin vé</h1>
          <p>Vui lòng đặt chỗ và hoàn tất thanh toán để nhận mã vé.</p>
          <button type="button" onClick={() => navigate("/seat-selection")}>Quay lại đặt vé</button>
        </div>
      </div>
    );
  }

  const { ticket, schedule, passengerInfo, seats, totalAmount, pickUpStation, dropOffStation } = state;

  const handleBookMore = () => {
    const navigationState = {
      scheduleId: schedule.id,
      passengerInfo: {
        phone: passengerInfo.phone,
        fullName: passengerInfo.fullName,
        email: passengerInfo.email,
        pickUpStationId: pickUpStation?.id ?? passengerInfo.pickUpStationId,
        dropOffStationId: dropOffStation?.id ?? passengerInfo.dropOffStationId,
      },
    };

    navigate("/seat-selection", { state: navigationState });
  };

  return (
    <div className={styles.wrapper}>
      <section className={styles.card}>
        <div className={styles.header}>
          <h1>Đặt vé thành công</h1>
          <p>Mã vé của bạn</p>
          <span className={styles.ticketCode}>{ticket.ticketCode}</span>
        </div>

        <div className={styles.section}>
          <h2>Thông tin chuyến đi</h2>
          <div className={styles.infoRow}>
            <span>Tuyến</span>
            <strong>{schedule.routeLabel}</strong>
          </div>
          <div className={styles.infoRow}>
            <span>Thời gian khởi hành</span>
            <strong>{schedule.departureLabel}</strong>
          </div>
          {schedule.arrivalLabel ? (
            <div className={styles.infoRow}>
              <span>Dự kiến đến</span>
              <strong>{schedule.arrivalLabel}</strong>
            </div>
          ) : null}
          <div className={styles.infoRow}>
            <span>Biển số xe</span>
            <strong>{schedule.busPlate}</strong>
          </div>
          <div className={styles.infoRow}>
            <span>Điểm đón</span>
            <strong>
              {pickUpStation?.label ?? passengerInfo.pickUpStation}
              {pickUpStation?.time ? ` • ${pickUpStation.time}` : ""}
            </strong>
          </div>
          {pickUpStation?.address ? (
            <div className={styles.infoRowDetail}>{pickUpStation.address}</div>
          ) : null}
          <div className={styles.infoRow}>
            <span>Điểm trả</span>
            <strong>
              {dropOffStation?.label ?? passengerInfo.dropOffStation}
              {dropOffStation?.time ? ` • ${dropOffStation.time}` : ""}
            </strong>
          </div>
          {dropOffStation?.address ? (
            <div className={styles.infoRowDetail}>{dropOffStation.address}</div>
          ) : null}
        </div>

        <div className={styles.section}>
          <h2>Thông tin hành khách</h2>
          <div className={styles.infoRow}>
            <span>Họ và tên</span>
            <strong>{passengerInfo.fullName}</strong>
          </div>
          <div className={styles.infoRow}>
            <span>Số điện thoại</span>
            <strong>{passengerInfo.phone}</strong>
          </div>
          <div className={styles.infoRow}>
            <span>Email</span>
            <strong>{passengerInfo.email ?? "-"}</strong>
          </div>
        </div>

        <div className={styles.section}>
          <h2>Ghế đã đặt</h2>
          <ul className={styles.seatList}>
            {seats.map((seat) => (
              <li key={seat.id}>
                <span>{seat.label}</span>
                <span className={styles.seatBadge}>{seat.type === "vip" ? "VIP" : "Thường"}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.totalBox}>
          <span>Tổng thanh toán</span>
          <strong>{formatCurrency(totalAmount)}</strong>
        </div>

        <div className={styles.actions}>
          <button type="button" onClick={handleBookMore}>Đặt thêm vé</button>
          <button type="button" onClick={() => navigate("/ticket", { state: { ticketCode: ticket.ticketCode } })}>
            Xem lịch sử vé
          </button>
        </div>
      </section>
    </div>
  );
};

export default BookingSuccess;
