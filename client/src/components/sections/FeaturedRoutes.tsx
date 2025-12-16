import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from '../../styles/FeaturedRoutes.module.css';
import SGVT from '../.././assets/img/tuyen-sai-gon-vung-tau1.jpg';
import SGMN from '../.././assets/img/tuyen-sai-gon-mui-ne1.jpg';
import SGNT from '../.././assets/img/tuyen-sai-gon-nha-trang1.png';
import NTDL from '../.././assets/img/tuyen-nha-trang-da-lat1.png';
import BDCT from '../.././assets/img/tuyen-binh-duong-can-tho.jpg';
import SGBT from '../.././assets/img/tuyen-sai-gon-binh-thuan.jpg';
import SGBD from '../.././assets/img/tuyen-sai-gon-binh-dinh.jpg';
import DNQN from '../.././assets/img/tuyen-da-nang-quy-nhon.jpg';

type RouteItem = { title: string; price: string; image?: string };

// VI: Nạp toàn bộ ảnh trong thư mục routes để map theo tên file
// Cách này tránh lỗi đường dẫn và đuôi file, chỉ cần tên khớp
const routeImages = import.meta.glob('/src/assets/img/routes/*', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const resolveImage = (name?: string): string | undefined => {
  if (!name) return undefined;
  const key = `/src/assets/img/routes/${name}`;
  return routeImages[key];
};

// VI: Để gán ảnh cho từng tuyến, đặt file ảnh vào
// `client/src/assets/img/routes/` rồi điền tên file vào field image bên dưới.
// Ví dụ: image: 'saigon-vungtau.jpg'
const routes: RouteItem[] = [
  { title: 'Sài Gòn - Vũng Tàu', price: '150.000đ', image: SGVT},
  { title: 'Sài Gòn - Mũi Né', price: '180.000đ', image: SGMN },
  { title: 'Sài Gòn - Nha Trang', price: '240.000đ', image: SGNT },
  { title: 'Nha Trang - Đà Lạt', price: '200.000đ', image: NTDL },
  { title: 'Bình Dương - Cần Thơ', price: '150.000đ', image: BDCT },
  { title: 'Sài Gòn - Bình Thuận', price: '180.000đ', image: SGBT },
  { title: 'Sài Gòn - Bình Định', price: '240.000đ', image: SGBD },
  { title: 'Đà Nẵng - Quy Nhơn', price: '200.000đ', image: DNQN },
];

function FeaturedRoutes() {
  const [start, setStart] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const visible = 4;

  const visibleRoutes = useMemo<RouteItem[]>(() => {
    const arr: RouteItem[] = [];
    for (let i = 0; i < visible; i++) {
      arr.push(routes[(start + i) % routes.length]);
    }
    return arr;
  }, [start, visible]);

  const next = () => {
    setDirection('next');
    setStart((s) => (s + 1) % routes.length);
  };
  const prev = () => {
    setDirection('prev');
    setStart((s) => (s - 1 + routes.length) % routes.length);
  };

  // Auto-advance every 5s, but keep interactions clickable
  const timerRef = useRef<number | null>(null);
  const stopAuto = () => {
    if (timerRef.current != null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };
  const startAuto = () => {
    stopAuto();
    timerRef.current = window.setInterval(() => {
      setDirection('next');
      setStart((s) => (s + 1) % routes.length);
    }, 5000);
  };
  useEffect(() => {
    startAuto();
    return () => stopAuto();
  }, []);

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitleWrap}>
          <span className={styles.sectionAccent}></span>
          <h3 className={styles.sectionTitle}>Tuyến Đường Phổ Biến</h3>
        </div>
      </div>

      <div className={styles.carouselWrap} onMouseEnter={stopAuto} onMouseLeave={startAuto}>
        <button className={`${styles.navBtn} ${styles.left}`} onClick={() => { stopAuto(); prev(); startAuto(); }} aria-label="Prev">
          <i className="fa-solid fa-chevron-left"></i>
        </button>

        <div
          key={start}
          className={`${styles.cards} ${direction === 'next' ? styles.slideLeft : styles.slideRight}`}
        >
          {visibleRoutes.map((r) => (
            <Link
              key={`${r.title}-${r.price}`}
              to={`/ticket?route=${encodeURIComponent(r.title)}`}
              style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
              className={`${styles.card} card-item`}
            >
              <div className={styles.cardImage}>
                {/* VI: Nếu có ảnh, hiển thị ảnh; nếu chưa có, hiển thị placeholder */}
                {(() => {
                  // VI: Ưu tiên ảnh import trực tiếp; nếu không, thử resolve theo thư mục routes; nếu đều không có, hiển thị placeholder
                  const src = (r.image && resolveImage(r.image)) ?? r.image ?? undefined;
                  return src ? (
                    <img
                      src={src}
                      alt={r.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div className={`${styles.imageStub} `}></div>
                  );
                })()}
              </div>
              <div className={styles.cardBody}>
                <div className={`${styles.route} card-subscription`}>{r.title}</div>
                <div className={styles.price}>{r.price}</div>
              </div>
            </Link>
          ))}
        </div>

        <button className={`${styles.navBtn} ${styles.right}`} onClick={() => { stopAuto(); next(); startAuto(); }} aria-label="Next">
          <i className="fa-solid fa-chevron-right"></i>
        </button>
      </div>
    </section>
  );
}

export default FeaturedRoutes;
