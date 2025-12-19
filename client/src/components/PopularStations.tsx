import styles from '../styles/PopularStations.module.css';
import { Link } from 'react-router-dom';

import MDM from '../assets/img/Mien-dong-moi.png';
import MT from '../assets/img/Mien-tay.png';
import GB from '../assets/img/Giap-bat.png';
import MD from '../assets/img/My-dinh.png';

// VI: Danh sách 4 bến xe phổ biến (ảnh sẽ up sau)
// Khi có ảnh, đặt tên file vào trường image (ví dụ 'ben-xe-mien-dong-moi.jpg')
type StationItem = { title: string; image?: string };

const stations: StationItem[] = [
  { title: 'Bến xe Miền Đông Mới', image: MDM },
  { title: 'Bến xe Miền Tây', image: MT },
  { title: 'Bến xe Giáp Bát', image: GB },
  { title: 'Bến xe Mỹ Đình', image: MD },
];

// VI: Nạp toàn bộ ảnh trong thư mục stations nếu có
const stationImages = import.meta.glob('/src/assets/img/stations/*', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

const resolveImage = (name?: string): string | undefined => {
  if (!name) return undefined;
  const key = `/src/assets/img/stations/${name}`;
  return stationImages[key];
};

function PopularStations() {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitleWrap}>
          <span className={styles.sectionAccent}></span>
          <h3 className={styles.sectionTitle}>Bến Xe Phổ Biến</h3>
        </div>
      </div>

      <div className={styles.grid4}>
        {/* DEBUG: Nếu bạn thấy dòng này, section đã render */}
        {/* Xem thử có 4 thẻ bên dưới */}
        {stations.map((s) => (
          <Link
            key={s.title}
            to={{ pathname: '/station', search: `?focus=${encodeURIComponent(s.title)}` }}
            style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
            className={styles.card}
          >
            <div className={styles.cardImage}>
              {(() => {
                const src = resolveImage(s.image) ?? s.image ?? undefined;
                return src ? (
                  <img src={src} alt={s.title} />
                ) : (
                  <div className={styles.imageStub}></div>
                );
              })()}
            </div>
            <div className={styles.cardBody}>
              <div className={styles.route}>{`${s.title}`}</div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default PopularStations;
