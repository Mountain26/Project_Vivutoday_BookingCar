import Header from "../components/Header";
import Footer from "../components/Footer";
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

type Company = {
    id: string | number;
    name: string;
    address: string;
    phone?: string;
    description?: string;
    email?: string;
    licenseNumber?: string;
    licenseExpiry?: string;
    status?: string;
    image?: string;
};

export default function CompanyDetail() {
    const { id } = useParams();
    const [company, setCompany] = useState<Company | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const apiUrl = (import.meta as unknown as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || "http://localhost:8080";
                const res = await fetch(`${apiUrl}/companies/${id}`);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data: Company = await res.json();
                setCompany(data);
                setError(null);
            } catch (e) {
                console.error("Failed to load company", e);
                setError("Không tải được dữ liệu nhà xe. Hãy bật API.");
            } finally {
                setLoading(false);
            }
        };
        if (id) load();
    }, [id]);

    return (
        <>
            <Header />
            <main style={{ maxWidth: 860, margin: "24px auto", padding: "0 16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                    <Link to="/information" style={{ textDecoration: "none", color: "#2563EB" }}>← Quay lại danh sách nhà xe</Link>
                </div>
                {loading && <p>Đang tải dữ liệu…</p>}
                {!loading && error && <p>{error}</p>}
                {!loading && !error && !company && <p>Không tìm thấy nhà xe.</p>}
                {company && (
                    <article style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 28, lineHeight: 1.65 }}>
                        <header style={{ marginBottom: 16 }}>
                            <h1 style={{ margin: "0 0 8px", fontSize: 28 }}>{company.name}</h1>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", color: "#6B7280" }}>
                                <span style={{ padding: "2px 8px", borderRadius: 999, background: company.status === "inactive" ? "#FEE2E2" : "#DCFCE7", color: company.status === "inactive" ? "#991B1B" : "#166534", fontSize: 12 }}>
                                    {company.status === "inactive" ? "Ngưng hoạt động" : "Hoạt động"}
                                </span>
                                <span>•</span>
                                <span>{company.address || "Chưa có địa chỉ"}</span>
                                <span>•</span>
                                <span>Mã nhà xe: {company.id}</span>
                            </div>
                        </header>

                        {company.image && (
                            <figure style={{ margin: "16px 0", borderRadius: 12, overflow: "hidden", border: "1px solid #E5E7EB" }}>
                                <img
                                    src={company.image}
                                    alt={company.name}
                                    style={{ width: "100%", display: "block", maxHeight: 360, objectFit: "cover" }}
                                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                                />
                            </figure>
                        )}

                        {company.description && (
                            <section>
                                <h2 style={{ fontSize: 20, margin: "16px 0 8px" }}>Giới thiệu</h2>
                                <p style={{ margin: 0 }}>{company.description}</p>
                            </section>
                        )}

                        {(company.phone || company.email) && (
                            <section style={{ marginTop: 16 }}>
                                <h2 style={{ fontSize: 20, margin: "0 0 8px" }}>Thông tin liên hệ</h2>
                                <ul style={{ margin: 0, paddingLeft: 18 }}>
                                    {company.phone && (
                                        <li>
                                            Điện thoại: <a href={`tel:${company.phone}`} style={{ color: "#2563EB", textDecoration: "none" }}>{company.phone}</a>
                                        </li>
                                    )}
                                    {company.email && (
                                        <li>
                                            Email: <a href={`mailto:${company.email}`} style={{ color: "#2563EB", textDecoration: "none" }}>{company.email}</a>
                                        </li>
                                    )}
                                </ul>
                            </section>
                        )}

                        {(company.licenseNumber || company.licenseExpiry) && (
                            <section style={{ marginTop: 16 }}>
                                <h2 style={{ fontSize: 20, margin: "0 0 8px" }}>Giấy phép hoạt động</h2>
                                <div style={{ display: "grid", gap: 4 }}>
                                    {company.licenseNumber && (<div><strong>Số giấy phép:</strong> {company.licenseNumber}</div>)}
                                    {company.licenseExpiry && (<div><strong>Ngày hết hạn:</strong> {new Date(company.licenseExpiry).toLocaleDateString("vi-VN")}</div>)}
                                </div>
                            </section>
                        )}
                    </article>
                )}
            </main>
            <Footer />
        </>
    );
}
