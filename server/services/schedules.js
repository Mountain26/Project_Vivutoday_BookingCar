const mongoose = require("mongoose");
const { randomUUID } = require("node:crypto");
const {
  Schedule,
  SeatMap,
  Vehicle,
  Company,
  Route,
  Station,
  Ticket,
  cleanDoc,
  buildIdFilter,
} = require("../models/collections");
const { validateResource } = require("./resourceValidation");
const { fail } = require("./booking");

function defaultSeatMap(scheduleId, vehicle) {
  const count = Number(vehicle.seatCount);
  if (!Number.isInteger(count) || count < 1 || count > 100)
    fail(400, "Xe cần có số ghế hợp lệ trước khi tạo lịch.");
  const seatLayout = [[], [], [], []];
  const seatCatalog = [];
  for (let i = 0; i < count; i++) {
    const id = `S${Math.floor(i / 4) + 1}-${(i % 4) + 1}`;
    seatLayout[i % 4].push(id);
    seatCatalog.push({
      id,
      label: id,
      type: vehicle.vip ? "vip" : "normal",
      status: "available",
      heldByTicketId: null,
      holdExpiresAt: null,
    });
  }
  return {
    id: `seatmap-${scheduleId}`,
    scheduleId: String(scheduleId),
    seatLayout,
    seatCatalog,
  };
}

async function saveSchedule(payload, id, replace = false) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(async () => {
      const existing = id
        ? await Schedule.findOne(buildIdFilter(id)).session(session).lean()
        : null;
      if (id && !existing) fail(404, "Không tìm thấy lịch trình.");
      const data = {
        ...(replace ? {} : existing || {}),
        ...payload,
        id: existing?.id ?? payload.id ?? randomUUID(),
      };
      delete data._id;
      delete data.bookingRevision;
      data.status = data.status || "active";
      // All schedule changes for a vehicle share a write, serializing interval checks.
      const vehicle = await Vehicle.findOneAndUpdate(
        buildIdFilter(data.vehicleId),
        { $inc: { schedulingRevision: 1 } },
        { session, returnDocument: "after" },
      ).lean();
      if (!vehicle) fail(400, "Không tìm thấy xe.");
      await validateResource("schedules", data, existing, session);
      const company = await Company.findOne(buildIdFilter(data.companyId))
        .session(session)
        .lean();
      const route = await Route.findOne(buildIdFilter(data.routeId))
        .session(session)
        .lean();
      if (
        data.status === "active" &&
        [company, route, vehicle].some((r) => r.status && r.status !== "active")
      )
        fail(409, "Nhà xe, tuyến đường và phương tiện phải đang hoạt động.");
      data.companyName = company.name;
      data.vehiclePlate = vehicle.plate;
      data.routeName = route.name;
      for (const [field, stationId] of [
        ["pickUpStations", route.fromStationId],
        ["dropOffStations", route.toStationId],
      ]) {
        if (!Array.isArray(data[field]) || !data[field].length) {
          const station = await Station.findOne(buildIdFilter(stationId))
            .session(session)
            .lean();
          if (station)
            data[field] = [
              {
                id: String(station.id),
                label: station.stations_name,
                address: station.address || station.location,
              },
            ];
        }
      }
      if (!existing || String(existing.vehicleId) !== String(data.vehicleId)) {
        const oldMap = await SeatMap.findOne({
          scheduleId: buildIdFilter(data.id).id,
        })
          .session(session)
          .lean();
        if (
          oldMap?.seatCatalog?.some((s) =>
            ["holding", "booked"].includes(s.status),
          )
        )
          fail(409, "Sơ đồ ghế đang có chỗ được giữ hoặc đặt.");
        const map = defaultSeatMap(data.id, vehicle);
        if (oldMap)
          await SeatMap.replaceOne(
            { _id: oldMap._id },
            { ...map, id: oldMap.id },
            { session },
          );
        else await SeatMap.create([map], { session });
        data.seatMapId = oldMap?.id || map.id;
      }
      if (existing) {
        const saved = await Schedule.findOneAndUpdate(
          { _id: existing._id },
          { $set: data },
          { session, returnDocument: "after" },
        ).lean();
        return cleanDoc(saved);
      }
      const [created] = await Schedule.create([data], { session });
      return cleanDoc(created);
    });
  } finally {
    await session.endSession();
  }
}

async function deleteSchedule(id) {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const schedule = await Schedule.findOne(buildIdFilter(id))
        .session(session)
        .lean();
      if (!schedule) fail(404, "Không tìm thấy lịch trình.");
      if (
        await Ticket.exists({ scheduleId: buildIdFilter(id).id }).session(
          session,
        )
      )
        fail(409, "Lịch đã có lịch sử đặt vé, không thể xóa.");
      await Vehicle.updateOne(
        buildIdFilter(schedule.vehicleId),
        { $inc: { schedulingRevision: 1 } },
        { session },
      );
      await SeatMap.deleteOne(
        { scheduleId: buildIdFilter(id).id },
        { session },
      );
      await Schedule.deleteOne({ _id: schedule._id }, { session });
    });
  } finally {
    await session.endSession();
  }
}
module.exports = { saveSchedule, deleteSchedule };
