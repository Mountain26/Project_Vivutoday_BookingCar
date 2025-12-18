import styles from "../styles/Information.module.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
// Sử dụng các ảnh có sẵn trong thư mục assets/img để tránh lỗi import
import ThanhNhung from "../assets/img/ThanhNhung.png";
import VanNam from "../assets/img/VanNam.png";
import XuanQuynh from "../assets/img/XuanQuynh.png";
import HongThinh from "../assets/img/HongThinh.png";
import ChiTam from "../assets/img/ChiTam.png";
import QuangGiang from "../assets/img/QuangGiang.jpg";
import Logo from "../assets/img/logoxin.png";
import BinhHa from "../assets/img/BinhHa.jpg";
import KhangPhat from "../assets/img/KhangPhat.jpg";
type Company = { id: string | number; name: string; address: string; imgKey?: keyof typeof imgMap; phone?: string; description?: string; email?: string; licenseNumber?: string; licenseExpiry?: string; status?: string; image?: string; } & { img?: string };
const imgMap = {
    ThanhNhung,
    VanNam,
    XuanQuynh,
    HongThinh,
    ChiTam,
    QuangGiang,
    Logo,
    BinhHa,
    KhangPhat,
};

function Information() {
    const pageSize = 8;
    const [page, setPage] = useState(1);
    const [companies, setCompanies] = useState<Company[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const apiUrl = (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || "http://localhost:8080";
                const res = await fetch(`${apiUrl}/companies`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data: Array<Omit<Company, "img"> & { image?: string }> = await res.json();
                const fallbackList = ["ThanhNhung", "VanNam", "XuanQuynh", "HongThinh", "ChiTam", "QuangGiang", "BinhHa", "KhangPhat"] as const;
                const resolveImage = (src?: string, fallback?: string) => {
                    if (!src) return fallback || imgMap.Logo;
                    const s = src.trim();
                    if (/^https?:\/\//.test(s) || s.startsWith("/")) return s;
                    const asset = (imgMap as Record<string, string>)[s];
                    return asset || fallback || imgMap.Logo;
                };
                const withImg = data.map((c, idx) => {
                    const keyImg = c.imgKey ? imgMap[c.imgKey] : undefined;
                    const fallbackKey = fallbackList[idx % fallbackList.length];
                    const fallback = keyImg || imgMap[fallbackKey] || imgMap.Logo;
                    return { ...c, img: resolveImage(c.image, fallback) };
                });
                setCompanies(withImg);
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

    const totalPages = Math.ceil(companies.length / pageSize);
    const pageData = useMemo(() => {
        const start = (page - 1) * pageSize;
        return companies.slice(start, start + pageSize);
    }, [page, companies]);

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
                {!loading && !error && companies.length === 0 && (
                    <p style={{ textAlign: "center", marginTop: 24 }}>Không có nhà xe để hiển thị.</p>
                )}

                <div className={styles.grid}>
                    {pageData.map((company) => (
                        <article key={company.id} className={styles.card}>
                            <div className={styles.cardImageWrap}>
                                <img
                                    className={styles.cardImage}
                                    src={company.img}
                                    alt={company.name}
                                    onError={(e) => { (e.currentTarget as HTMLImageElement).src = imgMap.Logo; }}
                                />
                            </div>
                            <div className={styles.cardBody}>
                                <h3 className={styles.cardTitle}>
                                    <Link to={`/companies/${company.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                                        {company.name}
                                    </Link>
                                </h3>
                                <p className={styles.cardAddress}>
                                    <span className={styles.addressIcon}>📍</span>
                                    {company.address}
                                </p>
                                {company.phone && (
                                    <p className={styles.cardAddress}>
                                        <span className={styles.addressIcon}>📞</span>
                                        {company.phone}
                                    </p>
                                )}
                                {company.description && (
                                    <p className={styles.cardAddress}>
                                        <span className={styles.addressIcon}>ℹ️</span>
                                        <span style={{ fontWeight: 600 }}>Mô tả (địa chỉ cụ thể): </span>
                                        {company.description}
                                    </p>
                                )}
                                {company.email && (
                                    <p className={styles.cardAddress}>
                                        <span className={styles.addressIcon}>✉️</span>
                                        {company.email}
                                    </p>
                                )}
                            </div>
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