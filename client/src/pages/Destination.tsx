import LoadingState from "../components/LoadingState";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { API_BASE_URL } from "../api/config";
import "../styles/Content.css";
const destinations: Record<
  string,
  { name: string; intro: string; note: string }
> = {
  "sai-gon": {
    name: "Sài Gòn",
    intro:
      "Một hành trình trong thành phố có thể bắt đầu bằng các khu phố trung tâm, quán cà phê và những món ăn quen thuộc. Hãy dành thời gian cho việc di chuyển giữa các điểm thay vì xếp lịch quá sát.",
    note: "Tên điểm đón có thể ghi TP. Hồ Chí Minh hoặc một bến xe cụ thể. Kiểm tra địa chỉ thực tế của chuyến xe để tránh đến nhầm bến.",
  },
  "vung-tau": {
    name: "Vũng Tàu",
    intro:
      "Một chuyến đi hướng biển phù hợp với lịch trình thư thả: dành thời gian dạo bộ, nghỉ ngơi và khám phá ẩm thực theo sở thích.",
    note: "Lưu ý thời gian từ điểm trả đến nơi lưu trú. Chuyến đi cuối tuần nên được lên kế hoạch cho cả chiều đi và chiều về.",
  },
  "da-lat": {
    name: "Đà Lạt",
    intro:
      "Đà Lạt gợi ý một hành trình chậm hơn với những buổi dạo phố, cà phê và các điểm tham quan bạn có thể lựa chọn theo thời gian lưu trú.",
    note: "Nếu đi chuyến đêm, kiểm tra giờ đến và giờ nhận phòng để chủ động nơi nghỉ. Chuẩn bị đồ dùng cá nhân trong hành lý xách tay.",
  },
  "quy-nhon": {
    name: "Quy Nhơn",
    intro:
      "Hành trình đến Quy Nhơn có thể dành cho những ngày nghỉ gần biển và khám phá món ăn địa phương. Chọn số điểm tham quan vừa đủ để có thời gian nghỉ ngơi.",
    note: "Đối chiếu vị trí điểm trả với nơi lưu trú. Với chuyến đường dài, ưu tiên loại ghế phù hợp và xác nhận quy định hành lý với nhà xe.",
  },
  "ha-noi": {
    name: "Hà Nội",
    intro:
      "Các khu phố, không gian văn hóa và những món ăn địa phương là những gợi ý để bạn tự sắp xếp hành trình ở Hà Nội theo sở thích.",
    note: "Hà Nội có nhiều điểm đón và bến xe. Tên thành phố trên bộ lọc chưa đủ để xác định điểm lên xe; hãy kiểm tra thông tin trên vé.",
  },
  "nha-trang": {
    name: "Nha Trang",
    intro:
      "Bạn có thể sắp xếp một kỳ nghỉ với thời gian bên biển, đi bộ và khám phá các món ăn địa phương, đồng thời để trống những khoảng nghỉ trong lịch trình.",
    note: "Kiểm tra ngày đến nếu chọn xe đêm và dự trù thời gian di chuyển từ điểm trả đến nơi lưu trú. Không suy ra giờ nhận phòng từ giờ xe đến.",
  },
  "da-nang": {
    name: "Đà Nẵng",
    intro:
      "Một hành trình ở Đà Nẵng có thể kết hợp đi dạo, nghỉ ngơi và khám phá ẩm thực. Hãy chọn các điểm gần nhau trong cùng một buổi để thuận tiện di chuyển.",
    note: "Xác nhận điểm đón và phương án di chuyển đến đó trước ngày đi. Kiểm tra cả chiều về nếu thời gian lưu trú của bạn đã cố định.",
  },
  "phan-thiet": {
    name: "Phan Thiết",
    intro:
      "Với một chuyến đi nghỉ ngơi, bạn có thể dành nhiều thời gian ở nơi lưu trú và chọn thêm những trải nghiệm phù hợp thay vì di chuyển liên tục.",
    note: "Một chuyến có thể trả ở trung tâm hoặc điểm khác theo nhà xe. Đọc đúng điểm trả trong bước đặt vé, đặc biệt khi nơi lưu trú nằm xa bến.",
  },
};
type Schedule = {
  id: string;
  date: string;
  departureTime: string;
  routeName: string;
  status?: string;
  standardPrice: number;
};
export default function Destination() {
  const { slug } = useParams();
  const destination = destinations[slug || ""];
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    axios
      .get(`${API_BASE_URL}/schedules`, { signal: controller.signal })
      .then(({ data }) => setSchedules(data))
      .catch(() => {
        if (!controller.signal.aborted)
          setError(
            "Chưa tải được lịch chạy. Vui lòng tìm lại trên trang đặt vé.",
          );
      }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  const trips = schedules.filter(
    (s) =>
      (!s.status || s.status === "active") &&
      Date.parse(`${s.date}T${s.departureTime}:00+07:00`) >
        new Date().getTime() &&
      (s.routeName?.includes(destination?.name || "") ||
        (slug === "sai-gon" && s.routeName?.includes("Hồ Chí Minh"))),
  );
  const pagination = usePagination(trips, 10, slug);
  return (
    <>
      <Header />
      <main className="content-page travel-detail">
        <nav>
          <Link to="/">Trang chủ</Link> / <Link to="/news">Cẩm nang</Link>
        </nav>
        {destination ? (
          <article>
            <h1>Lên kế hoạch chuyến đi {destination.name}</h1>
            <p className="content-intro">{destination.intro}</p>
            <section>
              <h2>Chọn chuyến và điểm đón phù hợp</h2>
              <p>{destination.note}</p>
            </section>
            <section>
              <h2>Chuyến xe đang có trên hệ thống</h2>
              {loading ? <LoadingState variant="rows" label="Đang tải chuyến xe…"/> : error ? (
                <p role="alert">{error}</p>
              ) : trips.length ? (
                <ul>
                  {pagination.items.map((s) => (
                    <li key={s.id}>
                      <Link
                        to="/seat-selection"
                        state={{ scheduleId: String(s.id) }}
                      >
                        {s.routeName} · {s.departureTime} ngày {s.date} · từ{" "}
                        {s.standardPrice.toLocaleString("vi-VN")} đ
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>
                  Chưa có chuyến sắp khởi hành được cập nhật cho điểm đến này.
                  Thử tìm tuyến hoặc ngày khác.
                </p>
              )}
              <Pagination {...pagination} label="chuyến xe" />
            </section>
            <section>
              <h2>Trước khi xác nhận vé</h2>
              <p>
                Kiểm tra thông tin hành khách, số ghế, tổng tiền và lịch trình.
                Ghế được giữ trong thời hạn hiển thị sau khi hệ thống xác nhận
                thành công. Lưu mã vé và sử dụng trang kiểm tra vé để theo dõi
                xác nhận của nhà xe.
              </p>
            </section>
            <div className="content-actions">
              <Link to="/ticket">Tìm chuyến xe</Link>
              <Link to="/news/huong-dan-dat-ve">Hướng dẫn đặt vé</Link>
            </div>
          </article>
        ) : (
          <>
            <h1>Không tìm thấy điểm đến</h1>
            <Link to="/news">Xem cẩm nang chuyến đi</Link>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
