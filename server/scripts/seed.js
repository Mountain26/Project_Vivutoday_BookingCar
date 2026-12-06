// Seed dữ liệu trải nghiệm cho database demo (tên database phải kết thúc bằng _demo).
// Chạy: npm --prefix server run seed   (hoặc npm --prefix server run dev:local)
// Chỉ thêm bản ghi chưa tồn tại, không ghi đè ghế/đơn đang được sử dụng.
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");
const bcrypt = require('bcryptjs');
const { User } = require('../models/User');
const { connectMongoDB } = require("../config/db");
const {
  Station,
  Company,
  Vehicle,
  Route,
  Schedule,
  SeatMap,
  Ticket,
  Order,
  Payment,
  PaymentProvider,
  PaymentMethod,
  CustomerReview,
  Contact,
  Banner,
  MODELS_BY_RESOURCE,
} = require("../models/collections");

const slug = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const asset = (name) => `/demo-assets/${name}`;
const cities = [
  ["Miền Đông", "Hồ Chí Minh", "Mien-dong-moi.png"],
  ["Miền Tây", "Hồ Chí Minh", "Mien-tay.png"],
  ["An Sương", "Hồ Chí Minh", "Sai-gon.jpg"],
  ["Mỹ Đình", "Hà Nội", "My-dinh.png"],
  ["Gia Lâm", "Hà Nội", "Giap-bat.png"],
  ["Nước Ngầm", "Hà Nội", "Ha-noi.png"],
  ["Giáp Bát", "Hà Nội", "Giap-bat.png"],
  ["Trung tâm Đà Nẵng", "Đà Nẵng", "Da-nang.png"],
  ["Liên tỉnh Đà Lạt", "Đà Lạt", "Da-lat.png"],
  ["Phía Nam Nha Trang", "Nha Trang", "Nha-trang.png"],
  ["Vũng Tàu", "Vũng Tàu", "Vung-tau.png"],
  ["Trung tâm Cần Thơ", "Cần Thơ", "Mien-tay.png"],
  ["Phía Bắc Buôn Ma Thuột", "Buôn Ma Thuột", "tuyen-sai-gon-binh-thuan.jpg"],
  ["Quy Nhơn", "Quy Nhơn", "Quy-nhon.png"],
  ["Phan Thiết", "Phan Thiết", "Phan-thiet.png"],
  ["Mũi Né", "Mũi Né", "tuyen-sai-gon-mui-ne.jpg"],
  ["Sa Pa", "Sa Pa", "Ha-noi.png"],
  ["Thượng Lý", "Hải Phòng", "Giap-bat.png"],
  ["Bắc Vinh", "Vinh", "My-dinh.png"],
  ["Bãi Cháy", "Hạ Long", "Vung-tau.png"],
  ["Móng Cái", "Quảng Ninh", "Ha-noi.png"],
  ["Phía Nam Huế", "Huế", "Da-nang.png"],
  ["Thanh Hóa", "Thanh Hóa", "Giap-bat.png"],
  ["Ninh Bình", "Ninh Bình", "Ha-noi.png"],
  ["Đồng Hới", "Đồng Hới", "Da-nang.png"],
  ["Bình Dương", "Bình Dương", "Sai-gon.jpg"],
  ["Long Xuyên", "An Giang", "Mien-tay.png"],
  ["Rạch Giá", "Kiên Giang", "Vung-tau.png"],
  ["Cà Mau", "Cà Mau", "Mien-tay.png"],
  ["Tuy Hòa", "Phú Yên", "Quy-nhon.png"],
  ["Ninh Thuận", "Phan Rang", "Phan-thiet.png"],
  ["Lào Cai", "Lào Cai", "Ha-noi.png"],
];
const companyNames = [
  "Sao Việt",
  "Hoa Mai",
  "Hạ Long Travel",
  "Quốc Đạt",
  "Thanh Bình Xanh",
  "Thiện Thành limousine",
  "Hồng Sơn Phú Yên",
  "Tiến Oanh",
  "Hải Âu",
  "Chí Nghĩa",
  "Hưng Long",
  "Kim Mạnh Hùng",
  "Tuấn Hưng",
  "Khanh Phong",
  "An Anh (Quê Hương)",
  "Minh Quốc",
  "Văn Minh",
  "Anh Tuyên",
  "Điền Linh",
  "Hạnh Cafe",
  "Tuấn Nga",
  "Ngọc Ánh Sài Gòn",
  "Hùng Cường",
  "Thuận Tiến",
  "An Hòa Hiệp",
  "Futa Hà Sơn",
  "Vũ Linh",
  "Toàn Thắng",
  "Hoàng Long",
  "Thành Bưởi",
  "Nguyễn Kim Limousine",
  "Phương Huy",
];
const busImages = [
  "nha-xe-an-hoa-hiep.jpg",
  "nha-xe-futa-ha-son.jpg",
  "vulinh.png",
  "nha-xe-toan-thang.jpg",
  "NX-HOANG-LONG.jpg",
  "NX-HUNG-CUONG.jpg",
  "NX-THANH-BUOI-1.jpg",
  "NHA-XE-NGUYEN-KIM.jpg",
];
// Distances, durations, prices and operators below are illustrative demo data.
const pairs = [
  ["Hồ Chí Minh", "Buôn Ma Thuột", 350, 8, 270000],
  ["Hồ Chí Minh", "Vũng Tàu", 120, 2.5, 180000],
  ["Hồ Chí Minh", "Nha Trang", 430, 8, 290000],
  ["Hồ Chí Minh", "Đà Lạt", 310, 7, 280000],
  ["Hà Nội", "Sa Pa", 320, 6, 320000],
  ["Hà Nội", "Hải Phòng", 120, 2, 150000],
  ["Hà Nội", "Vinh", 300, 6, 240000],
  ["Hà Nội", "Hạ Long", 150, 3, 200000],
  ["Hà Nội", "Quảng Ninh", 300, 6, 300000],
  ["Hồ Chí Minh", "Quy Nhơn", 650, 12, 380000],
  ["Hồ Chí Minh", "Phan Thiết", 200, 4, 200000],
  ["Hồ Chí Minh", "Mũi Né", 220, 4.5, 220000],
  ["Hồ Chí Minh", "Cần Thơ", 170, 3.5, 180000],
  ["Hồ Chí Minh", "An Giang", 230, 5, 220000],
  ["Hồ Chí Minh", "Kiên Giang", 260, 6, 260000],
  ["Hồ Chí Minh", "Cà Mau", 300, 7, 300000],
  ["Đà Nẵng", "Quy Nhơn", 320, 6, 260000],
  ["Nha Trang", "Đà Lạt", 140, 3.5, 190000],
  ["Bình Dương", "Cần Thơ", 210, 4.5, 220000],
  ["Hà Nội", "Ninh Bình", 100, 2, 140000],
  ["Hà Nội", "Thanh Hóa", 160, 3.5, 180000],
  ["Đà Nẵng", "Huế", 100, 2.5, 160000],
  ["Đà Nẵng", "Đồng Hới", 260, 5, 220000],
  ["Nha Trang", "Phú Yên", 120, 2.5, 170000],
  ["Hồ Chí Minh", "Phan Rang", 330, 7, 270000],
  ["Hà Nội", "Lào Cai", 290, 5.5, 280000],
];

async function insertOnly(Model, records, session = null) {
  for (let i = 0; i < records.length; i += 300) {
    await Model.bulkWrite(
      records
        .slice(i, i + 300)
        .map((record) => ({
          updateOne: {
            filter: { id: record.id },
            update: { $setOnInsert: record },
            upsert: true,
          },
        })),
      { ordered: false, ...(session ? { session } : {}) },
    );
  }
}
const dateAt = (offset) =>
  new Date(Date.now() + offset * 86400000).toLocaleDateString("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
  });

(async () => {
  if (!String(process.env.MONGODB_DB_NAME || "").endsWith("_demo"))
    throw new Error("Chỉ seed vào database có tên kết thúc bằng _demo.");
  if (!(await connectMongoDB())) throw new Error("Không kết nối được MongoDB.");
  const stations = cities.map(([name, city, image], i) => ({
    id: `showcase-station-${slug(name)}`,
    stations_name: `Bến xe ${name}`,
    location: city,
    address: `Khu vực ${city} — địa chỉ minh họa cho bộ dữ liệu trải nghiệm`,
    image: asset(image),
    wallpaper: asset(image),
    descriptions: `Thông tin bến xe ${name}, khu vực ${city}. Khám phá các tuyến liên tỉnh, lựa chọn nhà xe và xem lịch khởi hành trong hệ thống.`,
    phone: `0287${String(100000 + i).padStart(6, "0")}`,
    status: "active",
    demo: true,
  }));
  const companies = companyNames.map((name, i) => ({
    id: `showcase-company-${slug(name)}`,
    name,
    address: `Văn phòng trải nghiệm ${i + 1}, ${cities[i % cities.length][1]}`,
    phone: `090${String(1000000 + i).slice(-7)}`,
    email: `contact-${i + 1}@example.com`,
    description: `${name} trong bộ dữ liệu trải nghiệm GoViet, với các dòng xe ghế ngồi, giường nằm và limousine. Xem điểm đón, tiện nghi và lịch chạy để lựa chọn chuyến phù hợp. Thông tin giá và lịch trong bản demo chỉ dùng thử tính năng.`,
    image: asset(busImages[i % busImages.length]),
    status: "active",
    demo: true,
  }));
  const routes = [];
  for (const [from, to, distance, hours, price] of pairs) {
    for (const [a, b] of [
      [from, to],
      [to, from],
    ]) {
      const origin = stations.find((s) => s.location === a);
      const destination = stations.find((s) => s.location === b);
      routes.push({
        id: `showcase-route-${slug(a)}-${slug(b)}`,
        name: `${a} - ${b}`,
        fromStationId: origin.id,
        toStationId: destination.id,
        distance,
        hours,
        estimatedTime: `${hours} giờ`,
        price,
        image: destination.image,
        description: `Hành trình ${a} đến ${b}: so sánh các giờ đi, loại xe và giá ghế. Bạn có thể chọn chuyến sáng hoặc chuyến đêm, kiểm tra điểm đón/trả trước khi giữ chỗ.`,
        status: "active",
        demo: true,
      });
    }
  }
  const vehicles = [];
  for (let r = 0; r < routes.length; r++)
    for (let slot = 0; slot < 2; slot++) {
      const index = r * 2 + slot;
      const company = companies[(r + slot * 7) % companies.length];
      const count = [34, 40, 22, 36][index % 4];
      vehicles.push({
        id: `showcase-vehicle-${index + 1}`,
        companyId: company.id,
        name:
          count === 22
            ? "Limousine phòng đôi 22 chỗ"
            : slot
              ? `Giường nằm cao cấp ${count} chỗ`
              : `Limousine ${count} chỗ`,
        seatCount: count,
        vip: index % 3 !== 1,
        plate: `${index % 2 ? "29B" : "51B"}-${String(10000 + index).slice(0, 3)}.${String(index).padStart(2, "0")}`,
        amenities: [
          "Điều hòa",
          "Nước uống",
          "Sạc điện thoại",
          ...(index % 2 ? ["Chăn gối", "Wi-Fi"] : ["Wi-Fi"]),
        ],
        status: "active",
        image: company.image,
        demo: true,
      });
    }
  await insertOnly(Station, stations);
  await insertOnly(Company, companies);
  await insertOnly(Route, routes);
  await insertOnly(Vehicle, vehicles);
  const schedules = [],
    maps = [],
    tickets = [],
    payments = [],
    orders = [];
  const names = [
    "Nguyễn Minh Anh",
    "Trần Hoàng Nam",
    "Lê Thu Hà",
    "Phạm Ngọc Linh",
    "Võ Quang Huy",
    "Đặng Bảo Ngọc",
    "Bùi Thanh Tùng",
    "Đỗ Hải Yến",
    "Hoàng Gia Bảo",
    "Ngô Thảo Vy",
    "Dương Quốc Khánh",
    "Vũ Phương Thảo",
  ];
  function addTrip(routeIndex, slot, offset, history = false) {
    const route = routes[routeIndex],
      vehicle = vehicles[routeIndex * 2 + slot];
    const company = companies.find((c) => c.id === vehicle.companyId);
    const date = dateAt(offset),
      departureTime = slot ? "20:30" : "07:30";
    const endMinutes = (slot ? 20 * 60 + 30 : 7 * 60 + 30) + route.hours * 60;
    const arrivalTime = `${String(Math.floor(endMinutes / 60) % 24).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
    const id = `showcase-trip-${date}-${routeIndex}-${slot}`;
    const standardPrice = route.price + (slot ? 20000 : 0),
      vipPrice = standardPrice + 70000;
    const from = stations.find((s) => s.id === route.fromStationId),
      to = stations.find((s) => s.id === route.toStationId);
    schedules.push({
      id,
      routeId: route.id,
      vehicleId: vehicle.id,
      companyId: company.id,
      date,
      departureTime,
      arrivalTime,
      routeName: route.name,
      companyName: company.name,
      vehiclePlate: vehicle.plate,
      standardPrice,
      vipPrice,
      seatMapId: `seatmap-${id}`,
      pickUpStations: [
        { id: from.id, label: from.stations_name, address: from.address },
      ],
      dropOffStations: [
        { id: to.id, label: to.stations_name, address: to.address },
      ],
      status: "active",
      demo: true,
    });
    const catalog = Array.from({ length: vehicle.seatCount }, (_, i) => ({
      id: `S${Math.floor(i / 4) + 1}-${(i % 4) + 1}`,
      label: `${String.fromCharCode(65 + (i % 4))}${Math.floor(i / 4) + 1}`,
      type: vehicle.vip && i < 8 ? "vip" : "normal",
      status: "available",
      heldByTicketId: null,
      holdExpiresAt: null,
    }));
    const layout = [0, 1, 2, 3].map((column) =>
      catalog.filter((_, i) => i % 4 === column).map((s) => s.id),
    );
    if (history || (routeIndex + slot + offset) % 3 === 0) {
      const serial = tickets.length,
        customer = names[serial % names.length];
      const status = history
        ? ["paid", "paid", "cancelled", "expired"][serial % 4]
        : ["paid", "waiting_confirmation", "paid", "cancelled"][serial % 4];
      const ticketId = `showcase-ticket-${id}`,
        paymentId = `showcase-payment-${id}`;
      const seatCount = (serial % 3) + 1,
        selected = catalog.slice(0, seatCount);
      if (["paid", "waiting_confirmation"].includes(status))
        selected.forEach((s) => {
          s.status = "booked";
          s.heldByTicketId = ticketId;
        });
      const amount = selected.reduce(
        (sum, s) => sum + (s.type === "vip" ? vipPrice : standardPrice),
        0,
      );
      const createdAt = new Date(
        Date.now() - ((serial % 20) + 1) * 86400000 + (serial % 8) * 3600000,
      ).toISOString();
      const ticketCode = `GOV-DEMO-${String(serial + 1).padStart(5, "0")}-${date.replaceAll("-", "")}-${routeIndex}-${slot}`;
      const phone = `09${String(10000000 + serial).slice(-8)}`;
      const passengerInfo = {
        fullName: customer,
        phone,
        email: `guest${serial + 1}@example.com`,
        pickUpStationId: from.id,
        dropOffStationId: to.id,
        pickUpStation: from.stations_name,
        dropOffStation: to.stations_name,
      };
      tickets.push({
        id: ticketId,
        ticketCode,
        scheduleId: id,
        seats: selected.map(({ id, label, type }) => ({ id, label, type })),
        totalAmount: amount,
        passengerInfo,
        status,
        paymentId,
        holdExpiresAt: null,
        createdAt,
        updatedAt: createdAt,
        demo: true,
      });
      payments.push({
        id: paymentId,
        ticketId,
        paymentMethodId: "local-demo-payment",
        amount,
        status:
          status === "paid"
            ? "success"
            : status === "waiting_confirmation"
              ? "pending"
              : "failed",
        createdAt,
        updatedAt: createdAt,
        demo: true,
      });
      orders.push({
        id: `showcase-order-${id}`,
        ticketId,
        orderCode: ticketCode,
        customerName: customer,
        customerPhone: phone,
        routeName: route.name,
        companyName: company.name,
        departureDate: date,
        departureTime,
        seatNumbers: selected.map((s) => s.label),
        totalPrice: amount,
        paymentMethod: "Thanh toán thử nghiệm",
        status:
          status === "paid"
            ? "confirmed"
            : status === "waiting_confirmation"
              ? "pending"
              : "cancelled",
        bookingDate: createdAt,
        demo: true,
      });
    }
    maps.push({
      id: `seatmap-${id}`,
      scheduleId: id,
      seatLayout: layout,
      seatCatalog: catalog,
      demo: true,
    });
  }
  for (let offset = 1; offset <= 14; offset++)
    for (let r = 0; r < routes.length; r++)
      for (let slot = 0; slot < 2; slot++) addTrip(r, slot, offset);
  for (let offset = -14; offset < 0; offset++)
    for (let r = 0; r < 4; r++) addTrip(r, 0, offset, true);
  // Existing records and seat ownership are never overwritten on repeat runs.
  const existing = new Set(
    (
      await Schedule.find({ id: { $in: schedules.map((s) => s.id) } })
        .select("id")
        .lean()
    ).map((s) => s.id),
  );
  const newSchedules = schedules.filter((s) => !existing.has(s.id));
  const newIds = new Set(newSchedules.map((s) => s.id));
  const newTickets = tickets.filter((t) => newIds.has(t.scheduleId));
  const newTicketIds = new Set(newTickets.map((t) => t.id));
  await mongoose.connection.transaction(async (session) => {
    await insertOnly(Schedule, newSchedules, session);
    await insertOnly(
      SeatMap,
      maps.filter((m) => newIds.has(m.scheduleId)),
      session,
    );
    await insertOnly(Ticket, newTickets, session);
    await insertOnly(
      Payment,
      payments.filter((p) => newTicketIds.has(p.ticketId)),
      session,
    );
    await insertOnly(
      Order,
      orders.filter((o) => newTicketIds.has(o.ticketId)),
      session,
    );
  });
  const methods = [
    "Thanh toán thử nghiệm",
    "Chuyển khoản demo",
    "Ví điện tử demo",
  ];
  await insertOnly(
    PaymentProvider,
    methods.map((name, i) => ({
      id: i ? `showcase-method-${i}` : "local-demo-payment",
      name,
      code: `demo-${i}`,
      logo: asset("goviet-logo.webp"),
      description:
        "Phương thức mô phỏng để thử giao diện, không chuyển tiền thật.",
      paymentInstructions:
        "Đây là dữ liệu trải nghiệm. Không chuyển tiền thật. Bấm “Tôi đã thanh toán” rồi duyệt đơn trong trang admin.",
      isActive: true,
      fees: 0,
      demo: true,
    })),
  );
  await insertOnly(
    PaymentMethod,
    methods.map((label, i) => ({
      id: i ? `showcase-method-${i}` : "local-demo-payment",
      label,
      active: true,
      demo: true,
    })),
  );
  const comments = [
    "Đặt vé dễ thao tác, thông tin điểm đón rõ ràng.",
    "Ghế ngồi thoải mái và xe khởi hành đúng lịch trong trải nghiệm thử.",
    "Tôi thích phần chọn ghế và cách hiển thị giá từng loại.",
    "Chuyến đi thuận tiện, nhân viên hỗ trợ giải đáp nhanh.",
    "Mong có thêm nhiều khung giờ buổi chiều để lựa chọn.",
    "Thông tin xác nhận và tra cứu vé dễ tìm.",
  ];
  await insertOnly(
    CustomerReview,
    Array.from({ length: 240 }, (_, i) => ({
      id: `showcase-review-${i + 1}`,
      name: names[i % names.length],
      country: "Việt Nam",
      rating: i % 9 === 0 ? 3 : i % 3 ? 5 : 4,
      comment: comments[i % comments.length],
      approved: i % 7 !== 0,
      companyId: companies[i % companies.length].id,
      companyName: companies[i % companies.length].name,
      routeName: routes[i % routes.length].name,
      avatarKey: `avatar${(i % 4) + 1}`,
      createdAt: new Date(Date.now() - i * 3600000).toISOString(),
      demo: true,
    })),
  );
  await insertOnly(
    Contact,
    Array.from({ length: 48 }, (_, i) => ({
      id: `showcase-contact-${i + 1}`,
      fullName: names[i % names.length],
      email: `support-guest${i + 1}@example.com`,
      phone: `090${String(2000000 + i).slice(-7)}`,
      subject: [
        "Hỏi thêm về điểm đón chuyến sáng",
        "Yêu cầu đổi giờ khởi hành",
        "Kiểm tra lại thông tin hành lý",
        "Cần hướng dẫn tra cứu mã vé",
      ][i % 4],
      message:
        "Nội dung yêu cầu minh họa để trải nghiệm hộp thư hỗ trợ và chức năng cập nhật trạng thái.",
      status: i % 3 ? "pending" : "resolved",
      createdAt: new Date(Date.now() - i * 3600000).toISOString(),
      demo: true,
    })),
  );
  await insertOnly(MODELS_BY_RESOURCE.cancellationPolicies, [
    {
      id: "showcase-policy-24",
      name: "Điều kiện minh họa trước 24 giờ",
      timeBeforeDeparture: 24,
      refundPercentage: 90,
      description: "Chính sách demo, không áp dụng cho giao dịch thực tế.",
      demo: true,
    },
    {
      id: "showcase-policy-6",
      name: "Điều kiện minh họa trước 6 giờ",
      timeBeforeDeparture: 6,
      refundPercentage: 50,
      description: "Chính sách demo để thử trang quản trị.",
      demo: true,
    },
  ]);
  await insertOnly(Banner, [
    {
      id: "showcase-banner-1",
      title: "Đi xa cùng GoViet",
      subtitle:
        "Khám phá lịch trình, chọn chỗ ngồi và chuẩn bị chuyến đi của bạn.",
      imageUrl: asset("goviet-banner.png"),
      link: "/ticket",
      position: 1,
      isActive: true,
      startDate: dateAt(0),
      endDate: dateAt(90),
      demo: true,
    },
    {
      id: "showcase-banner-2",
      title: "Hành trình cuối tuần",
      subtitle: "Tìm chuyến đến Đà Lạt, Nha Trang và Vũng Tàu.",
      imageUrl: asset("tuyen-sai-gon-mui-ne.jpg"),
      link: "/news/huong-dan-dat-ve",
      position: 2,
      isActive: true,
      startDate: dateAt(0),
      endDate: dateAt(90),
      demo: true,
    },
    {
      id: "showcase-banner-3",
      title: "Chọn chuyến, chọn trải nghiệm",
      subtitle: "So sánh xe limousine, giường nằm và ghế ngồi.",
      imageUrl: asset("tuyen-sai-gon-nha-trang.jpg"),
      link: "/news/chon-xe-limousine",
      position: 3,
      isActive: true,
      startDate: dateAt(0),
      endDate: dateAt(90),
      demo: true,
    },
  ]);
  const customerPassword = await bcrypt.hash('GoVietDemo@2026!', 12);
  await User.bulkWrite(Array.from({length: 60}, (_, i) => {
    const fullName = names[i % names.length];
    const [firstName, ...lastName] = fullName.split(' ');
    return {updateOne: {filter: {email: `guest${i + 1}@example.com`}, update: {$setOnInsert: {
      first_name: firstName, last_name: lastName.join(' '), email: `guest${i + 1}@example.com`,
      phone: `09${String(10000000 + i).slice(-8)}`, password: customerPassword,
      role: 'customer', status: i > 0 && i % 17 === 0 ? 'locked' : i > 0 && i % 29 === 0 ? 'suspended' : 'active',
    }}, upsert: true}};
  }), {ordered: false});
  const counts = {users: await User.countDocuments()};
  for (const [key, Model] of Object.entries(MODELS_BY_RESOURCE))
    counts[key] = await Model.countDocuments();
  console.log(
    JSON.stringify(
      {
        message:
          "Seed dữ liệu demo hoàn tất; lịch, giá, khách và giao dịch là mô phỏng. Không ghi đè dữ liệu đã có.",
        counts,
      },
      null,
      2,
    ),
  );
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
