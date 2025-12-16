import { useEffect, useState } from 'react';
import styles from '../../styles/HeroSearch.module.css';
import HeroImage from '../../assets/img/Image.png';

function HeroSearch() {
  const [showDepart, setShowDepart] = useState(false);
  const [showDest, setShowDest] = useState(false);
  const [departures, setDepartures] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<string[]>([]);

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
      const stations = await fetchJSON(`${base}/stations`);

      const departList: string[] = [];
      const destList: string[] = [];

      if (loc && Array.isArray(loc.departures)) departList.push(...loc.departures.filter((v: unknown): v is string => typeof v === 'string'));
      if (loc && Array.isArray(loc.destinations)) destList.push(...loc.destinations.filter((v: unknown): v is string => typeof v === 'string'));

      if (Array.isArray(stations)) {
        const names = stations
          .map((s: unknown) => {
            if (s && typeof s === 'object') {
              const obj = s as Record<string, unknown>;
              const candidate = obj.name ?? obj.title ?? obj.stationName;
              return typeof candidate === 'string' ? candidate : null;
            }
            return null;
          })
          .filter((v): v is string => typeof v === 'string');

        for (const n of names) {
          if (!departList.includes(n)) departList.push(n);
          if (!destList.includes(n)) destList.push(n);
        }
      }

      setDepartures(departList);
      setDestinations(destList);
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
  };
  const pickDest = (val: string) => {
    setDestValue(val);
    setShowDest(false);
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
            <button className={styles.searchButton}>
              <i className="fa-solid fa-magnifying-glass"></i>
              <span>TÌM CHUYẾN XE</span>

            </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSearch;
