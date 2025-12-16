import { useEffect, useState } from 'react';
import styles from '../../styles/HeroSearch.module.css';
import HeroImage from '../../assets/img/Image.png';

function HeroSearch() {
  const [showDepart, setShowDepart] = useState(false);
  const [showDest, setShowDest] = useState(false);
  const [departures, setDepartures] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<string[]>([]);

  useEffect(() => {
    // VI: Gọi trực tiếp server ở cổng 3001
    fetch('http://localhost:3001/locations')
      .then((r) => r.json())
      .then((data) => {
        // json-server với db.json { "locations": { ... } }
        // Gọi /locations sẽ trả về đối tượng bên trong, KHÔNG có cấp "locations"
        if (data?.departures) setDepartures(data.departures);
        if (data?.destinations) setDestinations(data.destinations);
      })
      .catch((err) => {
        console.warn('Fetch locations failed:', err);
      });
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
