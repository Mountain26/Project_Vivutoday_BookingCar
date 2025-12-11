import styles from "../styles/Information.module.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useState, useMemo } from "react";
import Nhaxe from "../assets/img/5531ac18db42674dbb82de5b616e6931d9598fcf (1).png";
import Nhaxe2 from "../assets/img/b45ba0705ecc8a2fd14cb926cb61ee259ec22262.png";
import Nhaxe3 from "../assets/img/95a432c6605d9c8d935c89e5cd4e1965abca561d.png";
import Nhaxe4 from "../assets/img/93c1f21d885da003d5f06c883d0a6343a17197a2.png";
import Nhaxe5 from "../assets/img/7d0cf16d1032aebc18385e95431ec03293340a7c.png";
import Nhaxe6 from "../assets/img/5531ac18db42674dbb82de5b616e6931d9598fcf.png";
import Nhaxe7 from "../assets/img/5a26e37db8883d9d769ca961b989885d521a57b7.png";
const sampleBuses = [
    {
        id: 1,
        name: "Nhà xe Thanh Nhung",
        address: "Trụ sở chính: 446 XươngGiang, P. Ngô Quyền, Tp. Bắc Giang, tỉnh Bắc Giang",
        img: Nhaxe,
    },
    {
        id: 2,
        name: "Nhà xe Xuân Quỳnh",
        address: "Trụ sở chính: 38 Bùi Thị Xuân, P. Lê Thanh Nghị, Hải Phòng",
        img: Nhaxe2,
    },
    {
        id: 3,
        name: "Nhà xe Quang Giang (Quang Tuyến)",
        address: "Trụ sở chính: 101 Nguyễn Trãi, P. Nguyễn Trãi, Tp. Hà Giang, Hà Giang",
        img: Nhaxe3,
    },
    {
        id: 4,
        name: "Nhà xe Văn Năm",
        address: "Trụ sở chính: X. Phượng Vĩ, H. Cẩm Khê, Phú Thọ",
        img: Nhaxe4,
    },
    {
        id: 5,
        name: "Nhà xe Chí Tâm",
        address: "Trụ sở chính: Thôn Tân Lập 4, X. Pong Drang, H. Krông Búk, Đắk Lắk",
        img: Nhaxe5,
    },
    {
        id: 6,
        name: "Nhà xe Hồng Thịnh",
        address: "Trụ sở chính: 62 Phạm Văn Động, Tổ 1, P. Hưng Thành, Tuyên Quang",
        img: Nhaxe6,
    },
    {
        id: 7,
        name: "Nhà xe Bình Hà",
        address: "Trụ sở chính: Quốc Lộ 21B, X. Hải Quang, H. Hải Hậu, Nam Định",
        img: Nhaxe7,
    },
    {
        id: 8,
        name: "Nhà xe Khang Phát",
        address: "Trụ sở chính: 238 Nguyễn Tất Thành, TT Krông Kmar, H. Krông Bông, Đắk Lắk",
        img: Nhaxe2,
    },
    // thêm 8 nhà xe bất kỳ
    {
        id: 9,
        name: "Nhà xe Phú Quý",
        address: "Trụ sở chính: 12 Lý Thường Kiệt, Q.10, TP.HCM",
        img: Nhaxe3,
    },
    {
        id: 10,
        name: "Nhà xe Hải Đăng",
        address: "Trụ sở chính: 45 Trần Phú, Nha Trang, Khánh Hòa",
        img: Nhaxe4,
    },
    {
        id: 11,
        name: "Nhà xe Minh Phát",
        address: "Trụ sở chính: 8 Nguyễn Huệ, Q.1, TP.HCM",
        img: Nhaxe5,
    },
    {
        id: 12,
        name: "Nhà xe Sơn Tùng",
        address: "Trụ sở chính: 210 Lê Duẩn, Đà Nẵng",
        img: Nhaxe6,
    },
    {
        id: 13,
        name: "Nhà xe Gia Hưng",
        address: "Trụ sở chính: 33 Phan Chu Trinh, Buôn Ma Thuột",
        img: Nhaxe7,
    },
    {
        id: 14,
        name: "Nhà xe Bắc Nam",
        address: "Trụ sở chính: 99 Hoàng Diệu, Hà Nội",
        img: Nhaxe,
    },
    {
        id: 15,
        name: "Nhà xe Thiên Ân",
        address: "Trụ sở chính: 77 Hai Bà Trưng, Vinh, Nghệ An",
        img: Nhaxe2,
    },
    {
        id: 16,
        name: "Nhà xe An Khang",
        address: "Trụ sở chính: 18 Phạm Văn Đồng, Quy Nhơn, Bình Định",
        img: Nhaxe3,
    },
    {
        id: 17,
        name: "Nhà xe Phương Đông",
        address: "Trụ sở chính: 150 Nguyễn Văn Cừ, Q.5, TP.HCM",
        img: Nhaxe4,
    },

];

function Information() {
    const pageSize = 8;
    const [page, setPage] = useState(1);
    const totalPages = Math.ceil(sampleBuses.length / pageSize);
    const pageData = useMemo(() => {
        const start = (page - 1) * pageSize;
        return sampleBuses.slice(start, start + pageSize);
    }, [page]);

    const goToPage = (p: number) => {
        if (p < 1 || p > totalPages) return;
        setPage(p);
    };

    return (
        <>
            <Header />
            <section className={styles.wrapper}>
                <div className={styles.titleRow}>
                    <span className={styles.titleMarker} />
                    <h1 className={styles.pageTitle}>NHÀ XE</h1>
                </div>

                <div className={styles.grid}>
                    {pageData.map((bus) => (
                        <article key={bus.id} className={styles.card}>
                            <div className={styles.cardImageWrap}>
                                <img className={styles.cardImage} src={bus.img} alt={bus.name} />
                            </div>
                            <div className={styles.cardBody}>
                                <h3 className={styles.cardTitle}>{bus.name}</h3>
                                <p className={styles.cardAddress}>
                                    <span className={styles.addressIcon}>📍</span>
                                    {bus.address}
                                </p>
                            </div>
                            <div className={styles.cardFooter}></div>
                        </article>
                    ))}
                </div>

                <div className={styles.pagination}>
                    <button
                        className={styles.pageBtn}
                        onClick={() => goToPage(page - 1)}
                        aria-label="Trang trước"
                        disabled={page === 1}
                    >
                        ‹
                    </button>
                    {(totalPages <= 4
                        ? Array.from({ length: totalPages }, (_, i) => i + 1)
                        : Array.from({ length: 4 }, (_, i) => i + 1)
                    ).map((p) => (
                        <button
                            key={p}
                            className={`${styles.pageBtn} ${p === page ? styles.activePage : ""}`}
                            onClick={() => goToPage(p)}
                        >
                            {p}
                        </button>
                    ))}
                    {totalPages > 4 && <span className={styles.pageDots}>...</span>}
                    {totalPages > 4 && (
                        <button
                            className={`${styles.pageBtn} ${page === totalPages ? styles.activePage : ""}`}
                            onClick={() => goToPage(totalPages)}
                        >
                            {totalPages}
                        </button>
                    )}
                    <button
                        className={styles.pageBtn}
                        onClick={() => goToPage(page + 1)}
                        aria-label="Trang sau"
                        disabled={page === totalPages}
                    >
                        ›
                    </button>
                </div>

                <p className={styles.pageNote}>
                    Nhà xe – Vivutoday.com | Hệ thống đặt vé xe online cao cấp, dễ dàng tra cứu giá vé, lịch trình, số điện thoại, tuyến đường
                    của 1000+ hãng xe chất lượng tốt nhất.
                </p>
            </section>
            <Footer />
        </>
    );
}

export default Information