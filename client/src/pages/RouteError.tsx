import { Link } from "react-router-dom";
import "../styles/Content.css";
export default function RouteError() {
  return (
    <main className="content-page">
      <h1>Chưa thể mở trang</h1>
      <p>
        Trang gặp lỗi hoặc kết nối bị gián đoạn. Thử tải lại trang; thông tin
        đặt vé đã được lưu trên hệ thống vẫn có thể tra cứu bằng mã vé và số
        điện thoại.
      </p>
      <button onClick={() => window.location.reload()}>Tải lại trang</button>
      <div className="content-actions">
        <Link to="/">Về trang chủ</Link>
        <Link to="/check-ticket">Kiểm tra vé</Link>
      </div>
    </main>
  );
}
