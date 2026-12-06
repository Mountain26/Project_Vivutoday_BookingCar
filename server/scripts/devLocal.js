// Local-only launcher: a persistent demo replica set, API and Vite.
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

const root = path.resolve(__dirname, '../..');
const artifacts = path.join(root, 'artifacts');
fs.mkdirSync(path.join(artifacts, 'mongo-local'), { recursive: true });
let replica, api, frontend, timer;
let closing = false;

function runScript(file) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(__dirname, file)], {
      cwd: path.join(root, 'server'), env: process.env, stdio: 'inherit', windowsHide: true,
    });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(new Error(`${file} exited with ${code}`)));
  });
}

async function shutdown() {
  if (closing) return;
  closing = true;
  clearInterval(timer);
  if (frontend) frontend.kill();
  if (api) await new Promise(resolve => api.close(resolve));
  await require('mongoose').disconnect();
  if (replica) await replica.stop();
}
process.on('SIGINT', () => shutdown().then(() => process.exit()));
process.on('SIGTERM', () => shutdown().then(() => process.exit()));

(async () => {
  replica = await MongoMemoryReplSet.create({
    instanceOpts: [{ port: 27017, dbPath: path.join(artifacts, 'mongo-local') }],
    replSet: { name: 'vivuLocal', count: 1, storageEngine: 'wiredTiger', ip: '127.0.0.1' },
  });
  const uri = replica.getUri('vivutoday_demo');
  const envPath = path.join(root, 'server/.env');
  if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath, [
      'PORT=8080', `MONGODB_URI=${uri}`, 'MONGODB_DB_NAME=vivutoday_demo',
      `JWT_SECRET=${randomBytes(48).toString('hex')}`,
      'CLIENT_ORIGIN=http://localhost:5173,http://127.0.0.1:5173',
      'HOLD_TIMEOUT_MINUTES=10', 'OTP_DEV_MODE=true', '',
    ].join('\n'));
  }
  require('dotenv').config({ path: envPath });
  // This command always uses its own local demo database, regardless of .env.
  Object.assign(process.env, {
    MONGODB_URI: uri, MONGODB_DB_NAME: 'vivutoday_demo', PORT: '8080',
    CLIENT_ORIGIN: 'http://localhost:5173,http://127.0.0.1:5173',
    OTP_DEV_MODE: 'true', NODE_ENV: 'development',
  });
  await runScript('seed.js');
  const { connectMongoDB } = require('../config/db');
  if (!await connectMongoDB()) throw new Error('Could not connect to local database');
  const { User } = require('../models/User');
  const { PaymentProvider } = require('../models/collections');
  const bcrypt = require('bcryptjs');
  if (!await User.exists({ email: 'admin@vivutoday.local' })) {
    await User.create({ email: 'admin@vivutoday.local', phone: '0909999999', first_name: 'Admin', last_name: 'Local', password: await bcrypt.hash('VivuLocal@2026!', 12), role: 'admin', status: 'active' });
  }
  if (!await PaymentProvider.exists({ id: 'local-demo-payment' })) {
    await PaymentProvider.create({ id: 'local-demo-payment', name: 'Thanh toán thử nghiệm', code: 'local-demo', logo: '', description: 'Chỉ thử luồng thanh toán, không chuyển tiền thật.', isActive: true, fees: 0, paymentInstructions: 'Môi trường demo: không chuyển tiền thật. Bấm “Tôi đã thanh toán”, sau đó dùng tài khoản admin để duyệt đơn thử nghiệm.' });
  }
  const { server } = require('../index');
  api = server.listen(8080, '127.0.0.1');
  await new Promise((resolve, reject) => { api.once('listening', resolve); api.once('error', reject); });
  const { releaseExpiredHolds } = require('../services/booking');
  timer = setInterval(() => releaseExpiredHolds().catch(console.error), 30000);
  frontend = spawn(process.execPath, [path.join(root, 'client/node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '5173', '--strictPort'], {
    cwd: path.join(root, 'client'), env: { ...process.env, VITE_API_BASE_URL: 'http://localhost:8080' }, stdio: 'inherit', windowsHide: true,
  });
  frontend.on('error', error => { console.error(error); shutdown().then(() => process.exit(1)); });
  frontend.on('exit', code => { if (!closing) shutdown().then(() => process.exit(code || 0)); });
  fs.writeFileSync(path.join(artifacts, 'local-runtime.json'), JSON.stringify({ launcherPid: process.pid, frontendPid: frontend.pid, url: 'http://localhost:5173', database: 'vivutoday_demo' }, null, 2));
  console.log('LOCAL READY: http://localhost:5173 | API: http://localhost:8080 | MongoDB: 127.0.0.1:27017/vivutoday_demo');
})().catch(async error => { console.error(error); await shutdown(); process.exitCode = 1; });
