import LoadingState from "../components/LoadingState";
import Pagination from "../components/Pagination";
import { usePagination } from "../hooks/usePagination";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from "../api/config";
import Header from "../components/Header";
import Footer from "../components/Footer";
import logo from "../assets/img/goviet-logo.webp";
import "../styles/Content.css";

type RecordData = {
  id: string | number;
  name?: string;
  stations_name?: string;
  location?: string;
  address?: string;
  descriptions?: string;
  description?: string;
  image?: string;
  fromStationId?: string | number;
  toStationId?: string | number;
  distance?: number;
  estimatedTime?: string;
  phone?: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  startDate?: string;
  endDate?: string;
};
type Schedule = {
  id: string;
  routeId: string;
  date: string;
  departureTime: string;
  companyName?: string;
  companyId?: string;
  standardPrice: number;
  status?: string;
};
const images = import.meta.glob("../assets/img/Station/*", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
export default function TravelDetail({
  kind,
}: {
  kind: "stations" | "routes" | "banners" | "companies";
}) {
  const { id } = useParams();
  const [record, setRecord] = useState<RecordData | null>(null);
  const [stations, setStations] = useState<RecordData[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [error, setError] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const [retry, setRetry] = useState(0);
  const requestKey = `${kind}:${id}:${retry}`;
  const pagination = usePagination(schedules, 10, `${kind}:${id}`);
  const loading = loadedKey !== requestKey;
  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      axios.get(`${API_BASE_URL}/${kind}/${encodeURIComponent(id || "")}`, {
        signal: controller.signal,
      }),
      axios.get(`${API_BASE_URL}/stations`, { signal: controller.signal }),
      axios.get(`${API_BASE_URL}/routes`, { signal: controller.signal }),
      axios.get(`${API_BASE_URL}/schedules`, { signal: controller.signal }),
    ])
      .then(([detail, stationList, routeList, scheduleList]) => {
        setRecord(detail.data);
        setStations(stationList.data);
        setError("");
        const routeIds =
          kind === "routes"
            ? [String(id)]
            : routeList.data
                .filter(
                  (r: RecordData) =>
                    String(r.fromStationId) === id ||
                    String(r.toStationId) === id,
                )
                .map((r: RecordData) => String(r.id));
        setSchedules(
          scheduleList.data
            .filter(
              (s: Schedule) =>
                (kind === "companies"
                  ? String(s.companyId) === String(id)
                  : routeIds.includes(String(s.routeId))) &&
                (!s.status || s.status === "active") &&
                Date.parse(`${s.date}T${s.departureTime}:00+07:00`) >
                  Date.now(),
            )
            .sort((a: Schedule, b: Schedule) =>
              `${a.date} ${a.departureTime}`.localeCompare(
                `${b.date} ${b.departureTime}`,
              ),
            ),
        );
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setError(
            axios.isAxiosError(e) && e.response?.status === 404
              ? "Không tìm thấy nội dung này."
              : "Không tải được nội dung. Vui lòng thử lại.",
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadedKey(requestKey);
      });
    return () => controller.abort();
  }, [id, kind, retry, requestKey]);
  const title =
    record?.stations_name ||
    record?.name ||
    record?.title ||
    "Thông tin hành trình";
  const image = record?.imageUrl || record?.image;
  const resolvedImage =
    image &&
    (/^https?:\/\//.test(image) || image.startsWith("/")
      ? image
      : Object.entries(images).find(([path]) =>
          path.endsWith(`/${image}`),
        )?.[1]);
  return (
    <>
      <Header />
      <main className="content-page travel-detail">
        <nav aria-label="Đường dẫn">
          <Link to="/">Trang chủ</Link> /{" "}
          <Link
            to={
              kind === "stations"
                ? "/station"
                : kind === "routes"
                  ? "/routes"
                  : kind === "companies"
                    ? "/information"
                    : "/"
            }
          >
            {kind === "stations"
              ? "Bến xe"
              : kind === "routes"
                ? "Tuyến đường"
                : kind === "companies"
                  ? "Nhà xe"
                  : "Ưu đãi"}
          </Link>
        </nav>
        {loading ? (
          <LoadingState variant="rows" label="Đang tải thông tin…" />
        ) : error ? (
          <>
            <h1>Chưa thể mở nội dung</h1>
            <p role="alert">{error}</p>
            <button onClick={() => setRetry((v) => v + 1)}>Thử lại</button>
          </>
        ) : (
          record && (
            <article>
              <h1>{title}</h1>
              {resolvedImage && (
                <img
                  className="content-cover"
                  src={resolvedImage}
                  alt={title}
                  onError={(e) => {
                    e.currentTarget.src = logo;
                    e.currentTarget.onerror = null;
                  }}
                />
              )}
              <p className="content-intro">
                {record.descriptions ||
                  record.description ||
                  record.subtitle ||
                  `Thông tin ${title} và các chuyến xe đang có trên hệ thống.`}
              </p>
              <dl className="content-facts">
                {record.location && (
                  <>
                    <dt>Khu vực</dt>
                    <dd>{record.location}</dd>
                  </>
                )}
                {record.address && (
                  <>
                    <dt>Địa chỉ</dt>
                    <dd>{record.address}</dd>
                  </>
                )}
                {record.phone && (
                  <>
                    <dt>Liên hệ</dt>
                    <dd>
                      <a href={`tel:${record.phone}`}>{record.phone}</a>
                    </dd>
                  </>
                )}
                {kind === "routes" && (
                  <>
                    <dt>Điểm đi</dt>
                    <dd>
                      {stations.find(
                        (s) => String(s.id) === String(record.fromStationId),
                      )?.stations_name || "Chưa cập nhật"}
                    </dd>
                    <dt>Điểm đến</dt>
                    <dd>
                      {stations.find(
                        (s) => String(s.id) === String(record.toStationId),
                      )?.stations_name || "Chưa cập nhật"}
                    </dd>
                    {record.distance != null && (
                      <>
                        <dt>Quãng đường tham khảo</dt>
                        <dd>{record.distance} km</dd>
                      </>
                    )}
                    {record.estimatedTime && (
                      <>
                        <dt>Thời gian dự kiến</dt>
                        <dd>{record.estimatedTime}</dd>
                      </>
                    )}
                  </>
                )}
                {record.startDate && (
                  <>
                    <dt>Thời gian áp dụng</dt>
                    <dd>
                      {record.startDate}
                      {record.endDate ? ` đến ${record.endDate}` : ""}
                    </dd>
                  </>
                )}
              </dl>
              <section>
                <h2>
                  {kind === "banners"
                    ? "Tìm chuyến phù hợp"
                    : "Lịch khởi hành sắp tới"}
                </h2>
                {schedules.length ? (
                  <div>
                    <p className="content-scroll-hint">
                      Vuốt ngang để xem đầy đủ lịch trình và nút chọn ghế.
                    </p>
                    <div className="content-table">
                      <table>
                        <thead>
                          <tr>
                            <th>Nhà xe</th>
                            <th>Khởi hành</th>
                            <th>Giá từ</th>
                            <th>Đặt chỗ</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pagination.items.map((s) => (
                            <tr key={s.id}>
                              <td>{s.companyName || "Xem chi tiết chuyến"}</td>
                              <td>
                                {s.departureTime} · {s.date}
                              </td>
                              <td>
                                {s.standardPrice?.toLocaleString("vi-VN")} đ
                              </td>
                              <td>
                                <Link
                                  to="/seat-selection"
                                  state={{ scheduleId: String(s.id) }}
                                >
                                  Chọn ghế
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <p>
                    Hiện chưa có lịch khởi hành phù hợp được cập nhật. Bạn có
                    thể tìm chuyến ở ngày khác.
                  </p>
                )}
              </section>
              <Pagination {...pagination} label="lịch trình" />
              <section>
                <h2>Trước khi khởi hành</h2>
                <p>
                  Kiểm tra điểm đón/trả trong thông tin đặt vé. Thời gian di
                  chuyển có thể thay đổi tùy điều kiện giao thông. Liên hệ nhà
                  xe để xác nhận hành lý và các yêu cầu hỗ trợ riêng.
                </p>
                <Link to="/news/kinh-nghiem-den-ben-xe">
                  Xem hướng dẫn chuẩn bị chuyến đi
                </Link>
              </section>
              <div className="content-actions">
                <Link to="/ticket">Tìm chuyến xe</Link>
                <Link to="/contact">Liên hệ hỗ trợ</Link>
              </div>
            </article>
          )
        )}
      </main>
      <Footer />
    </>
  );
}
