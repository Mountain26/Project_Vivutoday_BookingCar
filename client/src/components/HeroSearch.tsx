import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from '../styles/HeroSearch.module.css';
import HeroImage from '../assets/img/Image.png';

function HeroSearch() {
  const navigate = useNavigate();
  const [showDepart, setShowDepart] = useState(false);
  const [showDest, setShowDest] = useState(false);
  const [departures, setDepartures] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const base = import.meta.env.VITE_API_BASE || 'http://localhost:8080';

    const fetchJSON = async (url: string) => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        return await res.json();
      } catch (e) {
        console.warn('Fetch failed:', url, e);
        return null;
      }
    };

    (async () => {
      const loc = await fetchJSON(`${base}/locations`);

      const pullList = (raw: unknown) =>
        Array.isArray(raw)
          ? raw
              .filter((item): item is string => typeof item === 'string')
              .map((item) => item.trim())
              .filter(Boolean)
          : [];

      const sort = (list: string[]) => [...list].sort((a, b) => a.localeCompare(b, 'vi', { sensitivity: 'accent' }));

      setDepartures(sort(pullList(loc?.departures)));
      setDestinations(sort(pullList(loc?.destinations)));
    })();
  }, []);

  const [departValue, setDepartValue] = useState('');
  const [destValue, setDestValue] = useState('');

  const departFocus = () => setShowDepart(true);
  const departBlur = () => setShowDepart(false);
  const destFocus = () => setShowDest(true);
  const destBlur = () => setShowDest(false);

  const pickDepart = (val: string) => {
    setDepartValue(val);
    setShowDepart(false);
    setError(null);
  };
  const pickDest = (val: string) => {
    setDestValue(val);
    setShowDest(false);
    setError(null);
  };

  const handleSearch = () => {
    const dep = departValue.trim();
    const dest = destValue.trim();

    const validDep = dep.length > 0 && departures.includes(dep);
    const validDest = dest.length > 0 && destinations.includes(dest);

    if (!validDep || !validDest) {
      setError('Vui lòng chọn đúng điểm khởi hành và điểm đến.');
      return;
    }

    setError(null);
    navigate(`/ticket?from=${encodeURIComponent(dep)}&to=${encodeURIComponent(dest)}`);
  };

  return (
    <section className={styles.hero}>
      <div className={styles.overlay}>
        <div className={styles.bannerTop}>
          <img className={styles.bannerImage} src={HeroImage} alt="Hero banner" />
            {/* VI: Đặt hộp 4 ô nằm trong bannerTop để absolute theo chính ảnh */}
            <div className={styles.floatingBox}>
              <div className={styles.searchGrid}>
            <div className={styles.field} style={{ position: 'relative' }}>
              <div className={styles.fieldLabel}>Điểm khởi hành</div>
              <div className={styles.placeholderRow}>
                <input
                  className={styles.fieldInput}
                  placeholder="Chọn Điểm Khởi Hành"
                  onFocus={departFocus}
                  onBlur={departBlur}
                  value={departValue}
                  onChange={(e)=>setDepartValue(e.target.value)}
                />
              </div>
              {showDepart && (
                <div className={styles.dropdownPanel} onMouseDown={(e) => e.preventDefault()}>
                  <div className={styles.panelSectionHeading}>Tỉnh - Thành Phố</div>
                  <div className={styles.panelList}>
                    {departures.map((item) => (
                      <div key={item} className={styles.panelItem} onMouseDown={() => pickDepart(item)}>{item}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className={styles.field} style={{ position: 'relative' }}>
              <div className={styles.fieldLabel}>Điểm Đến</div>
              <div className={styles.placeholderRow}>
                <input
                  className={styles.fieldInput}
                  placeholder="Chọn Điểm Đến"
                  onFocus={destFocus}
                  onBlur={destBlur}
                  value={destValue}
                  onChange={(e)=>setDestValue(e.target.value)}
                />
              </div>
              {showDest && (
                <div className={styles.dropdownPanel} onMouseDown={(e) => e.preventDefault()}>
                  <div className={styles.panelSectionHeading}>Tỉnh - Thành Phố</div>
                  <div className={styles.panelList}>
                    {destinations.map((item) => (
                      <div key={item} className={styles.panelItem} onMouseDown={() => pickDest(item)}>{item}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className={styles.field}>
              <div className={styles.fieldLabel}>Ngày Khởi Hành</div>
              <div className={styles.placeholderRow}>
                <input className={styles.fieldInput} type="text" placeholder="Chọn Ngày Đi" onFocus={(e)=>{e.currentTarget.type='date'}} onBlur={(e)=>{ if(!e.currentTarget.value) e.currentTarget.type='text'}} />
              </div>
            </div>
            <button type="button" className={styles.searchButton} onClick={handleSearch}>
              <i className="fa-solid fa-magnifying-glass"></i>
              <span>TÌM CHUYẾN XE</span>

            </button>
            {error && (
              <p style={{ color: '#d32f2f', marginTop: '0.5rem' }}>{error}</p>
            )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSearch;
