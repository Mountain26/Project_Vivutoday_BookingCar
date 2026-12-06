import { useEffect, useState } from "react";
import { ArrowRight, Clock, RotateCw, CheckCircle2, Lock } from "lucide-react";
import MarkdownContent from "./MarkdownContent";
import { confirmBookingDraft } from "../../api/chatbotService";
import type {
  BookingDraftData,
  BookingQuoteData,
  ChatAction,
  ChatMessageItem,
  ConfirmBookingDraftResponse,
  LoginRequiredData,
  TripOptionItem,
} from "../../types/chat";
import styles from "../../styles/ChatBot.module.css";

function formatVND(value?: number): string {
  if (typeof value !== "number" || Number.isNaN(value)) return "Liên hệ";
  return `${new Intl.NumberFormat("vi-VN").format(value)} đ`;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, "0");
  const ss = String(safe % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

type DraftCountdownCardProps = {
  isQuote: boolean;
  data: BookingQuoteData | BookingDraftData;
  initialConfirmed?: ConfirmBookingDraftResponse | null;
  onQuickPrompt: (text: string) => void;
  onNavigate: (to: string, state?: Record<string, unknown>) => void;
  onDraftConfirmed: (
    messageId: string,
    result: ConfirmBookingDraftResponse
  ) => void;
  messageId: string;
};

function DraftCountdownCard({
  isQuote,
  data,
  initialConfirmed,
  onQuickPrompt,
  onNavigate,
  onDraftConfirmed,
  messageId,
}: DraftCountdownCardProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    const target = Date.parse(data.expiresAt);
    return Number.isNaN(target)
      ? 15 * 60
      : Math.max(0, Math.floor((target - Date.now()) / 1000));
  });
  const [paymentMethod, setPaymentMethod] = useState<string>("momo");
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState("");
  const [confirmed, setConfirmed] = useState<ConfirmBookingDraftResponse | null>(
    initialConfirmed || null
  );

  useEffect(() => {
    if (isQuote || confirmed) return;
    const timer = window.setInterval(() => {
      const target = Date.parse(data.expiresAt);
      const next = Number.isNaN(target)
        ? 0
        : Math.max(0, Math.floor((target - Date.now()) / 1000));
      setSecondsLeft(next);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isQuote, data.expiresAt, confirmed]);

  const isExpired = !isQuote && !confirmed && secondsLeft <= 0;
  const isUrgent = !isQuote && !confirmed && secondsLeft > 0 && secondsLeft <= 180;

  const handleConfirm = async () => {
    if (isQuote || isExpired || confirming || confirmed) return;
    const draft = data as BookingDraftData;
    setConfirming(true);
    setConfirmError("");
    try {
      const res = await confirmBookingDraft(draft.draftId, paymentMethod);
      setConfirmed(res);
      onDraftConfirmed(messageId, res);
    } catch (err) {
      setConfirmError(
        err instanceof Error ? err.message : "Không thể xác nhận đặt vé."
      );
    } finally {
      setConfirming(false);
    }
  };

  if (confirmed) {
    return (
      <div className={`${styles.infoCard} ${styles.confirmedCard}`}>
        <div className={styles.cardHeader}>
          <CheckCircle2 size={16} />
          <span>Đặt chỗ thành công • {confirmed.bookingCode}</span>
        </div>
        <div className={styles.cardBody}>
          <div>
            <strong>{confirmed.routeName}</strong> ({confirmed.departureTime}{" "}
            {confirmed.date})
          </div>
          <div>
            Ghế đã giữ: <strong>{confirmed.seatLabels.join(", ")}</strong> | Tổng:{" "}
            <strong>{formatVND(confirmed.totalAmount)}</strong>
          </div>
          <div>
            Phương thức: {confirmed.paymentMethod} • Trạng thái:{" "}
            <strong>Chờ thanh toán</strong>
          </div>
        </div>
        <div className={styles.cardFooter}>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={() => onNavigate("/check-ticket")}
          >
            <span>Kiểm tra vé</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${styles.infoCard} ${
        isExpired
          ? styles.expiredCard
          : isUrgent
            ? styles.urgentCard
            : ""
      }`}
    >
      <div className={styles.cardHeader}>
        <span>
          {isQuote ? "Báo giá vé tham khảo" : "Bản nháp đặt vé (Giữ chỗ)"}
        </span>
        {!isQuote && (
          <span
            className={`${styles.timerBadge} ${
              isExpired
                ? styles.timerExpired
                : isUrgent
                  ? styles.timerUrgent
                  : ""
            }`}
          >
            <Clock size={12} />
            {isExpired ? "Hết hạn" : formatCountdown(secondsLeft)}
          </span>
        )}
      </div>

      <div className={styles.cardBody}>
        <div>
          <strong>{data.routeName}</strong> — {data.companyName}
        </div>
        <div>
          Khởi hành: <strong>{data.departureTime}</strong> ({data.date})
        </div>
        <div>
          Ghế: <strong>{data.seatLabels.join(", ")}</strong> ({data.quantity} ghế{" "}
          {data.seatType === "vip" ? "VIP" : "thường"})
        </div>
        <div className={styles.cardPriceRow}>
          Tổng tiền: <strong>{formatVND(data.totalPrice)}</strong>
        </div>
        {data.note && <div className={styles.cardNote}>{data.note}</div>}
      </div>

      {isExpired && (
        <div className={styles.expiredBanner}>
          Bản nháp đã hết hiệu lực 15 phút. Vui lòng tạo lại yêu cầu mới.
        </div>
      )}

      {confirmError && (
        <div className={styles.cardError}>{confirmError}</div>
      )}

      <div className={styles.cardFooter}>
        {isQuote ? (
          <>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() =>
                onQuickPrompt(
                  `Đặt vé giữ ghế cho báo giá ${data.quoteId}`
                )
              }
            >
              <span>Giữ ghế ngay</span>
              <ArrowRight size={13} />
            </button>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() =>
                onNavigate("/seat-selection", {
                  scheduleId: data.scheduleId,
                  selectedSeatIds: data.seats.map((s) => s.id),
                })
              }
            >
              Chọn ghế trên sơ đồ
            </button>
          </>
        ) : (
          <>
            <select
              className={styles.methodSelect}
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              disabled={isExpired || confirming}
              aria-label="Phương thức thanh toán"
            >
              <option value="momo">MoMo QR</option>
              <option value="vnpay">VNPay QR</option>
              <option value="bank">Chuyển khoản</option>
            </select>
            <button
              type="button"
              className={styles.actionBtn}
              disabled={isExpired || confirming}
              onClick={() => void handleConfirm()}
            >
              <span>{confirming ? "Đang chốt vé..." : "Xác nhận đặt vé"}</span>
              <ArrowRight size={13} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

type ChatMessageProps = {
  message: ChatMessageItem;
  onNavigate: (to: string, state?: Record<string, unknown>) => void;
  onQuickPrompt: (text: string) => void;
  onRetry: (message: ChatMessageItem) => void;
  onDraftConfirmed: (
    messageId: string,
    result: ConfirmBookingDraftResponse
  ) => void;
};

function ChatMessage({
  message,
  onNavigate,
  onQuickPrompt,
  onRetry,
  onDraftConfirmed,
}: ChatMessageProps) {
  const isUser = message.sender === "user";
  const isError = message.status === "error";

  const renderCard = () => {
    if (!message.cardType || message.cardType === "NONE" || !message.cardData) {
      return null;
    }

    if (
      message.cardType === "TRIP_OPTIONS" &&
      Array.isArray(message.cardData)
    ) {
      const trips = (message.cardData as TripOptionItem[]).slice(0, 3);
      return (
        <div className={styles.tripCardList}>
          {trips.map((trip) => (
            <div key={trip.scheduleId} className={styles.tripCard}>
              <div className={styles.tripTop}>
                <strong>{trip.companyName || "Vivutoday"}</strong>
                <span className={styles.seatsTag}>
                  Còn {trip.totalAvailableSeats} ghế
                </span>
              </div>
              <div className={styles.tripMeta}>
                {trip.routeName} • {trip.date}
              </div>
              <div className={styles.tripMeta}>
                ⏰ {trip.departureTime}
                {trip.arrivalTime ? ` → ${trip.arrivalTime}` : ""} | Từ{" "}
                <strong>{formatVND(trip.standardPrice)}</strong>
              </div>
              <div className={styles.tripActions}>
                <button
                  type="button"
                  className={styles.actionBtn}
                  onClick={() =>
                    onNavigate("/seat-selection", {
                      scheduleId: trip.scheduleId,
                    })
                  }
                >
                  <span>Chọn ghế</span>
                  <ArrowRight size={12} />
                </button>
                <button
                  type="button"
                  className={styles.secondaryBtn}
                  onClick={() =>
                    onQuickPrompt(
                      `Báo giá 1 ghế chuyến ${trip.scheduleId}`
                    )
                  }
                >
                  Báo giá
                </button>
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (message.cardType === "BOOKING_QUOTE") {
      return (
        <DraftCountdownCard
          isQuote
          data={message.cardData as BookingQuoteData}
          onQuickPrompt={onQuickPrompt}
          onNavigate={onNavigate}
          onDraftConfirmed={onDraftConfirmed}
          messageId={message.id}
        />
      );
    }

    if (message.cardType === "BOOKING_DRAFT") {
      return (
        <DraftCountdownCard
          isQuote={false}
          data={message.cardData as BookingDraftData}
          initialConfirmed={message.confirmedBooking}
          onQuickPrompt={onQuickPrompt}
          onNavigate={onNavigate}
          onDraftConfirmed={onDraftConfirmed}
          messageId={message.id}
        />
      );
    }

    if (message.cardType === "LOGIN_REQUIRED") {
      const info = message.cardData as LoginRequiredData;
      return (
        <div className={styles.infoCard}>
          <div className={styles.cardHeader}>
            <Lock size={14} />
            <span>Đăng nhập để giữ ghế nhanh</span>
          </div>
          <div className={styles.cardBody}>
            <div>
              <strong>{info.routeName}</strong> ({info.departureTime} •{" "}
              {info.date})
            </div>
            <div>
              Ghế dự kiến: <strong>{info.seatLabels.join(", ")}</strong> | Tổng:{" "}
              <strong>{formatVND(info.totalPrice)}</strong>
            </div>
          </div>
          <div className={styles.cardFooter}>
            <button
              type="button"
              className={styles.actionBtn}
              onClick={() => onNavigate("/login")}
            >
              <span>Đăng nhập ngay</span>
              <ArrowRight size={13} />
            </button>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() =>
                onNavigate(info.checkoutUrl || "/seat-selection", info.checkoutState)
              }
            >
              Đặt trực tiếp
            </button>
          </div>
        </div>
      );
    }

    return null;
  };

  const actionItems: ChatAction[] = Array.isArray(message.actions)
    ? message.actions
    : [];

  return (
    <div
      className={`${styles.messageRow} ${
        isUser ? styles.userRow : styles.botRow
      }`}
    >
      <div
        className={`${styles.bubble} ${
          isUser ? styles.userBubble : styles.botBubble
        } ${isError ? styles.errorBubble : ""}`}
      >
        <MarkdownContent
          text={message.text}
          onNavigate={(url) => onNavigate(url)}
        />
      </div>

      {isError && (
        <div className={styles.errorMetaRow}>
          <span className={styles.errorLabel}>
            {message.errorMessage || "Gửi không thành công"}
          </span>
          <button
            type="button"
            className={styles.retryBtn}
            onClick={() => onRetry(message)}
          >
            <RotateCw size={12} />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {renderCard()}

      {actionItems.length > 0 && (
        <div className={styles.actionList}>
          {actionItems.map((action) => (
            <button
              key={`${message.id}-${action.to}-${action.label}`}
              type="button"
              className={styles.actionBtn}
              onClick={() => onNavigate(action.to, action.state)}
            >
              <span>{action.label}</span>
              <ArrowRight size={13} />
            </button>
          ))}
        </div>
      )}

      <span className={styles.timestamp}>{message.timestamp}</span>
    </div>
  );
}

export default ChatMessage;

