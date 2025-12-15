import { useMemo } from 'react';
import styles from '../../styles/TopReviews.module.css';
import SG from '../../assets/img/Sai-gon.jpg';
import VT from '../../assets/img/Vung-tau.png';
import DL from '../../assets/img/Da-lat.png';
import QN from '../../assets/img/Quy-nhon.png';
import HN from '../../assets/img/Ha-noi.png';
import NT from '../../assets/img/Nha-trang.png';
import DN from '../../assets/img/Da-nang.png';
import PT from '../../assets/img/Phan-thiet.png';

type ReviewItem = { title: string; posts: number; image?: string; href?: string };

// VI: Dữ liệu Top Reviews (ảnh sẽ up sau).
// Khi có ảnh, gán đường dẫn vào field image (ví dụ '../../assets/img/reviews/saigon.jpg').
const items: ReviewItem[] = [
  { title: 'Sài Gòn', posts: 287, image: SG, href: '/reviews/sai-gon' },
  { title: 'Vũng Tàu', posts: 98, image: VT, href: '/reviews/vung-tau' },
  { title: 'Đà Lạt', posts: 87, image: DL, href: '/reviews/da-lat' },
  { title: 'Quy Nhơn', posts: 81, image: QN, href: '/reviews/quy-nhon' },
  { title: 'Hà Nội', posts: 612, image: HN, href: '/reviews/ha-noi' },
  { title: 'Nha Trang', posts: 557, image: NT, href: '/reviews/nha-trang' },
  { title: 'Đà Nẵng', posts: 570, image: DN, href: '/reviews/da-nang' },
  { title: 'Phan Thiết', posts: 276, image: PT, href: '/reviews/phan-thiet' },
];

function TopReviews() {
  const data = useMemo(() => items, []);

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitleWrap}>
          <span className={styles.sectionAccent}></span>
          <h3 className={styles.sectionTitle}>Top Reviews</h3>
        </div>
      </div>

      <div className={styles.mosaic}>
        {/* Hàng 1: (Sài Gòn 70%) (Vũng Tàu 30%) */}
        <div className={styles.row}>
          <a className={`${styles.cell} ${styles.w70} ${styles.rowFill}`} href={data[0].href}>
            {data[0].image ? <img src={data[0].image} alt={data[0].title} /> : <div className={styles.placeholder}></div>}
            <div className={styles.overlayText}>
              <div className={styles.city}>{data[0].title}</div>
              <div className={styles.posts}>{data[0].posts} bài viết</div>
            </div>
          </a>
          <a className={`${styles.cell} ${styles.w30} ${styles.rowFill}`} href={data[1].href}>
            {data[1].image ? <img src={data[1].image} alt={data[1].title} /> : <div className={styles.placeholder}></div>}
            <div className={styles.overlayText}>
              <div className={styles.city}>{data[1].title}</div>
              <div className={styles.posts}>{data[1].posts} bài viết</div>
            </div>
          </a>
        </div>

        {/* Hàng 2: (2 hàng Đà Lạt, Quy Nhơn 30%) (Hà Nội 70%) */}
        <div className={styles.row}>
          <div className={`${styles.column} ${styles.w30}`}>
            <a className={`${styles.cell} ${styles.half}`} href={data[2].href}>
              {data[2].image ? <img src={data[2].image} alt={data[2].title} /> : <div className={styles.placeholder}></div>}
              <div className={styles.overlayText}>
                <div className={styles.city}>{data[2].title}</div>
                <div className={styles.posts}>{data[2].posts} bài viết</div>
              </div>
            </a>
            <a className={`${styles.cell} ${styles.half}`} href={data[3].href}>
              {data[3].image ? <img src={data[3].image} alt={data[3].title} /> : <div className={styles.placeholder}></div>}
              <div className={styles.overlayText}>
                <div className={styles.city}>{data[3].title}</div>
                <div className={styles.posts}>{data[3].posts} bài viết</div>
              </div>
            </a>
          </div>
          <a className={`${styles.cell} ${styles.w70} ${styles.rowFill}`} href={data[4].href}>
            {data[4].image ? <img src={data[4].image} alt={data[4].title} /> : <div className={styles.placeholder}></div>}
            <div className={styles.overlayText}>
              <div className={styles.city}>{data[4].title}</div>
              <div className={styles.posts}>{data[4].posts} bài viết</div>
            </div>
          </a>
        </div>

        {/* Hàng 3: (Nha Trang 70%) (2 hàng Đà Nẵng, Phan Thiết 30%) */}
        <div className={styles.row}>
          <a className={`${styles.cell} ${styles.w70} ${styles.rowFill}`} href={data[5].href}>
            {data[5].image ? <img src={data[5].image} alt={data[5].title} /> : <div className={styles.placeholder}></div>}
            <div className={styles.overlayText}>
              <div className={styles.city}>{data[5].title}</div>
              <div className={styles.posts}>{data[5].posts} bài viết</div>
            </div>
          </a>
          <div className={`${styles.column} ${styles.w30}`}>
            <a className={`${styles.cell} ${styles.half}`} href={data[6].href}>
              {data[6].image ? <img src={data[6].image} alt={data[6].title} /> : <div className={styles.placeholder}></div>}
              <div className={styles.overlayText}>
                <div className={styles.city}>{data[6].title}</div>
                <div className={styles.posts}>{data[6].posts} bài viết</div>
              </div>
            </a>
            <a className={`${styles.cell} ${styles.half}`} href={data[7].href}>
              {data[7].image ? <img src={data[7].image} alt={data[7].title} /> : <div className={styles.placeholder}></div>}
              <div className={styles.overlayText}>
                <div className={styles.city}>{data[7].title}</div>
                <div className={styles.posts}>{data[7].posts} bài viết</div>
              </div>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TopReviews;

/* dọn trùng component TopReviews cũ */
