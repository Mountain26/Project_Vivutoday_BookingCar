import styles from "../styles/Introduce.module.css";
import heroImg from "../assets/img/Image (9).png";
import logo from "../assets/img/logoxin.png";
import fbIcon from "../assets/img/7fd63a363dc9b60563c59524b3430767fe0e72d8.png";
import zaloIcon from "../assets/img/fd8b93ff1018b086cbdfd1c95fddb7dbc0606519.png";
import mascotCenter from "../assets/img/fbb546e6d246960afda6640bef5e86ebac2a73e0.png";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useEffect, useState, useCallback } from "react";
import Swal from "sweetalert2";
import VanNAm from "../assets/img/VanNam.png";
import ThanhNhung from "../assets/img/ThanhNhung.png";
import XuanQuynh from "../assets/img/XuanQuynh.png";
import HongThinh from "../assets/img/HongThinh.png";
import ChiTam from "../assets/img/ChiTam.png";
import QuangGiang from "../assets/img/QuangGiang.jpg";
import avatar1 from "../assets/img/avatar1.jpg";
import avatar2 from "../assets/img/avatar2.jpg";
import avatar3 from "../assets/img/avatar3.jpg";
import avatar4 from "../assets/img/avatar4.jpg";
import avatar6 from "../assets/img/avatar6.jpeg";
type Review = {
    id: number;
    name: string;
    country: string;
    rating: number; // 1-5
    comment: string;
    avatarKey?: string;
    avatarUrl?: string;
    approved?: boolean;
};
const AVATAR_MAP: Record<string, string> = {
    // Keys khớp với dữ liệu server (customerReviews.avatarKey)
    avatar1: avatar1,
    avatar2: avatar2,
    avatar3: avatar3,
    avatar4: avatar4,
    // Server đang dùng avatar5 nhưng đường dẫn là avatar6.jpeg
    avatar5: avatar6,
    // Các key bổ sung nếu muốn dùng logo nhà xe làm avatar
    VanNAm,
    ThanhNhung,
    XuanQuynh,
    HongThinh,
    ChiTam,
    QuangGiang,
};
function Introduce() {
    const [activeIndex, setActiveIndex] = useState(0);
    const [menuOpenIndex, setMenuOpenIndex] = useState<number | null>(null);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [editForm, setEditForm] = useState<{ name: string; country: string; rating: number; comment: string }>({
        name: "",
        country: "",
        rating: 5,
        comment: "",
    });
    const [contactRating, setContactRating] = useState<number>(5);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [deletingIndex, setDeletingIndex] = useState<number | null>(null);
    const apiBase = import.meta.env.VITE_API_URL || "http://localhost:8080";
    type Contact = { fullName: string; email: string; phone: string; subject: string; createdAt: string };
    const clampIndex = useCallback((i: number) => {
        const len = reviews.length;
        if (len === 0) return 0;
        if (i < 0) return len - 1;
        if (i >= len) return 0;
        return i;
    }, [reviews.length]);
    const nextReview = () => setActiveIndex((i) => clampIndex(i + 1));
    const prevReview = () => setActiveIndex((i) => clampIndex(i - 1));
    const goTo = (i: number) => setActiveIndex(clampIndex(i));

    // Load reviews function + initial load
    const loadReviews = useCallback(async () => {
        try {
            setLoading(true);
            const res = await fetch(`${apiBase}/customerReviews`);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data: Review[] = await res.json();
            const approvedOnly = data.filter((r) => r.approved !== false);
            const withAvatars = approvedOnly.map((r) => ({
                ...r,
                avatarUrl: r.avatarUrl || (r.avatarKey ? AVATAR_MAP[r.avatarKey] : undefined),
            }));
            setReviews(withAvatars);
            setActiveIndex(0);
            setError(null);
        } catch (e: unknown) {
            const msg = e instanceof Error ? e.message : String(e);
            setError(msg || "Không tải được đánh giá");
        } finally {
            setLoading(false);
        }
    }, [apiBase]);

    useEffect(() => {
        loadReviews();
    }, [loadReviews]);

    // Refresh when admin toggles visibility (custom event or storage) and on window focus
    useEffect(() => {
        const onStorage = (e: StorageEvent) => {
            if (e.key === "reviews-updated") loadReviews();
        };
        const onFocus = () => { loadReviews(); };
        window.addEventListener("storage", onStorage);
        window.addEventListener("focus", onFocus);
        return () => {
            window.removeEventListener("storage", onStorage);
            window.removeEventListener("focus", onFocus);
        };
    }, [loadReviews]);

    useEffect(() => {
        if (reviews.length === 0) return;
        const timer = setInterval(() => {
            setActiveIndex((i) => clampIndex(i + 1));
        }, 4000);
        return () => clearInterval(timer);
    }, [reviews.length, clampIndex]);

    return (
        <>
            <Header />
            <section className={styles.hero}>
                <div className={styles.container}>
                    <div className={styles.left}>
                        <h1>
                            <span className={styles.orange}>Tiện lợi,</span>
                            <br />
                            <span className={styles.orange}>tận tâm,</span>
                            <br />
                            <span className={styles.blue}>an toàn.</span>
                        </h1>
                        <div className={styles.follow}>
                            <p>Theo dõi chúng tôi tại:</p>
                            <div className={styles.brands}>
                                <img src={logo} alt="Vivutoday" />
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
            {/* Section: Lý do bạn nên đặt vé tại Vivutoday.com */}

            {/* Section: Hệ thống đặt vé xe toàn quốc Vivutoday.com */}
            <section className={styles.systemSection}>
                <div className={styles.systemContainer}>
                    <div className={styles.systemHeader}>
                        <h2>
                            Hệ thống đặt vé xe toàn quốc <span className={styles.brand}>Vivutoday.com</span>
                        </h2>
                        <p>
                            Trong thời đại số hóa ngày nay, việc sử dụng công nghệ thông tin để giải quyết nhu cầu của cuộc sống trở nên
                            quen thuộc. Khi bạn cần tìm một trang web đáng tin cậy để đặt vé xe, VivuToday.com sẽ là người bạn đáng tin
                            để giúp bạn di chuyển một cách an toàn và tiện lợi.
                        </p>
                    </div>

                    <div className={styles.systemCards}>
                        <div className={styles.systemCardBlue}>
                            <p>
                                Chúng tôi <b>cam kết đảm bảo</b> cho bạn môi trường đáng tin cậy để đặt vé xe. Với việc kiểm tra độ tin cậy và sự hợp tác
                                với các đối tác uy tín, chúng tôi đảm bảo mỗi chuyến đi của bạn diễn ra <b>an toàn và suôn sẻ</b>.
                            </p>
                            <h5>An Toàn Được Đảm Bảo</h5>
                        </div>
                        <div className={styles.systemCardBlue}>
                            <p>
                                Với đội ngũ tư vấn viên chuyên nghiệp luôn sẵn sàng <b>hỗ trợ 24/7</b>, chúng tôi sẽ giúp bạn mọi lúc bạn cần. Điều này đảm bảo
                                bạn luôn có <b>một người bạn đồng hành đáng tin</b> trong mỗi hành trình.
                            </p>
                            <h5>Hỗ Trợ Tận Tâm</h5>
                        </div>
                        <div className={styles.systemCardOutline}>
                            <div className={styles.statLine}><span className={styles.statNumber}>1500+</span> <span>nhà xe</span></div>
                            <div className={styles.statLine}><span className={styles.statNumber}>5000+</span> <span>lịch trình</span></div>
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
                    <h2 className={styles.reasonsTitle}>Lý do bạn nên đặt vé tại <span className={styles.brand}>Vivutoday.com</span></h2>
                    <div className={styles.reasonsGrid}>
                        <div className={styles.reasonsCol}>
                            <div className={styles.reasonItem}>
                                <h5 className={styles.reasonHeading}>Tìm Kiếm Thông Tin Một Cách Dễ Dàng</h5>
                                <p>
                                    Giao diện của VivuToday.com được thiết kế để giúp bạn tìm kiếm thông tin nhà xe, giờ khởi hành,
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
                                    Chất lượng là một yếu tố quan trọng. Trên giao diện của VivuToday.com, bạn có thể chọn lựa những nhà xe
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
            <section className={styles.reviewsHeroSection}>
                <div className={styles.reviewsHeroContainer}>
                    <div className={styles.reviewsLeft}>
                        <span className={styles.reviewsBadge}>Đánh giá khách hàng</span>
                        <h2 className={styles.reviewsHeroTitle}>Khách hàng nói gì về Vivutoday</h2>
                        {loading && <p>Đang tải đánh giá...</p>}
                        {error && !loading && <p>Không tải được dữ liệu: {error}</p>}
                        {!loading && !error && reviews.length === 0 && <p>Chưa có đánh giá nào.</p>}
                        <div className={styles.testimonialCard}>
                            <div className={styles.testimonialHeader}>
                                {reviews[activeIndex]?.avatarUrl ? (
                                    <img
                                        className={styles.avatar}
                                        src={reviews[activeIndex].avatarUrl}
                                        alt={reviews[activeIndex].name}
                                    />
                                ) : (
                                    <div className={styles.avatar} aria-hidden="true" style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontWeight: 700,
                                        color: "#111827",
                                        background: "#E5E7EB",
                                    }}>
                                        {(() => {
                                            const name = (reviews[activeIndex]?.name || "").trim();
                                            if (!name) return "?";
                                            const parts = name.split(/\s+/);
                                            const last = parts[parts.length - 1] || "";
                                            return (last.charAt(0) || "?").toUpperCase();
                                        })()}
                                    </div>
                                )}
                                <div className={styles.tMeta}>
                                    <strong className={styles.tName}>{reviews[activeIndex]?.name || ""}</strong>
                                    <span className={styles.tRole}>Khách du lịch</span>
                                </div>
                                <div className={styles.tStars} aria-label={`Đánh giá ${reviews[activeIndex]?.rating ?? 0} sao`}>
                                    {Array.from({ length: 5 }, (_, i) => (
                                        <span key={i} className={i < (reviews[activeIndex]?.rating ?? 0) ? styles.starActive : styles.starInactive}>★</span>
                                    ))}
                                </div>
                                <div className={styles.moreWrap}>
                                    <button
                                        type="button"
                                        className={styles.moreBtn}
                                        aria-label="Tuỳ chọn đánh giá"
                                        onClick={() => setMenuOpenIndex(menuOpenIndex === activeIndex ? null : activeIndex)}
                                    >
                                        ⋮
                                    </button>
                                    {menuOpenIndex === activeIndex && (
                                        <div className={styles.moreMenu}>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const r = reviews[activeIndex];
                                                    setEditingIndex(activeIndex);
                                                    setEditForm({ name: r.name, country: r.country, rating: r.rating, comment: r.comment });
                                                    setIsEditOpen(true);
                                                    setMenuOpenIndex(null);
                                                }}
                                            >Chỉnh sửa review</button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setDeletingIndex(activeIndex);
                                                    setIsDeleteOpen(true);
                                                    setMenuOpenIndex(null);
                                                }}
                                            >Xóa review</button>
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className={styles.testimonialBody}>
                                <div className={styles.fadeSwap} key={activeIndex}>
                                    <p className={styles.tQuote}>{reviews[activeIndex] ? `"${reviews[activeIndex].comment}"` : ""}</p>
                                </div>
                            </div>
                            <div className={styles.carouselControls}>
                                <button className={styles.navBtn} onClick={prevReview} aria-label="Đánh giá trước">‹</button>
                                <div className={styles.carouselDots}>
                                    {reviews.map((_, i) => (
                                        <button
                                            key={i}
                                            className={`${styles.dot} ${i === activeIndex ? styles.dotActive : ""}`}
                                            aria-label={`Chuyển tới đánh giá ${i + 1}`}
                                            onClick={() => goTo(i)}
                                        />
                                    ))}
                                </div>
                                <button className={styles.navBtn} onClick={nextReview} aria-label="Đánh giá tiếp">›</button>
                            </div>
                        </div>
                    </div>
                    <div className={styles.reviewsRight}>
                        <div className={styles.phoneMockup}>
                            <img src={heroImg} alt="Social phone mockup" className={styles.phoneImage} />
                        </div>
                    </div>
                </div>
            </section>
            {/* Section: Liên hệ với chúng tôi */}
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
                            const saveReview = fetch(`${apiBase}/customerReviews`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify(reviewPayload),
                            });
                            const saveContact = fetch(`${apiBase}/contacts`, {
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
            {/* Modal chỉnh sửa review */}
            {isEditOpen && (
                <div className={styles.modalBackdrop} onClick={() => setIsEditOpen(false)}>
                    <div className={styles.modalWrap} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3 className={styles.modalTitle}>Chỉnh sửa đánh giá</h3>
                        </div>
                        <div className={styles.modalBody}>
                            <form
                                className={styles.modalForm}
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    if (editingIndex == null) return;
                                    const current = reviews[editingIndex];
                                    if (!current) return;
                                    const payload = { ...current, ...editForm } as Review;
                                    fetch(`${apiBase}/customerReviews/${current.id}`, {
                                        method: "PATCH",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify(payload),
                                    })
                                        .then((res) => {
                                            if (!res.ok) throw new Error(`HTTP ${res.status}`);
                                            return res.json();
                                        })
                                        .then((updated: Review) => {
                                            const next = reviews.map((item, idx) => (idx === editingIndex ? { ...item, ...updated } : item));
                                            setReviews(next);
                                            setIsEditOpen(false);
                                        })
                                        .catch((err) => {
                                            alert(`Không lưu được chỉnh sửa: ${String(err)}`);
                                        });
                                }}
                            >
                                <label>
                                    <span>Họ tên</span>
                                    <input
                                        value={editForm.name}
                                        onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                                    />
                                </label>
                                <label>
                                    <span>Quốc gia</span>
                                    <input
                                        value={editForm.country}
                                        onChange={(e) => setEditForm((f) => ({ ...f, country: e.target.value }))}
                                    />
                                </label>
                                <label>
                                    <span>Đánh giá (1-5)</span>
                                    <input
                                        type="number"
                                        min={1}
                                        max={5}
                                        value={editForm.rating}
                                        onChange={(e) =>
                                            setEditForm((f) => ({ ...f, rating: Math.min(5, Math.max(1, Number(e.target.value))) }))
                                        }
                                    />
                                </label>
                                <label className={styles.modalFullRow}>
                                    <span>Nội dung</span>
                                    <textarea
                                        rows={3}
                                        value={editForm.comment}
                                        onChange={(e) => setEditForm((f) => ({ ...f, comment: e.target.value }))}
                                    />
                                </label>
                                <div className={styles.modalActions}>
                                    <button type="submit" className={styles.modalPrimary}>Lưu</button>
                                    <button type="button" className={styles.modalSecondary} onClick={() => setIsEditOpen(false)}>
                                        Huỷ
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
            {/* Modal xác nhận xóa review */}
            {isDeleteOpen && (
                <div className={styles.modalBackdrop} onClick={() => setIsDeleteOpen(false)}>
                    <div className={styles.modalWrap} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3 className={styles.modalTitle}>Xóa đánh giá</h3>
                        </div>
                        <div className={styles.modalBody}>
                            <div className={styles.modalForm}>
                                <p>Bạn có chắc muốn xóa đánh giá này? Hành động không thể hoàn tác.</p>
                                <div className={styles.modalActions}>
                                    <button
                                        type="button"
                                        className={styles.modalDanger}
                                        onClick={() => {
                                            if (deletingIndex == null) return;
                                            const current = reviews[deletingIndex];
                                            if (!current) return;
                                            fetch(`${apiBase}/customerReviews/${current.id}`, { method: "DELETE" })
                                                .then((res) => {
                                                    if (!res.ok) throw new Error(`HTTP ${res.status}`);
                                                })
                                                .then(() => {
                                                    const next = reviews.filter((_, idx) => idx !== deletingIndex);
                                                    setReviews(next);
                                                    setActiveIndex((i) => {
                                                        if (next.length === 0) return 0;
                                                        return Math.min(i, next.length - 1);
                                                    });
                                                    setIsDeleteOpen(false);
                                                    setDeletingIndex(null);
                                                })
                                                .catch((err) => {
                                                    alert(`Không thể xóa: ${String(err)}`);
                                                });
                                        }}
                                    >Xóa</button>
                                    <button
                                        type="button"
                                        className={styles.modalSecondary}
                                        onClick={() => {
                                            setIsDeleteOpen(false);
                                            setDeletingIndex(null);
                                        }}
                                    >Huỷ</button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <Footer />
        </>
    );
}

export default Introduce