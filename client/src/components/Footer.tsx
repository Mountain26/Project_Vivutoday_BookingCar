import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../api/config";
import styles from "../styles/Footer.module.css";
import dmca from "../assets/img/dmca_protected_15_120.png";
import trust from "../assets/img/handle_cert.png";
import ministry from "../assets/img/BCT-LOGO.webp.png";

type Entry = { id: string | number; name?: string; stations_name?: string };
const carrierNames = [
  "Sao Việt",
  "Hoa Mai",
  "Hạ Long Travel",
  "Quốc Đạt",
  "Thanh Bình Xanh",
  "Thiện Thành limousine",
  "Hồng Sơn Phú Yên",
  "Tiến Oanh",
  "Hải Âu",
  "Chí Nghĩa",
  "Hưng Long",
  "Kim Mạnh Hùng",
  "Tuấn Hưng",
  "Khanh Phong",
  "An Anh (Quê Hương)",
  "Minh Quốc",
  "Văn Minh",
  "Anh Tuyên",
  "Điền Linh",
  "Hạnh Cafe",
  "Tuấn Nga",
  "Ngọc Ánh Sài Gòn",
  "Hùng Cường",
  "Thuận Tiến",
];
const stationNames = [
  "Bến xe Miền Đông",
  "Bến xe Trung tâm Đà Nẵng",
  "Bến xe Gia Lâm",
  "Bến xe Mỹ Đình",
  "Bến xe An Sương",
  "Bến xe Nước Ngầm",
  "Bến xe Miền Tây",
];
const routeLinks = [
  ["Xe Sài Gòn đi Buôn Mê Thuột", "Hồ Chí Minh", "Buôn Ma Thuột"],
  ["Xe Sài Gòn đi Vũng Tàu", "Hồ Chí Minh", "Vũng Tàu"],
  ["Xe Sài Gòn đi Nha Trang", "Hồ Chí Minh", "Nha Trang"],
  ["Xe Sài Gòn đi Đà Lạt", "Hồ Chí Minh", "Đà Lạt"],
  ["Xe Hà Nội đi Sapa", "Hà Nội", "Sa Pa"],
  ["Xe Hà Nội đi Hải Phòng", "Hà Nội", "Hải Phòng"],
  ["Xe Hà Nội đi Vinh", "Hà Nội", "Vinh"],
];
const limoLinks = [
  ["Sài Gòn", "Đà Lạt"],
  ["Sài Gòn", "Vũng Tàu"],
  ["Sài Gòn", "Nha Trang"],
  ["Hà Nội", "Hải Phòng"],
  ["Hà Nội", "Hạ Long"],
  ["Hà Nội", "Sapa"],
  ["Hà Nội", "Quảng Ninh"],
];
const search = (from: string, to: string) =>
  `/ticket?${new URLSearchParams({ from: from === "Sài Gòn" ? "Hồ Chí Minh" : from, to: to === "Sapa" ? "Sa Pa" : to })}`;
export default function Footer() {
  const [directory, setDirectory] = useState<{
    companies: Entry[];
    stations: Entry[];
  }>({ companies: [], stations: [] });
  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      axios.get(`${API_BASE_URL}/companies`, { signal: controller.signal }),
      axios.get(`${API_BASE_URL}/stations`, { signal: controller.signal }),
    ])
      .then(([companies, stations]) =>
        setDirectory({ companies: companies.data, stations: stations.data }),
      )
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const companyUrl = (name: string) => {
    const record = directory.companies.find((item) => item.name === name);
    return record ? `/companies/${record.id}` : "/information";
  };
  const stationUrl = (name: string) => {
    const record = directory.stations.find(
      (item) => item.stations_name === name,
    );
    return record ? `/stations/${record.id}` : "/station";
  };
  return (
    <footer className={styles.footer}>
      <div className={styles.directory}>
        <div className={styles.topGrid}>
          <section className={styles.news}>
            <h2>Tin tức</h2>
            <ul>
              <li>
                <Link to="/news/chon-xe-limousine">
                  Xe Limousine – Đẳng cấp hạng thương gia thời đại mới
                </Link>
              </li>
              <li>
                <Link to="/news/ben-xe-vung-tau">
                  Tổng quan các bến xe Vũng Tàu – Giới thiệu thông tin lịch
                  trình nhà xe
                </Link>
              </li>
              <li>
                <Link to="/news/xe-di-da-lat">
                  Nhà xe limousine, xe giường nằm đi Đà Lạt
                </Link>
              </li>
            </ul>
          </section>
          <section>
            <h2>Tuyến đường</h2>
            <ul>
              {routeLinks.map(([label, from, to]) => (
                <li key={label}>
                  <Link to={search(from, to)}>{label}</Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2>Xe limousine</h2>
            <ul>
              {limoLinks.map(([from, to]) => (
                <li key={from + to}>
                  <Link to={search(from, to) + "&vip=true"}>
                    Xe Limousine {from} đi {to}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className={styles.middleGrid}>
          <section>
            <h2>Bến xe</h2>
            <ul>
              {stationNames.map((name) => (
                <li key={name}>
                  <Link to={stationUrl(name)}>{name}</Link>
                </li>
              ))}
            </ul>
          </section>
          {[0, 1, 2].map((column) => (
            <section
              key={column}
              aria-label={column ? "Nhà xe tiếp theo" : "Nhà xe"}
            >
              {column === 0 && <h2>Nhà xe</h2>}
              <ul>
                {carrierNames.slice(column * 8, column * 8 + 8).map((name) => (
                  <li key={name}>
                    <Link to={companyUrl(name)}>Xe {name}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className={styles.bottomGrid}>
          <section>
            <h2>Về Chúng Tôi</h2>
            <ul>
              <li>
                <Link to="/introduce">Giới Thiệu GoViet</Link>
              </li>
              <li>
                <Link to="/contact">Liên Hệ</Link>
              </li>
              <li>
                <Link to="/introduce#gia-tri-cot-loi">Giá trị cốt lõi</Link>
              </li>
            </ul>
          </section>
          <section>
            <h2>Hỗ Trợ</h2>
            <ul>
              <li>
                <Link to="/policies/bao-mat">Chính sách bảo mật</Link>
              </li>
              <li>
                <Link to="/policies/dieu-khoan">
                  Chính sách điều khoản và giao dịch chung
                </Link>
              </li>
              <li>
                <Link to="/policies/doi-tra-hoan-tien">
                  Chính sách đổi trả và hoàn tiền
                </Link>
              </li>
              <li>
                <Link to="/policies/thanh-toan">Chính sách thanh toán</Link>
              </li>
              <li>
                <Link to="/policies/quy-che">Quy chế hoạt động</Link>
              </li>
            </ul>
          </section>
          <section className={styles.contact}>
            <h2>Liên hệ</h2>
            <p>
              Hotline:{" "}
              <a href="tel:1900996678">
                <strong>1900.996.678</strong>
              </a>
            </p>
            <small>(Cước phí: 1.000 đồng/phút)</small>
            <p>
              Hotline:{" "}
              <a href="tel:19000179">
                <strong>1900.0179</strong>
              </a>
            </p>
            <small>Cước phí: 8000đ/phút (dịch Vụ đặt vé nhanh 24/7)</small>
          </section>
          <section className={styles.certifications}>
            <h2>Chứng nhận</h2>
            <img src={dmca} alt="DMCA" width="90" height="40" />
            <img src={trust} alt="Tín nhiệm mạng" width="90" height="40" />
            <img
              src={ministry}
              alt="Đã thông báo Bộ Công Thương"
              width="90"
              height="34"
            />
          </section>
        </div>
      </div>
      <div className={styles.legal}>
        <p>
          <strong>Công Ty TNHH TRUYỀN THÔNG PRAZ</strong>
        </p>
        <p>
          Địa chỉ: 242 đường Yên Ninh, phường Mỹ Đông, Tp. Phan Rang – Tháp
          Chàm, tỉnh Ninh Thuận
        </p>
        <p>Giấy phép kinh doanh số: 4500645243</p>
        <p>Cấp ngày 16/11/2020 bởi Sở Kế Hoạch Và Đầu Tư Tỉnh Ninh Thuận</p>
        <p>© {new Date().getFullYear()} GoViet</p>
      </div>
    </footer>
  );
}
