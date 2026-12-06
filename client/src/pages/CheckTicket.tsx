import type { FormEvent } from "react";
import { useMemo, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import type { SweetAlertIcon } from "sweetalert2";
import styles from "../styles/CheckTicket.module.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import banner from "../assets/img/vivu-phone-banner.png.png";
import { API_BASE_URL } from "../api/config";

type Seat = { id: string; label: string; type: string };
type PassengerInfo = {
  phone: string;
  fullName: string;
  email?: string;
  pickUpStation?: string;
  dropOffStation?: string;
  pickUpStationId?: string;
  dropOffStationId?: string;
};
type Ticket = {
  id: string;
  ticketCode: string;
  scheduleId: string;
  seats: Seat[];
  totalAmount: number;
  passengerInfo: PassengerInfo;
  status: "paid" | "expired" | "pending" | "cancelled";
  holdExpiresAt: string | null;
  createdAt: string;
  updatedAt: string;
  paymentId?: string;
};
type Schedule = {
  id: string;
  date: string; // YYYY-MM-DD
  departureTime: string; // HH:mm
  routeName?: string;
  companyName?: string;
};
type Policy = {
  id: string;
  name: string;
  timeBeforeDeparture: number;
  refundPercentage: number;
  description?: string;
};

const API_URL = API_BASE_URL;

function CheckTicket() {
  const [ticketCode, setTicketCode] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [errors, setErrors] = useState<{ ticketCode?: string; phone?: string }>(
    {}
  );
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Ticket[] | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const hasSearched = useMemo(
    () => results !== null || !!fetchError,
    [results, fetchError]
  );

  function validate(): boolean {
    const newErrors: { ticketCode?: string; phone?: string } = {};
    const phone = phoneNumber.trim();
    const code = ticketCode.trim();
    if (!phone) {
      newErrors.phone = "Vui lòng nhập số điện thoại";
    } else {
      const phoneDigits = phone.replace(/\D/g, "");
      if (phoneDigits.length < 9 || phoneDigits.length > 11) {
        newErrors.phone = "Số điện thoại không hợp lệ";
      }
    }
    if (!code) {
      newErrors.ticketCode = "Vui lòng nhập mã vé";
    } else if (code.length < 6) {
      newErrors.ticketCode = "Mã vé không hợp lệ";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setFetchError(null);
    setResults(null);
    if (!validate()) return;
    setLoading(true);
    try {
      const phone = phoneNumber.trim();
      const code = ticketCode.trim();
      const resByCode = await axios.get<Ticket[]>(`${API_URL}/tickets`, {
        params: { ticketCode: code },
      });
      const byCode = resByCode.data || [];
      const matched = byCode.filter((t) => t.passengerInfo?.phone === phone);

      if (!matched || matched.length === 0) {
        await Swal.fire({
          title: "Không tìm thấy vé",
          text: "Vui lòng kiểm tra lại mã vé và số điện thoại.",
          icon: "error",
          confirmButtonText: "Đã hiểu",
        });
      } else {
        const latest = matched.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )[0];

        const icon: SweetAlertIcon =
          latest.status === "paid"
            ? "success"
            : latest.status === "expired"
            ? "warning"
            : latest.status === "cancelled"
            ? "error"
            : "info";

        const seats = latest.seats?.map((s) => s.label) || [];
        const statusNote =
          latest.status === "expired" && latest.holdExpiresAt
            ? ` (hết hạn giữ chỗ: ${new Date(
                latest.holdExpiresAt
              ).toLocaleString()})`
            : "";

        const statusText =
          latest.status === "paid"
            ? "Đã thanh toán"
            : latest.status === "expired"
            ? "Hết hạn"
            : latest.status === "cancelled"
            ? "Đã hủy"
            : "Đang giữ chỗ";

        const badge =
          latest.status === "paid"
            ? "background:#e6ffed;color:#1a7f37;border:1px solid #abdfb9;"
            : latest.status === "expired"
            ? "background:#fff3cd;color:#9a6b00;border:1px solid #ffe69c;"
            : latest.status === "cancelled"
            ? "background:#fdeaea;color:#b42318;border:1px solid #f5c2c7;"
            : "background:#e7f1ff;color:#0b5ed7;border:1px solid #b6d4fe;";

        const seatChips = seats.length
          ? seats
              .map(
                (label) =>
                  `<span style="display:inline-block;padding:4px 8px;border-radius:12px;border:1px solid #e5e7eb;background:#f9fafb;margin:2px 6px 2px 0;font-size:12px;color:#111827">${label}</span>`
              )
              .join("")
          : "-";

        const html = `
          <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;line-height:1.55;color:#111827">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
              <div style="font-weight:700;font-size:18px;letter-spacing:0.3px">Mã vé: <span style="color:#0d6efd">${
                latest.ticketCode
              }</span></div>
              <span style="${badge};padding:6px 10px;border-radius:999px;font-weight:600;font-size:12px">${statusText}${statusNote}</span>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:8px">
              <div style="border:1px solid #eef2f7;border-radius:10px;padding:12px;background:#fff;text-align:left">
                <div style="font-weight:600;margin-bottom:6px;color:#374151;text-align:center">Hành khách</div>
                <div style="margin:auto">
                  <div style="font-size:14px"><span style="color:#6b7280">Họ tên:</span> ${
                    latest.passengerInfo?.fullName || "-"
                  }</div>
                <div style="font-size:14px"><span style="color:#6b7280">SĐT:</span> ${
                  latest.passengerInfo?.phone || "-"
                }</div>
                <div style="font-size:14px"><span style="color:#6b7280">Ghế:</span> ${seatChips}</div>
                </div>
              </div>

              <div style="border:1px solid #eef2f7;border-radius:10px;padding:12px;background:#fff; text-align:left">
                <div style="font-weight:600;margin-bottom:6px;color:#374151;text-align:center">Hành trình</div>
                <div style="margin:auto">
                  <div style="font-size:14px"><span style="color:#6b7280">Đón:</span> ${
                    latest.passengerInfo?.pickUpStation || "-"
                  }</div>
                <div style="font-size:14px"><span style="color:#6b7280">Trả:</span> ${
                  latest.passengerInfo?.dropOffStation || "-"
                }</div>
                <div style="font-size:14px;margin-top:6px"><span style="color:#6b7280">Tạo lúc:</span> ${new Date(
                  latest.createdAt
                ).toLocaleString()}</div>
                </div>
              </div>
            </div>

            <div style="margin-top:12px;display:flex;justify-content:flex-end;align-items:center;gap:10px">
              <div style="font-size:13px;color:#6b7280">Tổng tiền</div>
              <div style="font-size:20px;font-weight:800;color:#fe5d26">${latest.totalAmount.toLocaleString(
                "vi-VN"
              )} đ</div>
            </div>
          </div>
        `;

        const result = await Swal.fire({
          title: "Thông tin vé",
          html,
          icon,
          confirmButtonText: "Đóng",
          showDenyButton: true,
          denyButtonText: "Hủy vé",
          denyButtonColor: "#d33",
          showCloseButton: true,
          width: 640,
        });

        if (result.isDenied) {
          if (!(latest.status === "paid" || latest.status === "pending")) {
            await Swal.fire({
              title: "Không thể hủy vé",
              text: "Chỉ có thể hủy vé ở trạng thái đã thanh toán hoặc đang giữ chỗ.",
              icon: "info",
            });
          } else {
            // Fetch schedule and policies to compute refund
            let schedule: Schedule | null = null;
            let policies: Policy[] = [];
            try {
              const [schRes, polRes] = await Promise.all([
                axios.get<Schedule>(
                  `${API_URL}/schedules/${latest.scheduleId}`
                ),
                axios.get<Policy[]>(`${API_URL}/cancellationPolicies`),
              ]);
              schedule = schRes.data || null;
              policies = (polRes.data || []) as Policy[];
            } catch {
              // Fallback if API not available
              policies = [
                {
                  id: "1",
                  name: "Hủy trước 24 giờ",
                  timeBeforeDeparture: 24,
                  refundPercentage: 90,
                },
                {
                  id: "2",
                  name: "Hủy trước 12 giờ",
                  timeBeforeDeparture: 12,
                  refundPercentage: 70,
                },
                {
                  id: "3",
                  name: "Hủy trước 6 giờ",
                  timeBeforeDeparture: 6,
                  refundPercentage: 50,
                },
                {
                  id: "4",
                  name: "Hủy trước 4 giờ",
                  timeBeforeDeparture: 4,
                  refundPercentage: 30,
                },
                {
                  id: "5",
                  name: "Hủy dưới 4 giờ",
                  timeBeforeDeparture: 0,
                  refundPercentage: 0,
                },
              ];
            }

            // Compute hours until departure
            let hoursUntil = 0;
            if (schedule?.date && schedule?.departureTime) {
              const dep = new Date(
                `${schedule.date}T${schedule.departureTime}:00`
              );
              const now = new Date();
              const diffMs = dep.getTime() - now.getTime();
              hoursUntil = Math.max(0, diffMs / 3600000);
            }

            // Pick applicable policy (largest threshold <= hoursUntil)
            const sortedPolicies = [...policies].sort(
              (a, b) => b.timeBeforeDeparture - a.timeBeforeDeparture
            );
            const policy =
              sortedPolicies.find((p) => hoursUntil >= p.timeBeforeDeparture) ||
              sortedPolicies[sortedPolicies.length - 1];
            const refundPct = policy?.refundPercentage ?? 0;
            const refundAmount = Math.round(
              (latest.totalAmount * refundPct) / 100
            );

            const confirm = await Swal.fire({
              title: "Xác nhận hủy vé",
              html: `
                <div style="text-align:left;line-height:1.6">
                  <div>Mã vé: <strong>${latest.ticketCode}</strong></div>
                  <div>Chính sách áp dụng: <strong>${
                    policy?.name ?? "N/A"
                  }</strong></div>
                  <div>Số giờ trước giờ khởi hành còn lại: <strong>${hoursUntil.toFixed(
                    1
                  )}h</strong></div>
                  <div>Số tiền hoàn dự kiến: <strong style="color:#0d6efd">${refundAmount.toLocaleString(
                    "vi-VN"
                  )} đ</strong> (${refundPct}%)</div>
                  <div style="font-size:12px;color:#6b7280;margin-top:6px">Tiền hoàn sẽ được chuyển trong 3-7 ngày làm việc.</div>
                </div>
              `,
              icon: "warning",
              showCancelButton: true,
              confirmButtonText: "Hủy vé",
              cancelButtonText: "Bỏ qua",
              confirmButtonColor: "#d33",
            });
            if (confirm.isConfirmed) {
              try {
                await axios.patch(`${API_URL}/tickets/${latest.id}`, {
                  status: "cancelled",
                  updatedAt: new Date().toISOString(),
                });
                await Swal.fire({
                  title: "Đã hủy vé",
                  html: `
                    <div style="text-align:left;line-height:1.6">
                      <div>Mã vé: <strong>${latest.ticketCode}</strong></div>
                      <div>Số tiền hoàn dự kiến: <strong style="color:#16a34a">${refundAmount.toLocaleString(
                        "vi-VN"
                      )} đ</strong> (${refundPct}%)</div>
                      <div style="font-size:12px;color:#6b7280;margin-top:6px">Tiền hoàn sẽ được chuyển trong 3-7 ngày làm việc theo chính sách: ${
                        policy?.name ?? "N/A"
                      }.</div>
                    </div>
                  `,
                  icon: "success",
                });
              } catch (e) {
                await Swal.fire({
                  title: "Lỗi",
                  text: "Không thể hủy vé lúc này. Vui lòng thử lại.",
                  icon: "error",
                });
              }
            }
          }
        }
      }
    } catch (err) {
      await Swal.fire({
        title: "Lỗi",
        text: "Có lỗi xảy ra khi tra cứu. Vui lòng thử lại.",
        icon: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Header />
      <div className={styles["section-content"]}>
        <div className={styles.information}>
          <div className={styles["text-center"]}>
            <h2 style={{ fontWeight: "700" }}>Nhập thông tin vé xe</h2>
            <form onSubmit={onSubmit}>
              <input
                type="text"
                id="ticketCode"
                placeholder="Mã Vé"
                value={ticketCode}
                onChange={(e) => setTicketCode(e.target.value)}
              />
              <div id="ticketCodeError" className={styles["error-message"]}>
                {errors.ticketCode}
              </div>
              <input
                type="text"
                id="phoneNumber"
                placeholder="Số điện thoại (Bắt Buộc)"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
              />
              <div id="phoneNumberError" className={styles["error-message"]}>
                {errors.phone}
              </div>
              <button
                type="submit"
                className={`${styles.btn} ${styles.check_ticket}`}
                disabled={loading}
              >
                {loading ? "Đang kiểm tra..." : "Kiểm tra vé"}
              </button>
              <p>
                <b>
                  Lưu ý:
                  <br />
                </b>{" "}
                Trường hợp bạn không thể hủy vé qua mạng hoặc
                <br /> muốn đổi sang đơn hàng khác vui lòng liên hệ
                <br /> chúng tôi qua số điện thoại{" "}
                <b>
                  1900 7070 hoặc
                  <br /> 1900969681
                </b>
              </p>
            </form>
          </div>
          <div className={styles.result}>
            <div className={styles["result-content"]}>
              {hasSearched && (
                <div className={styles["result-item"]}>
                  {fetchError && (
                    <p style={{ color: "#d33", margin: 0 }}>{fetchError}</p>
                  )}
                  {!fetchError && results && results.length > 0 && (
                    <div>
                      <h3 style={{ fontWeight: 700, marginBottom: 12 }}>
                        Kết quả tra cứu ({results.length})
                      </h3>
                      <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                        {results.map((t) => (
                          <li
                            key={t.id}
                            style={{
                              border: "1px solid #eee",
                              borderRadius: 8,
                              padding: 12,
                              marginBottom: 10,
                              background: "#fff",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                gap: 8,
                                flexWrap: "wrap",
                              }}
                            >
                              <div>
                                <div style={{ fontWeight: 600 }}>
                                  Mã vé: {t.ticketCode}
                                </div>
                                <div style={{ fontSize: 13, color: "#666" }}>
                                  Trạng thái: {t.status}
                                  {t.status === "expired" && t.holdExpiresAt
                                    ? ` (hết hạn giữ chỗ: ${new Date(
                                        t.holdExpiresAt
                                      ).toLocaleString()})`
                                    : ""}
                                </div>
                                <div style={{ fontSize: 13, color: "#666" }}>
                                  Họ tên: {t.passengerInfo?.fullName || "-"} •
                                  SĐT: {t.passengerInfo?.phone}
                                </div>
                                <div style={{ fontSize: 13, color: "#666" }}>
                                  Đón: {t.passengerInfo?.pickUpStation || "-"} →
                                  Trả: {t.passengerInfo?.dropOffStation || "-"}
                                </div>
                                <div style={{ fontSize: 13, color: "#666" }}>
                                  Ghế:{" "}
                                  {t.seats?.map((s) => s.label).join(", ") ||
                                    "-"}
                                </div>
                              </div>
                              <div style={{ textAlign: "right" }}>
                                <div
                                  style={{ fontWeight: 700, color: "#fe5d26" }}
                                >
                                  {t.totalAmount.toLocaleString()} đ
                                </div>
                                <div style={{ fontSize: 12, color: "#999" }}>
                                  Tạo lúc:{" "}
                                  {new Date(t.createdAt).toLocaleString()}
                                </div>
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className={styles["promo-banner"]}>
            <p className={styles["Reminder-text"]}>
              Vui lòng nhập vào thông tin và bấm kiểm tra vé
            </p>
            <img src={banner} alt="Promo Banner" />
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

export default CheckTicket;
