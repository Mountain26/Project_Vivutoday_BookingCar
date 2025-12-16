import { useState, useMemo, useRef, useEffect } from 'react';
import styles from '../../styles/MediaMentions.module.css';

// VI: Danh sách logo với link ảnh trực tiếp (https) hoặc ảnh trong public (/img/..)
// Thay các URL dưới đây bằng link/logo thật của bạn
type MediaItem = { label: string; src: string; href?: string };
// Với ảnh nằm trong src/assets, cần import để Vite xử lý đúng đường dẫn
import logo24h from '../../assets/img/24h-logo.png';
import logoVtcnews from '../../assets/img/vtc-news.png';
import logoeva from '../../assets/img/Eva-Logo.png';
import logafamily from '../../assets/img/Afamily.png';
import logBRVT from '../../assets/img/logo-bao-ba-ria-vung-tau.png';
import logoDNang from '../../assets/img/logo-bao-da-nang-online.png';
import logoQNgai from '../../assets/img/bao-quang-ngai.jpg';
import logoQNam from '../../assets/img/bao-quang-nam-online.png';
import logoDKhoi from '../../assets/img/bao-dong-khoi.png';

const ALL_ITEMS: MediaItem[] = [
  { label: '24h', src: logo24h, href: 'https://www.24h.com.vn/' },
  { label: 'VTCNEWS', src: logoVtcnews, href: 'https://vtcnews.vn/' },
  { label: 'eva.vn', src: logoeva, href: 'https://eva.vn/' },
  { label: 'afamily', src: logafamily, href: 'https://afamily.vn/' },
  { label: 'Bà Rịa - Vũng Tàu', src: logBRVT, href: 'https://www.baria-vungtau.gov.vn/' },
  { label: 'Đà Nẵng Online', src: logoDNang, href: 'https://danang.gov.vn/' },
  { label: 'Quảng Ngãi', src: logoQNgai, href: 'https://quangngai.gov.vn/' },
  { label: 'Quảng Nam', src: logoQNam, href: 'https://quangnam.gov.vn/' },
  { label: 'Đồng Khởi', src: logoDKhoi, href: 'https://baodongkhoi.vn/' },
];

const VISIBLE_COUNT_DESKTOP = 6;

export default function MediaMentions() {
  const [start, setStart] = useState(0);
  const [fading, setFading] = useState(false);

  const visibleItems = useMemo(() => {
    const end = start + VISIBLE_COUNT_DESKTOP;
    const first = ALL_ITEMS.slice(start, Math.min(end, ALL_ITEMS.length));
    const restCount = end - ALL_ITEMS.length;
    if (restCount > 0) {
      return [...first, ...ALL_ITEMS.slice(0, restCount)];
    }
    return first;
  }, [start]);

  // Swipe: left/right to navigate, click opens link
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const SWIPE_THRESHOLD = 40;
  const isSwiping = useRef(false);

  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchEndX.current = null;
    touchStartX.current = e.changedTouches[0].clientX;
    isSwiping.current = false;
  };
  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    touchEndX.current = e.changedTouches[0].clientX;
    if (touchStartX.current != null && touchEndX.current != null) {
      const delta = Math.abs(touchEndX.current - touchStartX.current);
      if (delta > SWIPE_THRESHOLD) isSwiping.current = true;
    }
  };
  const onTouchEnd = () => {
    if (touchStartX.current == null || touchEndX.current == null) return;
    const delta = touchEndX.current - touchStartX.current;
    if (delta > SWIPE_THRESHOLD) {
      goPrev();
    } else if (delta < -SWIPE_THRESHOLD) {
      goNext();
    }
    // reset swipe state
    isSwiping.current = false;
  };

  // Mouse drag for desktop
  const mouseStartX = useRef<number | null>(null);
  const mouseEndX = useRef<number | null>(null);
  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    mouseStartX.current = e.clientX;
    mouseEndX.current = null;
    isSwiping.current = false;
  };
  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mouseStartX.current != null) {
      mouseEndX.current = e.clientX;
      const delta = Math.abs((mouseEndX.current ?? 0) - (mouseStartX.current ?? 0));
      if (delta > SWIPE_THRESHOLD) isSwiping.current = true;
    }
  };
  const onMouseUp = () => {
    if (mouseStartX.current == null || mouseEndX.current == null) return;
    const delta = mouseEndX.current - mouseStartX.current;
    if (delta > SWIPE_THRESHOLD) {
      goPrev();
    } else if (delta < -SWIPE_THRESHOLD) {
      goNext();
    }
    mouseStartX.current = null;
    mouseEndX.current = null;
    isSwiping.current = false;
  };

  // Smooth fade transition helper
  const fadeTimerRef = useRef<number | null>(null);
  const animateChange = (changeFn: () => void) => {
    if (fadeTimerRef.current) {
      clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    setFading(true);
    fadeTimerRef.current = window.setTimeout(() => {
      changeFn();
      setFading(false);
    }, 180);
  };

  const goNext = () => animateChange(() => setStart((prev) => (prev + 1) % ALL_ITEMS.length));
  const goPrev = () => animateChange(() => setStart((prev) => (prev - 1 + ALL_ITEMS.length) % ALL_ITEMS.length));

  // Auto-advance every 5s; pause on hover and during interactions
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
      goNext();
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
          <div className={styles.sectionAccent}></div>
          <div className={styles.sectionTitle}>Vivutoday Được Nhắc Tên Trên</div>
        </div>
      </div>

      {/* Hiển thị 6 logo, vuốt trái/phải để di chuyển; click mở link */}
      <div
        className={`${styles.grid} ${fading ? styles.fade : ''}`}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseEnter={stopAuto}
        onMouseLeave={startAuto}
      >
        {visibleItems.map((item, idx) => (
          <img
            key={`${item.label}-${idx}`}
            className={styles.logoImg}
            src={item.src}
            alt={item.label}
            draggable={false}
            onClick={() => {
              if (!isSwiping.current && item.href) window.open(item.href, '_blank');
            }}
            onTouchStart={(e) => { stopAuto(); onTouchStart(e as unknown as React.TouchEvent<HTMLDivElement>); }}
            onTouchMove={(e) => onTouchMove(e as unknown as React.TouchEvent<HTMLDivElement>)}
            onTouchEnd={() => { onTouchEnd(); startAuto(); }}
            onMouseDown={(e) => { stopAuto(); onMouseDown(e as unknown as React.MouseEvent<HTMLDivElement>); }}
            onMouseMove={(e) => onMouseMove(e as unknown as React.MouseEvent<HTMLDivElement>)}
            onMouseUp={() => { onMouseUp(); startAuto(); }}
          />
        ))}
      </div>
    </section>
  );
}
