import LoadingState from "./LoadingState";
import { apiFetch } from "../api/http";
import { API_BASE_URL } from "../api/config";
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import styles from '../styles/PromotionsBanner.module.css';

function resolveApiBase() {
  const env = (import.meta as unknown as { env?: Record<string, string> }).env ?? {};
  return (
    env.VITE_API_URL ||
    env.VITE_API_BASE ||
    env.VITE_API_BASE_URL ||
    API_BASE_URL
  );
}

type BannerItem = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  link: string;
};

function PromotionsBanner() {
  const apiUrl = resolveApiBase();

  const [promos, setPromos] = useState<BannerItem[]>([]);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  const stopAuto = useCallback(() => {
    if (timerRef.current != null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startAuto = useCallback(() => {
    stopAuto();
    if (promos.length <= 1) return;
    timerRef.current = window.setInterval(() => {
      setDirection('next');
      setIndex((i) => (i + 1) % promos.length);
    }, 4000);
  }, [promos.length, stopAuto]);

  const loadPromos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch(
        `${apiUrl}/banners?isActive=true&_sort=position&_order=asc`
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as BannerItem[];
      const normalized = data.map((item) => ({
        ...item,
        id: String(item.id),
      }));
      setPromos(normalized);
      setError(null);
    } catch (err) {
      console.error('Failed to load promotions', err);
      setPromos([]);
      setError('Không tải được ưu đãi. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    loadPromos();
  }, [loadPromos]);

  useEffect(() => {
    if (promos.length === 0) {
      setIndex(0);
      stopAuto();
      return;
    }
    if (index >= promos.length) {
      setIndex(0);
    }
    startAuto();
    return () => stopAuto();
  }, [promos.length, index, startAuto, stopAuto]);

  const next = () => {
    if (promos.length === 0) return;
    setDirection('next');
    setIndex((i) => (i + 1) % promos.length);
  };
  const prev = () => {
    if (promos.length === 0) return;
    setDirection('prev');
    setIndex((i) => (i - 1 + promos.length) % promos.length);
  };

  const current = useMemo(() => promos[index], [index, promos]);

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitleWrap}>
          <span className={styles.sectionAccent}></span>
          <h3 className={styles.sectionTitle}>Ưu Đãi Nổi Bật</h3>
        </div>
      </div>

      {error && (
        <p className={styles.errorText}>{error}</p>
      )}

      {loading ? (
        <div className="catalog-status"><LoadingState variant="rows" label="Đang tải ưu đãi..." count={2}/></div>
      ) : promos.length === 0 ? (
        <div className={styles.placeholderBox} aria-live="polite">
          Chưa có ưu đãi nào.
        </div>
      ) : (
        <div
          className={styles.carouselWrap}
          onMouseEnter={stopAuto}
          onMouseLeave={startAuto}
        >
          <button
            className={`${styles.navBtn} ${styles.left}`}
            onClick={() => {
              stopAuto();
              prev();
              startAuto();
            }}
            aria-label="Prev"
          >
            <i className="fa-solid fa-chevron-left"></i>
          </button>

          <div
            key={current?.id ?? index}
            className={`${styles.imageBox} ${
              direction === 'next' ? styles.slideLeft : styles.slideRight
            }`}
          >
            {current?.imageUrl ? (
              <a
                href={`/promotions/${current.id}`}
                style={{ display: 'block' }}
              >
                <img
                  src={current.imageUrl}
                  alt={current.title}
                  className={styles.promoImage}
                />
              </a>
            ) : (
              <div className={styles.placeholderBox} aria-label={current?.title}></div>
            )}
          </div>

          <button
            className={`${styles.navBtn} ${styles.right}`}
            onClick={() => {
              stopAuto();
              next();
              startAuto();
            }}
            aria-label="Next"
          >
            <i className="fa-solid fa-chevron-right"></i>
          </button>
        </div>
      )}
    </section>
  );
}

export default PromotionsBanner;
