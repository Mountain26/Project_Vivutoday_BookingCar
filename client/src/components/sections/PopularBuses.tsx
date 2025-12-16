import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import styles from '../../styles/PopularBuses.module.css';
import bus1 from '../.././assets/img/./nha-xe-an-hoa-hiep.jpg';
import bus2 from '../.././assets/img/./nha-xe-futa-ha-son.jpg';
import bus3 from '../.././assets/img/./vulinh.png';
import bus4 from '../.././assets/img/./nha-xe-toan-thang.jpg';
import bus5 from '../.././assets/img/./NX-HOANG-LONG.jpg';
import bus6 from '../.././assets/img/./NX-HUNG-CUONG.jpg';
import bus7 from '../.././assets/img/./NX-THANH-BUOI-1.jpg';
import bus8 from '../.././assets/img/./NHA-XE-NGUYEN-KIM.jpg';

// VI: Kiểu dữ liệu nhà xe
type BusItem = { title: string; image?: string };

// VI: Dữ liệu 8 nhà xe phổ biến
// VI: Nếu chưa có ảnh, để trống image; khi có, chỉ cần đặt tên file trong thư mục buses
const buses: BusItem[] = [
  { title: 'Nhà xe An Hòa Hiệp', image: bus1 },
  { title: 'Nhà xe Futa Hà Sơn', image: bus2 },
  { title: 'Nhà xe Vũ Linh', image: bus3 },
  { title: 'Nhà xe Toàn Thắng', image: bus4 },
  { title: 'Nhà xe Hoàng Long', image: bus5 },
  { title: 'Nhà xe Hùng Cường', image: bus6 },
  { title: 'Nhà xe Thành Bưởi', image: bus7 },
  { title: 'Nhà xe Nguyễn Kim Limousine', image: bus8 },
];

// VI: Map toàn bộ ảnh trong thư mục buses để tránh lỗi đường dẫn
const busImages = import.meta.glob('/src/assets/img/buses/*', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const resolveBusImage = (name?: string): string | undefined => {
  if (!name) return undefined;
  const key = `/src/assets/img/buses/${name}`;
  return busImages[key];
};

function PopularBuses() {
  const [start, setStart] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const visible = 4;

  const visibleItems = useMemo<BusItem[]>(() => {
    const arr: BusItem[] = [];
    for (let i = 0; i < visible; i++) arr.push(buses[(start + i) % buses.length]);
    return arr;
  }, [start, visible]);

  const next = () => { setDirection('next'); setStart((s) => (s + 1) % buses.length); };
  const prev = () => { setDirection('prev'); setStart((s) => (s - 1 + buses.length) % buses.length); };

  // Auto-advance every 5s; pause on hover; still clickable
  const timerRef = useRef<number | null>(null);
  const stopAuto = () => { if (timerRef.current != null) { clearInterval(timerRef.current); timerRef.current = null; } };
  const startAuto = () => {
    stopAuto();
    timerRef.current = window.setInterval(() => {
      setDirection('next');
      setStart((s) => (s + 1) % buses.length);
    }, 5000);
  };
  useEffect(() => { startAuto(); return () => stopAuto(); }, []);

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitleWrap}>
          <span className={styles.sectionAccent}></span>
          <h3 className={styles.sectionTitle}>Nhà Xe Phổ Biến</h3>
        </div>
      </div>

      <div className={styles.carouselWrap} onMouseEnter={stopAuto} onMouseLeave={startAuto}>
        <button className={`${styles.navBtn} ${styles.left}`} onClick={() => { stopAuto(); prev(); startAuto(); }} aria-label="Prev">
          <i className="fa-solid fa-chevron-left"></i>
        </button>

        <div key={start} className={`${styles.cards} ${direction === 'next' ? styles.slideLeft : styles.slideRight}`}>
          {visibleItems.map((b) => (
            <Link
              key={b.title}
              to={`/ticket?bus=${encodeURIComponent(b.title)}`}
              style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
              className={styles.card}
            >
              <div className={styles.cardImage}>
                {(() => {
                  const src = resolveBusImage(b.image) ?? b.image ?? undefined;
                  return src ? (
                    <img src={src} alt={b.title} />
                  ) : (
                    <div className={styles.imageStub}></div>
                  );
                })()}
              </div>
              <div className={styles.cardBody}>
                <div className={styles.route}>{b.title}</div>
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

export default PopularBuses;