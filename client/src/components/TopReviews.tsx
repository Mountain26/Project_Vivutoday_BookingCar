import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import { Link } from "react-router-dom";
import styles from '../styles/TopReviews.module.css';
import SG from '../assets/img/Sai-gon.jpg';
import VT from '../assets/img/Vung-tau.png';
import DL from '../assets/img/Da-lat.png';
import QN from '../assets/img/Quy-nhon.png';
import HN from '../assets/img/Ha-noi.png';
import NT from '../assets/img/Nha-trang.png';
import DN from '../assets/img/Da-nang.png';
import PT from '../assets/img/Phan-thiet.png';

type ReviewItem = { title: string; image?: string; href?: string };

// VI: Dữ liệu Top Reviews (ảnh sẽ up sau).
// Khi có ảnh, gán đường dẫn vào field image (ví dụ '../../assets/img/reviews/saigon.jpg').
const items: ReviewItem[] = [
  { title: 'Sài Gòn', image: SG, href: '/reviews/sai-gon' },
  { title: 'Vũng Tàu', image: VT, href: '/reviews/vung-tau' },
  { title: 'Đà Lạt', image: DL, href: '/reviews/da-lat' },
  { title: 'Quy Nhơn', image: QN, href: '/reviews/quy-nhon' },
  { title: 'Hà Nội', image: HN, href: '/reviews/ha-noi' },
  { title: 'Nha Trang', image: NT, href: '/reviews/nha-trang' },
  { title: 'Đà Nẵng', image: DN, href: '/reviews/da-nang' },
  { title: 'Phan Thiết', image: PT, href: '/reviews/phan-thiet' },
];

function TopReviews() {
  const pagination = usePagination(items, 6);

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitleWrap}>
          <span className={styles.sectionAccent}></span>
          <h3 className={styles.sectionTitle}>Khám phá điểm đến</h3>
        </div>
      </div>

      <div className={styles.catalog}>
        <div className="paginated-card-grid">
          {pagination.items.map(item => <Link key={item.href} className={`${styles.cell} ${styles.destinationCard}`} to={item.href || '/news'}>
            <img src={item.image} alt={item.title} loading="lazy" />
            <div className={styles.overlayText}><div className={styles.city}>{item.title}</div><div className={styles.posts}>Xem cẩm nang hành trình</div></div>
          </Link>)}
        </div>
        <Pagination {...pagination} label="điểm đến" />
      </div>
    </section>
  );
}

export default TopReviews;

/* dọn trùng component TopReviews cũ */
