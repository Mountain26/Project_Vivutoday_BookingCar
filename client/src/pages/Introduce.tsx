import { apiFetch } from "../api/http";
import { API_BASE_URL } from "../api/config";
import styles from "../styles/Introduce.module.css";
import heroImg from "../assets/img/Image (9).png";
import logo from "../assets/img/goviet-logo.webp";
import fbIcon from "../assets/img/7fd63a363dc9b60563c59524b3430767fe0e72d8.png";
import zaloIcon from "../assets/img/fd8b93ff1018b086cbdfd1c95fddb7dbc0606519.png";
import mascotCenter from "../assets/img/fbb546e6d246960afda6640bef5e86ebac2a73e0.png";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import emailjs from "@emailjs/browser";
import CustomerReviews from "../components/CustomerReviews";

function Introduce() {
    const [catalogCounts, setCatalogCounts] = useState<{companies: number | null; schedules: number | null}>({ companies: null, schedules: null });
    useEffect(() => {
        const controller = new AbortController();
        Promise.all(['companies', 'schedules'].map(async resource => {
            const response = await apiFetch(`${API_BASE_URL}/${resource}`, {signal: controller.signal});
            if (!response.ok) throw new Error('Không tải được danh mục');
            const records: unknown = await response.json();
            return Array.isArray(records) ? records.length : 0;
        })).then(([companies, schedules]) => setCatalogCounts({companies, schedules})).catch(() => { /* Counts stay unavailable when the API cannot be reached. */ });
        return () => controller.abort();
    }, []);
    const [contactRating, setContactRating] = useState<number>(5);
    const apiBase = API_BASE_URL;
    type Contact = { fullName: string; email: string; phone: string; subject: string; createdAt: string };
    // Khởi tạo EmailJS với public key một lần
    useEffect(() => {
        try {
            if (import.meta.env.VITE_EMAILJS_PUBLIC_KEY) emailjs.init({ publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY });
        } catch { /* ignore */ }
    }, []);

    return (
        <>
            <Header />
            <section className={styles.hero}>
                <div className={styles.container}>
                    <div className={styles.left}>
                        <h1 className={styles.edit}>
                            <span className={styles.orange}>Tiện lợi,</span>
                            <br />
                            <span className={styles.orange}>tận tâm,</span>
                            <br />
                            <span className={styles.blue}>an toàn.</span>
                        </h1>
                        <div className={styles.follow}>
                            <p className={styles.followText}>Theo dõi chúng tôi tại:</p>
                            <div className={styles.brands}>
                                <img src={logo} alt="GoViet" />
                                <img
                                    src={fbIcon}
                                    alt="Facebook"
                                    onError={(e) => (e.currentTarget.src = 'https://static.xx.fbcdn.net/rsrc.php/yc/r/5Rp2Z9QqDCM.svg')}
                                />
                                <img
                                    src={zaloIcon}
                                    alt="Zalo"
                                    onError={(e) => (e.currentTarget.src = 'https://zalo.me/static/977dd9572cdb60c709a94d6abed52104.svg')}
                                />
                            </div>
                        </div>
                    </div>
                    <div className={styles.right}>
                        <img className={styles.image} src={heroImg} alt="Đặt vé xe" />
                    </div>
                </div>
            </section>
            {/* Section: Lý do bạn nên đặt vé tại GoViet */}

            {/* Section: Hệ thống đặt vé xe toàn quốc GoViet */}
            <section className={styles.systemSection}>
                <div className={styles.systemContainer}>
                    <div className={styles.systemHeader}>
                        <h2>
                            Hệ thống đặt vé xe toàn quốc <span className={styles.brand}>GoViet</span>
                        </h2>
                        <p>
                            Trong thời đại số hóa ngày nay, việc sử dụng công nghệ thông tin để giải quyết nhu cầu của cuộc sống trở nên
                            quen thuộc. Khi bạn cần tìm một trang web đáng tin cậy để đặt vé xe, GoViet.com sẽ là người bạn đáng tin
                            để giúp bạn di chuyển một cách an toàn và tiện lợi.
                        </p>
                    </div>

                    <div id="gia-tri-cot-loi" className={styles.systemCards}>
                        <div className={styles.systemCardBlue}>
                            <p>
                                Kiểm tra thông tin nhà xe, điểm đón/trả và giờ khởi hành trước khi đặt. Hệ thống kiểm tra tình trạng ghế và giá vé khi xác nhận giữ chỗ.
                            </p>
                            <h5>Thông tin đặt vé rõ ràng</h5>
                        </div>
                        <div className={styles.systemCardBlue}>
                            <p>
                                Bạn có thể gửi yêu cầu hỗ trợ trực tuyến và kiểm tra trạng thái vé. Với vấn đề sát giờ khởi hành, hãy liên hệ trực tiếp nhà xe.
                            </p>
                            <h5>Hỗ Trợ Tận Tâm</h5>
                        </div>
                        <div className={styles.systemCardOutline}>
                            <div className={styles.statLine}><span className={styles.statNumber}>{catalogCounts.companies ?? "—"}</span> <span>nhà xe</span></div>
                            <div className={styles.statLine}><span className={styles.statNumber}>{catalogCounts.schedules ?? "—"}</span> <span>lịch trình</span></div>
                            <p>
                                Chúng tôi cung cấp nhiều sự lựa chọn để đáp ứng mọi nhu cầu của khách hàng.
                            </p>
                            <h5 className={styles.linkBlue}>Đa Dạng Sự Lựa Chọn</h5>
                        </div>
                    </div>
                </div>
            </section>
            <section className={styles.reasonsSection}>
                <div className={styles.reasonsContainer}>
                    <h2 className={styles.reasonsTitle}>Lý do bạn nên đặt vé tại <span className={styles.brand}>GoViet</span></h2>
                    <div className={styles.reasonsGrid}>
                        <div className={styles.reasonsCol}>
                            <div className={styles.reasonItem}>
                                <h5 className={styles.reasonHeading}>Tìm Kiếm Thông Tin Một Cách Dễ Dàng</h5>
                                <p>
                                    Giao diện của GoViet.com được thiết kế để giúp bạn tìm kiếm thông tin nhà xe, giờ khởi hành,
                                    điểm xuất phát và điểm đến một cách nhanh chóng và dễ dàng. Thông qua việc nhập các thông tin cơ bản,
                                    bạn có thể tìm kiếm lịch trình phù hợp chỉ trong vài giây.
                                </p>
                            </div>
                            <div className={styles.reasonItem}>
                                <h5 className={styles.reasonHeading}>Tùy Chỉnh Theo Tài Chính Của Bạn</h5>
                                <p>
                                    Chúng tôi hiểu rằng mỗi hành trình có một ngân sách riêng. Với giao diện của chúng tôi, bạn có thể
                                    tùy chỉnh lựa chọn phù hợp nhất và xem trong khoảng giá tiền mà bạn mong muốn. Điều này giúp bạn
                                    tiết kiệm chi phí và vẫn tận được các lựa chọn phù hợp với túi tiền.
                                </p>
                            </div>
                        </div>

                        <div className={styles.reasonsCenter}>
                            <img src={mascotCenter} alt="Mascot" className={styles.reasonsMascot} />
                        </div>

                        <div className={styles.reasonsCol}>
                            <div className={styles.reasonItem}>
                                <h5 className={styles.reasonHeading}>Lựa Chọn Nhà Xe Có Đánh Giá Cao</h5>
                                <p>
                                    Chất lượng là một yếu tố quan trọng. Trên giao diện của GoViet.com, bạn có thể chọn lựa những nhà xe
                                    được đánh giá cao với mức đánh giá 5 sao. Điều này đảm bảo rằng bạn đang chọn một dịch vụ uy tín và
                                    chất lượng cho hành trình của mình.
                                </p>
                            </div>
                            <div className={styles.reasonItem}>
                                <h5 className={styles.reasonHeading}>Thanh Toán An Toàn</h5>
                                <p>
                                    Việc thanh toán không còn là vấn đề khiến bạn lo lắng. Chúng tôi cung cấp các phương thức thanh toán đa dạng
                                    bao gồm thanh toán trực tuyến qua ngân hàng và ePays. Đảm bảo bảo mật cao và linh hoạt trong việc chọn phương thức phù hợp
                                    và đảm bảo tính an toàn cho giao dịch.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section: Khách hàng là trung tâm */}
            <section className={styles.centerCustomerSection}>
                <div className={styles.centerCustomerContainer}>
                    <h2 className={styles.centerCustomerTitle}>Khách hàng là trung tâm</h2>
                    <div className={styles.centerCustomerTextWrap}>
                        <p>
                            Chúng tôi luôn đặt “khách hàng là trung tâm” và xem việc làm hài lòng, đáp ứng nhu cầu của khách hàng như
                            mục tiêu hàng đầu. Chúng tôi lắng nghe và tiếp thu những đóng góp quý báu từ khách hàng, để không ngừng hoàn thiện,
                            đổi mới và cung cấp dịch vụ ngày càng tốt hơn.
                        </p>
                        <p>
                            Nếu bạn cần di chuyển đến bất kỳ tỉnh thành nào trong cả nước, hãy đến với vivutoday.com để trải nghiệm những tiện ích
                            tuyệt vời mà hệ thống của chúng tôi mang lại.
                        </p>
                    </div>
                </div>
            </section>
            {/* Section: Đánh giá của khách hàng (testimonial hero) */}
            <CustomerReviews />
            <section className={styles.contactSection}>
                <div className={styles.contactContainer}>
                    <h2 className={styles.contactTitle}>Liên hệ với chúng tôi</h2>
                    <form

                        className={styles.contactForm}
                        onSubmit={(e) => {
                            e.preventDefault();
                            const form = e.currentTarget as HTMLFormElement;
                            const formData = new FormData(form);
                            const fullName = String(formData.get("fullName") || "").trim();
                            const email = String(formData.get("email") || "").trim();
                            const phone = String(formData.get("phone") || "").trim();
                            const subject = String(formData.get("subject") || "").trim();
                            const rating = Math.min(5, Math.max(1, Number.isFinite(contactRating) ? contactRating : 5));
                            // Basic validation: all fields required
                            if (!fullName || !email || !phone || !subject || !rating) {
                                Swal.fire({
                                    icon: "error",
                                    title: "Oops...",
                                    text: "Bạn chưa hoàn thành form!",
                                });
                                return;
                            }
                            const entry: Contact = {
                                fullName,
                                email,
                                phone,
                                subject,
                                createdAt: new Date().toISOString(),
                            };
                            // Tạo một đánh giá chờ duyệt trong customerReviews
                            const reviewPayload = {
                                name: fullName,
                                country: "Việt Nam",
                                rating,
                                comment: subject,
                                approved: false,
                                createdAt: new Date().toISOString(),
                            };
                            const saveReview = apiFetch(`${apiBase}/customerReviews`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify(reviewPayload),
                            });
                            const saveContact = apiFetch(`${apiBase}/contacts`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify(entry),
                            });
                            Promise.all([saveReview, saveContact])
                                .then(([r1, r2]) => {
                                    if (!r1.ok) throw new Error(`HTTP ${r1.status}`);
                                    if (!r2.ok) throw new Error(`HTTP ${r2.status}`);
                                    return Promise.all([r1.json().catch(() => null), r2.json().catch(() => null)]);
                                })
                                .then(() => {
                                    form.reset();
                                    Swal.fire({
                                        icon: "success",
                                        title: "Cảm ơn bạn! Đánh giá sẽ được duyệt sớm.",
                                        showConfirmButton: false,
                                        timer: 1800,
                                    });
                                    // Gửi email cảm ơn tới khách hàng qua EmailJS
                                    // Sử dụng các biến từ form đã nhập
                                    const companyName = "GoViet";
                                    if (import.meta.env.VITE_EMAILJS_PUBLIC_KEY && import.meta.env.VITE_EMAILJS_SERVICE_ID && import.meta.env.VITE_EMAILJS_TEMPLATE_ID) emailjs
                                        .send(
                                            import.meta.env.VITE_EMAILJS_SERVICE_ID,
                                            import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
                                            {
                                                // Khớp với template: To Email => {{email}}
                                                email: email,
                                                // Nội dung: {{company_name}}
                                                company_name: companyName,
                                                // Tuỳ chọn: nếu template có dùng lời chào
                                                user_name: fullName,
                                            }
                                        )
                                        .then(
                                            () => {
                                                console.log("EmailJS: gửi mail cảm ơn thành công");
                                            },
                                            (error) => {
                                                console.log("EmailJS: gửi mail thất bại", error);
                                            }
                                        );
                                })
                                .catch(() => {
                                    Swal.fire({
                                        icon: "error",
                                        title: "Oops...",
                                        text: "Gửi không thành công. Vui lòng thử lại!",
                                    });
                                });
                        }}
                    >
                        <label>
                            <span>Họ Và Tên:</span>
                            <input type="text" name="fullName" placeholder="Nhập họ và tên" />
                        </label>
                        <label>
                            <span>Email:</span>
                            <input type="email" name="email" placeholder="Nhập email" />
                        </label>
                        <label>
                            <span>Số Điện Thoại:</span>
                            <input type="text" name="phone" placeholder="Nhập số điện thoại" />
                        </label>
                        <label>
                            <span>Tin Nhắn:</span>
                            <input type="text" name="subject" placeholder="Nhập tiêu đề tin nhắn" />
                        </label>
                        <div>
                            <label>
                                <span>Đánh giá:</span>
                            </label>

                            <div style={{ display: "inline-flex", gap: 4, marginLeft: 8 }}>
                                {Array.from({ length: 5 }, (_, i) => (
                                    <button
                                        type="button"
                                        key={i}
                                        onClick={() => setContactRating(i + 1)}
                                        aria-label={`Chọn ${i + 1} sao`}
                                        style={{
                                            width: 20,
                                            height: 20,
                                            lineHeight: "20px",
                                            textAlign: "center",
                                            border: "none",
                                            background: "transparent",
                                            cursor: "pointer",
                                            color: i < contactRating ? "#1DA1F2" : "#A7C7E7",
                                            fontSize: 18,
                                        }}
                                    >
                                        ★
                                    </button>
                                ))}
                            </div>
                        </div>
                        <button className={styles.contactSubmit}>Gửi ngay</button>
                    </form>

                </div>
            </section>
            {/* Removed edit/delete modals as requested */}
            <Footer />
        </>
    );
}

export default Introduce