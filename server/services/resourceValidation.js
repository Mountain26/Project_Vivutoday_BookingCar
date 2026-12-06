const {
  MODELS_BY_RESOURCE,
  buildIdFilter,
  Ticket,
} = require("../models/collections");
const { fail } = require("./booking");

function assertSafeObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    fail(400, "Dữ liệu phải là một đối tượng.");
  function visit(current) {
    if (!current || typeof current !== "object") return;
    if (Array.isArray(current)) {
      current.forEach(visit);
      return;
    }
    for (const [key, child] of Object.entries(current)) {
      if (
        key.startsWith("$") ||
        key.includes(".") ||
        ["__proto__", "constructor", "prototype"].includes(key)
      )
        fail(400, "Tên trường không hợp lệ.");
      visit(child);
    }
  }
  visit(value);
}

async function validateResource(resource, data, existing, session = null) {
  assertSafeObject(data);
  if (typeof data.id !== "string" && typeof data.id !== "number")
    fail(400, "Mã bản ghi không hợp lệ.");
  const required =
    {
      stations: ["stations_name", "location"],
      companies: ["name", "address", "phone"],
      vehicles: ["name", "plate"],
      routes: ["name", "fromStationId", "toStationId"],
      schedules: [
        "routeId",
        "companyId",
        "vehicleId",
        "date",
        "departureTime",
        "arrivalTime",
      ],
      paymentProviders: ["name", "code"],
      cancellationPolicies: ["name"],
      contacts: [],
      customerReviews: [],
      seatMaps: ["scheduleId"],
    }[resource] || [];
  for (const key of required)
    if (data[key] == null || !String(data[key]).trim())
      fail(400, `Vui lòng nhập ${key}.`);
  const statuses = {
    stations: ["active", "inactive"],
    companies: ["active", "inactive"],
    routes: ["active", "inactive"],
    vehicles: ["active", "maintenance", "inactive"],
    schedules: ["active", "cancelled", "completed"],
  }[resource];
  if (statuses && data.status != null && !statuses.includes(data.status))
    fail(400, "Trạng thái không hợp lệ.");
  for (const [key, value] of Object.entries(data)) {
    if (
      typeof value === "string" &&
      value.length >
        (["description", "descriptions", "content"].includes(key)
          ? 20000
          : 2000)
    )
      fail(400, `Trường ${key} quá dài.`);
  }
  for (const key of [
    "price",
    "standardPrice",
    "vipPrice",
    "distance",
    "fees",
    "timeBeforeDeparture",
  ]) {
    if (data[key] != null && (!Number.isFinite(data[key]) || data[key] < 0))
      fail(400, `${key} phải là số không âm.`);
  }
  if (
    data.refundPercentage != null &&
    (!Number.isFinite(data.refundPercentage) ||
      data.refundPercentage < 0 ||
      data.refundPercentage > 100)
  )
    fail(400, "Tỷ lệ hoàn tiền phải từ 0 đến 100.");
  if (
    data.seatCount != null &&
    (!Number.isInteger(data.seatCount) ||
      data.seatCount < 1 ||
      data.seatCount > 100)
  )
    fail(400, "Số ghế phải từ 1 đến 100.");
  const phonePattern = ["contacts", "customerReviews"].includes(resource)
    ? /^0[35789]\d{8}$/
    : /^[+0-9 ().-]{8,20}$/;
  if (
    data.phone &&
    (typeof data.phone !== "string" || !phonePattern.test(data.phone))
  )
    fail(400, "Số điện thoại không hợp lệ.");
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))
    fail(400, "Email không hợp lệ.");
  if (
    resource === "routes" &&
    String(data.fromStationId) === String(data.toStationId)
  )
    fail(400, "Điểm đi và điểm đến phải khác nhau.");
  const references =
    {
      routes: { fromStationId: "stations", toStationId: "stations" },
      vehicles: { companyId: "companies" },
      schedules: {
        routeId: "routes",
        companyId: "companies",
        vehicleId: "vehicles",
      },
      seatMaps: { scheduleId: "schedules" },
    }[resource] || {};
  for (const [key, target] of Object.entries(references)) {
    if (
      data[key] != null &&
      !(await MODELS_BY_RESOURCE[target]
        .exists(buildIdFilter(data[key]))
        .session(session))
    )
      fail(400, `${key} không tồn tại.`);
  }
  if (resource === "schedules") {
    if (!(data.standardPrice > 0) || !(data.vipPrice > 0))
      fail(400, "Giá vé thường và VIP phải lớn hơn 0.");
    const dateValue = new Date(`${data.date}T00:00:00Z`);
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(data.date) ||
      !Number.isFinite(dateValue.getTime()) ||
      dateValue.toISOString().slice(0, 10) !== data.date
    )
      fail(400, "Ngày khởi hành không hợp lệ.");
    for (const key of ["departureTime", "arrivalTime"])
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(data[key]))
        fail(400, "Giờ phải có định dạng HH:mm.");
    const vehicle = await MODELS_BY_RESOURCE.vehicles
      .findOne(buildIdFilter(data.vehicleId))
      .session(session)
      .lean();
    if (String(vehicle.companyId) !== String(data.companyId))
      fail(400, "Xe không thuộc nhà xe đã chọn.");
    const departure = Date.parse(`${data.date}T${data.departureTime}:00+07:00`);
    if (!existing && departure <= Date.now())
      fail(400, "Không thể tạo lịch khởi hành trong quá khứ.");
    let arrival = Date.parse(`${data.date}T${data.arrivalTime}:00+07:00`);
    if (arrival <= departure) arrival += 86400000;
    if (data.status === "active") {
      const others = await MODELS_BY_RESOURCE.schedules
        .find({ vehicleId: buildIdFilter(data.vehicleId).id, status: "active" })
        .session(session)
        .lean();
      if (
        others.some((other) => {
          if (String(other.id) === String(existing?.id)) return false;
          const start = Date.parse(
            `${other.date}T${other.departureTime}:00+07:00`,
          );
          let end = Date.parse(`${other.date}T${other.arrivalTime}:00+07:00`);
          if (end <= start) end += 86400000;
          return departure < end && arrival > start;
        })
      )
        fail(409, "Xe đã có lịch chạy trùng khoảng thời gian này.");
    }
    if (
      existing &&
      (await Ticket.exists({
        scheduleId: String(existing.id),
        status: { $in: ["pending_payment", "waiting_confirmation", "paid"] },
      }).session(session))
    ) {
      if (
        ["date", "departureTime", "vehicleId", "routeId", "status"].some(
          (k) => String(data[k]) !== String(existing[k]),
        )
      )
        fail(
          409,
          "Chuyến xe đã có vé. Cần xử lý vé trước khi thay đổi lịch hoặc hủy chuyến.",
        );
    }
  }
  if (resource === "seatMaps") {
    if (
      !Array.isArray(data.seatCatalog) ||
      !data.seatCatalog.length ||
      !Array.isArray(data.seatLayout)
    )
      fail(400, "Sơ đồ ghế không hợp lệ.");
    const ids = data.seatCatalog.map((s) => s.id);
    if (
      new Set(ids).size !== ids.length ||
      ids.some((id) => typeof id !== "string" || !id)
    )
      fail(400, "Mã ghế phải duy nhất.");
    if (
      data.seatCatalog.some(
        (s) =>
          !["normal", "vip"].includes(s.type) ||
          s.status !== "available" ||
          s.heldByTicketId,
      )
    )
      fail(400, "Sơ đồ mới chỉ được chứa ghế trống.");
    const layoutIds = data.seatLayout.flat().filter(Boolean);
    if (
      layoutIds.length !== ids.length ||
      new Set(layoutIds).size !== ids.length ||
      layoutIds.some((id) => !ids.includes(id))
    )
      fail(400, "Vị trí ghế không khớp danh sách ghế.");
    if (
      existing?.seatCatalog?.some((s) =>
        ["holding", "booked"].includes(s.status),
      )
    )
      fail(409, "Không thể sửa sơ đồ khi đang có ghế được giữ hoặc đặt.");
    const duplicate = await MODELS_BY_RESOURCE.seatMaps
      .findOne({ scheduleId: buildIdFilter(data.scheduleId).id })
      .session(session)
      .lean();
    if (duplicate && String(duplicate.id) !== String(existing?.id))
      fail(409, "Chuyến xe đã có sơ đồ ghế.");
  }
  if (resource === "contacts") {
    if (
      String(data.name || data.fullName || "").trim().length < 3 ||
      !data.email ||
      !data.phone ||
      String(data.message || data.subject || data.content || "").trim().length <
        10
    )
      fail(
        400,
        "Vui lòng nhập họ tên, email, số điện thoại và nội dung từ 10 ký tự.",
      );
  }
  if (resource === "customerReviews") {
    if (
      String(data.name || data.fullName || "").trim().length < 3 ||
      String(data.comment || data.content || "").trim().length < 3 ||
      !Number.isInteger(data.rating) ||
      data.rating < 1 ||
      data.rating > 5
    )
      fail(400, "Đánh giá cần họ tên, nội dung và số sao từ 1 đến 5.");
  }
}

async function preventReferencedDelete(resource, doc) {
  const refs =
    {
      stations: [
        ["routes", "fromStationId"],
        ["routes", "toStationId"],
      ],
      companies: [
        ["vehicles", "companyId"],
        ["schedules", "companyId"],
      ],
      vehicles: [["schedules", "vehicleId"]],
      routes: [["schedules", "routeId"]],
      schedules: [
        ["tickets", "scheduleId"],
        ["seatMaps", "scheduleId"],
      ],
    }[resource] || [];
  for (const [target, field] of refs)
    if (
      await MODELS_BY_RESOURCE[target].exists({
        [field]: buildIdFilter(doc.id).id,
      })
    )
      fail(
        409,
        "Dữ liệu đang được sử dụng. Hãy chuyển sang ngừng hoạt động thay vì xóa.",
      );
  if (
    resource === "seatMaps" &&
    doc.seatCatalog?.some((s) => s.status !== "available")
  )
    fail(409, "Sơ đồ đang có ghế được giữ hoặc đặt.");
}
module.exports = {
  assertSafeObject,
  validateResource,
  preventReferencedDelete,
};
