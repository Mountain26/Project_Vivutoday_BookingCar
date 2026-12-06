const path = require("node:path");
const fs = require("node:fs");
const mongoose = require("mongoose");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const { MODELS_BY_RESOURCE } = require("../models/collections");
const { connectMongoDB } = require("../config/db");
(async () => {
  let data;
  if (process.argv.includes("--mongo")) {
    if (!(await connectMongoDB()))
      throw new Error("Không kết nối được MongoDB.");
    data = {};
    for (const [key, Model] of Object.entries(MODELS_BY_RESOURCE))
      data[key] = await Model.find().lean();
  } else
    data = JSON.parse(
      fs.readFileSync(path.join(__dirname, "../db.json"), "utf8"),
    );
  const list = (key) => data[key] || [];
  const has = (key, id) =>
    list(key).some((item) => String(item.id) === String(id));
  const issues = [];
  const check = (source, key, target) => {
    for (const item of list(source))
      if (item[key] != null && !has(target, item[key]))
        issues.push({
          resource: source,
          id: item.id,
          field: key,
          issue: `Tham chiếu không tồn tại trong ${target}`,
        });
  };
  for (const args of [
    ["routes", "fromStationId", "stations"],
    ["routes", "toStationId", "stations"],
    ["vehicles", "companyId", "companies"],
    ["schedules", "routeId", "routes"],
    ["schedules", "companyId", "companies"],
    ["schedules", "vehicleId", "vehicles"],
    ["seatMaps", "scheduleId", "schedules"],
  ])
    check(...args);
  for (const schedule of list("schedules")) {
    if (
      !list("seatMaps").some(
        (map) => String(map.scheduleId) === String(schedule.id),
      )
    )
      issues.push({
        resource: "schedules",
        id: schedule.id,
        issue: "Chưa có sơ đồ ghế",
      });
  }
  for (const map of list("seatMaps"))
    for (const seat of map.seatCatalog || [])
      if (seat.heldByTicketId && !has("tickets", seat.heldByTicketId))
        issues.push({
          resource: "seatMaps",
          id: map.id,
          seatId: seat.id,
          issue: "Ghế tham chiếu vé không tồn tại",
        });
  const expiredSchedules = list("schedules").filter(
    (s) => Date.parse(`${s.date}T${s.departureTime}:00+07:00`) <= Date.now(),
  ).length;
  console.log(
    JSON.stringify(
      {
        source: process.argv.includes("--mongo")
          ? "MongoDB (read only)"
          : "db.json (read only)",
        expiredSchedules,
        issues,
      },
      null,
      2,
    ),
  );
})()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
