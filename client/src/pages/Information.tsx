import { ArrowUpRight, MapPin, Phone } from "lucide-react";
import LoadingState from "../components/LoadingState";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { apiFetch } from "../api/http";
import { API_BASE_URL } from "../api/config";
import styles from "../styles/Information.module.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
// Sử dụng các ảnh có sẵn trong thư mục assets/img để tránh lỗi import
import ThanhNhung from "../assets/img/ThanhNhung.png";
import VanNam from "../assets/img/VanNam.png";
import XuanQuynh from "../assets/img/XuanQuynh.png";
import HongThinh from "../assets/img/HongThinh.png";
import ChiTam from "../assets/img/ChiTam.png";
import QuangGiang from "../assets/img/QuangGiang.jpg";
import Logo from "../assets/img/goviet-logo.webp";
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
    const [companies, setCompanies] = useState<Company[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const apiUrl = API_BASE_URL;
                const res = await apiFetch(`${apiUrl}/companies`);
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
                setError("Không tải được danh sách nhà xe.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const pagination = usePagination(companies, 6);

    return (
        <>
            <Header />
            <section className={styles.wrapper}>
                <div className={styles.titleRow}>
                    <span className={styles.titleMarker} />
                    <h1 className={styles.pageTitle}>Thông tin nhà xe</h1>
                </div>

                <p className={styles.intro}>Thông tin liên hệ, tuyến xe và lịch khởi hành của các nhà xe trên hệ thống.</p>

                {loading && (
                    <LoadingState variant="cards" label="Đang tải dữ liệu…" />
                )}
                {!loading && error && (
                    <p style={{ textAlign: "center", marginTop: 24 }}>
                        {error} Vui lòng thử lại sau.
                    </p>
                )}
                {!loading && !error && companies.length === 0 && (
                    <p style={{ textAlign: "center", marginTop: 24 }}>Không có nhà xe để hiển thị.</p>
                )}

                <div className={`${styles.grid} paginated-card-grid`}>
                    {pagination.items.map((company) => (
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
                                <h2 className={styles.cardTitle}><Link to={`/companies/${company.id}`}>{company.name}</Link></h2>
                                <p className={styles.cardAddress}><MapPin size={16} aria-hidden="true"/><span>{company.address || 'Địa chỉ đang được cập nhật'}</span></p>
                                {company.description && <p className={styles.description}>{company.description}</p>}
                            </div>
                            <div className={styles.cardFooter}>
                                {company.phone && <a className={styles.phone} href={`tel:${company.phone}`}><Phone size={15} aria-hidden="true"/>{company.phone}</a>}
                                <Link className={styles.detailBtn} to={`/companies/${company.id}`}>Xem nhà xe <ArrowUpRight size={17} aria-hidden="true"/></Link>
                            </div>
                        </article>
                    ))}
                </div>

                <Pagination {...pagination} label="nhà xe" />

                <p className={styles.pageNote}>
                    Danh bạ hiện có {companies.length} nhà xe trên hệ thống. Mở trang chi tiết để xem thông tin liên hệ và mô tả của từng nhà xe.
                </p>
            </section>
            <Footer />
        </>
    );
}

export default Information