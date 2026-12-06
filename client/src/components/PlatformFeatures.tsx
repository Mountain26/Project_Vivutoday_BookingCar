import styles from '../styles/PlatformFeatures.module.css';

import search from '../assets/img/like1.png';
import ticket from '../assets/img/like2.png';
import guarantee from '../assets/img/like3.png';
import support from '../assets/img/like4.png';

type FeatureItem = { title: string; desc: string; icon?: string };
const features: FeatureItem[] = [
  { title: 'Tìm chuyến theo lịch trình', desc: 'Lọc ngày đi, nhà xe và giá vé từ lịch chạy đang có trên hệ thống.', icon: search },
  { title: 'Giữ ghế có thời hạn', desc: 'Hệ thống kiểm tra ghế khi xác nhận giữ chỗ và hiển thị thời gian cần hoàn tất thanh toán.', icon: ticket },
  { title: 'Theo dõi trạng thái vé', desc: 'Tra cứu bằng mã vé và số điện thoại để kiểm tra xác nhận từ nhà xe.', icon: guarantee },
  { title: 'Gửi yêu cầu hỗ trợ', desc: 'Gửi thông tin cần hỗ trợ; liên hệ trực tiếp nhà xe khi cần xử lý sát giờ khởi hành.', icon: support },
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
