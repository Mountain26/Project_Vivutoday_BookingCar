import { useEffect, useMemo, useRef, useState } from 'react';
import styles from '../../styles/PromotionsBanner.module.css';
import UD1 from '../.././assets/img/./banner-2.png';
import UD2 from '../.././assets/img/./banner-1.png';
// VI: Tạm để khung hiển thị, ảnh sẽ upload sau
// Khi có ảnh, chỉ cần gán đường dẫn vào field image bên dưới
const promos = [
  { title: 'Ưu đãi 1', image: UD1 },
  { title: 'Ưu đãi 2', image: UD2 },
];

function PromotionsBanner() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');

  const current = useMemo(() => promos[index], [index]);

  const next = () => { setDirection('next'); setIndex((i) => (i + 1) % promos.length); };
  const prev = () => { setDirection('prev'); setIndex((i) => (i - 1 + promos.length) % promos.length); };

  // Auto-advance every 5s; pause on hover; keep clickable
  const timerRef = useRef<number | null>(null);
  const stopAuto = () => { if (timerRef.current != null) { clearInterval(timerRef.current); timerRef.current = null; } };
  const startAuto = () => {
    stopAuto();
    timerRef.current = window.setInterval(() => {
      setDirection('next');
      setIndex((i) => (i + 1) % promos.length);
    }, 5000);
  };
  useEffect(() => { startAuto(); return () => stopAuto(); }, []);

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitleWrap}>
          <span className={styles.sectionAccent}></span>
          <h3 className={styles.sectionTitle}>Ưu Đãi Nổi Bật</h3>
        </div>
      </div>

      <div className={styles.carouselWrap} onMouseEnter={stopAuto} onMouseLeave={startAuto}>
        <button className={`${styles.navBtn} ${styles.left}`} onClick={() => { stopAuto(); prev(); startAuto(); }} aria-label="Prev">
          <i className="fa-solid fa-chevron-left"></i>
        </button>

        <div key={index} className={`${styles.imageBox} ${direction === 'next' ? styles.slideLeft : styles.slideRight}`}>
          {current.image ? (
            <img src={current.image} alt={current.title} className={styles.promoImage} />
          ) : (
            <div className={styles.placeholderBox} aria-label={current.title}></div>
          )}
        </div>

        <button className={`${styles.navBtn} ${styles.right}`} onClick={() => { stopAuto(); next(); startAuto(); }} aria-label="Next">
          <i className="fa-solid fa-chevron-right"></i>
        </button>
      </div>
    </section>
  );
}

export default PromotionsBanner;
