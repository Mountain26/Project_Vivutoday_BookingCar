import styles from "../styles/Information.module.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useState, useMemo, useEffect } from "react";
import Nhaxe from "../assets/img/5531ac18db42674dbb82de5b616e6931d9598fcf (1).png";
import Nhaxe2 from "../assets/img/b45ba0705ecc8a2fd14cb926cb61ee259ec22262.png";
import Nhaxe3 from "../assets/img/95a432c6605d9c8d935c89e5cd4e1965abca561d.png";
import Nhaxe4 from "../assets/img/93c1f21d885da003d5f06c883d0a6343a17197a2.png";
import Nhaxe5 from "../assets/img/7d0cf16d1032aebc18385e95431ec03293340a7c.png";
import Nhaxe6 from "../assets/img/5531ac18db42674dbb82de5b616e6931d9598fcf.png";
import Nhaxe7 from "../assets/img/5a26e37db8883d9d769ca961b989885d521a57b7.png";
type Bus = { id: string | number; name: string; address: string; imgKey: keyof typeof imgMap } & { img?: string };
const imgMap = {
    Nhaxe,
    Nhaxe2,
    Nhaxe3,
    Nhaxe4,
    Nhaxe5,
    Nhaxe6,
    Nhaxe7,
};

function Information() {
    const pageSize = 8;
    const [page, setPage] = useState(1);
    const [buses, setBuses] = useState<Bus[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const apiUrl = (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || "http://localhost:8080";
                const res = await fetch(`${apiUrl}/buses`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data: Omit<Bus, "img">[] = await res.json();
                const withImg = data.map((b) => ({ ...b, img: imgMap[b.imgKey] }));
                setBuses(withImg);
                setError(null);
            } catch (e) {
                console.error("Failed to load buses", e);
                setError("Không tải được dữ liệu nhà xe. Hãy bật API.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const totalPages = Math.ceil(buses.length / pageSize);
    const pageData = useMemo(() => {
        const start = (page - 1) * pageSize;
        return buses.slice(start, start + pageSize);
    }, [page, buses]);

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

                {loading && (
                    <p style={{ textAlign: "center", marginTop: 24 }}>Đang tải dữ liệu…</p>
                )}
                {!loading && error && (
                    <p style={{ textAlign: "center", marginTop: 24 }}>
                        {error} — chạy `json-server` ở thư mục server.
                    </p>
                )}
                {!loading && !error && buses.length === 0 && (
                    <p style={{ textAlign: "center", marginTop: 24 }}>Không có nhà xe để hiển thị.</p>
                )}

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

                {totalPages > 0 && (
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
                )}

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