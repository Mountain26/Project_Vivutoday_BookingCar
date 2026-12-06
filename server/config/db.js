const mongoose = require("mongoose");

let connectionPromise = null;

async function connectMongoDB() {
  const uri = process.env.MONGODB_URI && process.env.MONGODB_URI.trim();
  if (!uri) {
    console.warn(
      "[MongoDB] Chưa cấu hình MONGODB_URI trong server/.env. Các API /auth và /users sẽ trả về lỗi 503 cho tới khi bạn điền MONGODB_URI."
    );
    return null;
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const options = {};
  if (process.env.MONGODB_DB_NAME && process.env.MONGODB_DB_NAME.trim()) {
    options.dbName = process.env.MONGODB_DB_NAME.trim();
  }

  connectionPromise = mongoose
    .connect(uri, options)
    .then(async (conn) => {
      const { MODELS_BY_RESOURCE } = require('../models/collections');
      const { User } = require('../models/User');
      await Promise.all([...new Set(Object.values(MODELS_BY_RESOURCE)), User].map(Model => Model.init()));
      console.log(
        `[MongoDB] Đã kết nối thành công tới database: ${conn.connection.name}`
      );
      return conn.connection;
    })
    .catch(async (err) => {
      console.error("[MongoDB] Kết nối thất bại:", err.message);
      await mongoose.disconnect();
      connectionPromise = null;
      return null;
    });

  return connectionPromise;
}

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

function requireMongoReady(_req, res, next) {
  if (!isMongoReady()) {
    return res.status(503).json({
      message:
        "Cơ sở dữ liệu MongoDB chưa sẵn sàng. Vui lòng kiểm tra MONGODB_URI trong server/.env và kết nối MongoDB Atlas.",
    });
  }
  return next();
}

module.exports = {
  connectMongoDB,
  isMongoReady,
  requireMongoReady,
};
