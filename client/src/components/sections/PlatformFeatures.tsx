import styles from '../../styles/PlatformFeatures.module.css';

import search from '../../assets/img/like1.png';
import ticket from '../../assets/img/like2.png';
import guarantee from '../../assets/img/like3.png';
import support from '../../assets/img/like4.png';

type FeatureItem = { title: string; desc: string; icon?: string };
const features: FeatureItem[] = [
  { title: 'ĐÁP ỨNG MỌI NHU CẦU TÌM KIẾM', desc: 'Với hơn 5000+ tuyến đường và 1500+ nhà xe trên khắp cả nước', icon: search },
  { title: 'CAM KẾT GIỮ VÉ', desc: 'Vivutoday cam kết hoàn 150% nếu nhà xe không giữ vé', icon: ticket },
  { title: 'ĐẢM BẢO CÓ VÉ', desc: 'Hoàn ngay 150% nếu không có vé, mang đến hành trình trọn vẹn', icon: guarantee },
  { title: 'TỔNG ĐÀI HỖ TRỢ KHÁCH HÀNG 24/7', desc: 'Giải quyết kịp thời vấn đề của khách hàng một cách nhanh chóng', icon: support },
];

function PlatformFeatures() {
  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <div className={styles.sectionTitleWrap}>
          <span className={styles.sectionAccent}></span>
          <h3 className={styles.sectionTitle}>Nền Tảng Kết Nối Người Dùng Và Nhà xe</h3>
        </div>
      </div>

      <div className={styles.grid}>
        <div className={styles.col}>
          {features.slice(0, 2).map((f) => (
            <div key={f.title} className={styles.item}>
              {f.icon ? (
                <img className={styles.icon} src={f.icon} alt={f.title} />
              ) : (
                <div className={styles.iconPlaceholder}></div>
              )}
              <div className={styles.textWrap}>
                <div className={styles.itemTitle}>{f.title}</div>
                <div className={styles.itemDesc}>{f.desc}</div>
              </div>
            </div>
          ))}
        </div>
        <div className={styles.col}>
          {features.slice(2, 4).map((f) => (
            <div key={f.title} className={styles.item}>
              {f.icon ? (
                <img className={styles.icon} src={f.icon} alt={f.title} />
              ) : (
                <div className={styles.iconPlaceholder}></div>
              )}
              <div className={styles.textWrap}>
                <div className={styles.itemTitle}>{f.title}</div>
                <div className={styles.itemDesc}>{f.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default PlatformFeatures;
