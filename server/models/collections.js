const mongoose = require("mongoose");

const COLLECTION_NAMES = [
  "paymentProviders",
  "orders",
  "stations",
  "companies",
  "vehicles",
  "schedules",
  "seatMaps",
  "paymentMethods",
  "payments",
  "tickets",
  "routes",
  "customerReviews",
  "contacts",
  "banners",
];

function createFlexibleModel(modelName, collectionName, extraIndexes = []) {
  if (mongoose.models[modelName]) {
    return mongoose.models[modelName];
  }

  const schema = new mongoose.Schema(
    {
      id: {
        type: mongoose.Schema.Types.Mixed,
        required: true,
        index: true,
      },
    },
    {
      strict: false,
      versionKey: false,
      collection: collectionName,
    }
  );

  for (const idx of extraIndexes) {
    schema.index(idx);
  }

  return mongoose.model(modelName, schema);
}

const Station = createFlexibleModel("Station", "stations");
const Company = createFlexibleModel("Company", "companies");
const Vehicle = createFlexibleModel("Vehicle", "vehicles", [{ companyId: 1 }]);
const Route = createFlexibleModel("Route", "routes");
const Schedule = createFlexibleModel("Schedule", "schedules", [
  { routeId: 1 },
  { companyId: 1 },
  { date: 1 },
]);
const SeatMap = createFlexibleModel("SeatMap", "seatMaps", [{ scheduleId: 1 }]);
const Ticket = createFlexibleModel("Ticket", "tickets", [
  { ticketCode: 1 },
  { scheduleId: 1 },
  { status: 1 },
]);
const Order = createFlexibleModel("Order", "orders", [
  { orderCode: 1 },
  { customerPhone: 1 },
]);
const Payment = createFlexibleModel("Payment", "payments", [{ ticketId: 1 }]);
const PaymentMethod = createFlexibleModel("PaymentMethod", "paymentMethods");
const PaymentProvider = createFlexibleModel(
  "PaymentProvider",
  "paymentProviders"
);
const Banner = createFlexibleModel("Banner", "banners", [{ position: 1 }]);
const CustomerReview = createFlexibleModel(
  "CustomerReview",
  "customerReviews"
);
const Contact = createFlexibleModel("Contact", "contacts");

const MODELS_BY_RESOURCE = {
  stations: Station,
  companies: Company,
  vehicles: Vehicle,
  routes: Route,
  schedules: Schedule,
  seatMaps: SeatMap,
  tickets: Ticket,
  orders: Order,
  payments: Payment,
  paymentMethods: PaymentMethod,
  paymentProviders: PaymentProvider,
  banners: Banner,
  customerReviews: CustomerReview,
  contacts: Contact,
};

function cleanDoc(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  delete obj._id;
  delete obj.__v;
  return obj;
}

function buildIdFilter(idParam) {
  const raw = String(idParam ?? "").trim();
  const candidates = [raw];
  const asNum = Number(raw);
  if (raw !== "" && !Number.isNaN(asNum) && String(asNum) === raw) {
    candidates.push(asNum);
  }
  return { id: { $in: candidates } };
}

module.exports = {
  COLLECTION_NAMES,
  MODELS_BY_RESOURCE,
  Station,
  Company,
  Vehicle,
  Route,
  Schedule,
  SeatMap,
  Ticket,
  Order,
  Payment,
  PaymentMethod,
  PaymentProvider,
  Banner,
  CustomerReview,
  Contact,
  cleanDoc,
  buildIdFilter,
};
