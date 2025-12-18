type User = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
  status: string;
  created_at: string;
  updated_at: string;
};

const API_URL = "http://localhost:8080";

// simple in-memory store for OTPs; key = identifier (email or phone)
const otpStore: Record<string, string> = {};

// pending registrations: when a user registers we keep payload here until
// OTP is verified; key can be email or phone and map to the same payload
const pendingRegistrations: Record<
  string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  { payload: any; createdAt: number }
> = {};

async function findUserByIdentifier(identifier: string): Promise<User | null> {
  try {
    const res = await fetch(`${API_URL}/users`);
    const data = (await res.json()) as User[];
    const user = data.find(
      (u) => u.email === identifier || u.phone === identifier
    );
    return user || null;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (e) {
    return null;
  }
}

function generateOtp(): string {
  const n = Math.floor(Math.random() * 900000) + 100000; // 6 digits
  return String(n);
}

export async function sendOtp(
  identifier: string
): Promise<{ success: boolean; message?: string; mockOtp?: string }> {
  if (!identifier) {
    return { success: false, message: "Vui lòng cung cấp email hoặc phone" };
  }

  const user = await findUserByIdentifier(identifier);
  if (!user) {
    return {
      success: false,
      message: "Không tìm thấy tài khoản với identifier này",
    };
  }

  const otp = generateOtp();
  otpStore[identifier] = otp;

  // For mock: return otp so frontend can show it (developer only)
  return { success: true, mockOtp: otp };
}

export async function verifyOtp(
  identifier: string,
  otp: string
): Promise<{ success: boolean; user?: User; message?: string }> {
  if (!identifier || !otp) {
    return { success: false, message: "Thiếu identifier hoặc otp" };
  }
  const expected = otpStore[identifier];
  if (!expected) {
    return { success: false, message: "OTP không hợp lệ hoặc đã hết hạn" };
  }
  if (expected !== otp) {
    return { success: false, message: "OTP không đúng" };
  }
  // matched
  // remove from otp store for this identifier
  delete otpStore[identifier];

  // if user already exists in DB (login with OTP), return it
  const existing = await findUserByIdentifier(identifier);
  if (existing) {
    return { success: true, user: existing };
  }

  // if no existing user, check pending registrations (may be stored under email or phone)
  const pending = pendingRegistrations[identifier];
  if (!pending) {
    return { success: false, message: "Không tìm thấy user sau khi xác thực" };
  }

  // create user now in DB from pending payload
  try {
    const payload = pending.payload;
    // cleanup all keys that reference this payload (email and phone)
    Object.keys(pendingRegistrations).forEach((k) => {
      const p = pendingRegistrations[k];
      if (p && p.payload && p.payload.email === payload.email) {
        delete pendingRegistrations[k];
      }
    });

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const res = await fetch(`${API_URL}/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: payload.first_name,
        last_name: payload.last_name,
        email: payload.email,
        phone: payload.phone,
        password: payload.password,
        status: "active",
        avatar: payload.avatar || "",
        created_at: todayStr,
        updated_at: todayStr,
      }),
    });

    if (!res.ok) return { success: false, message: "Tạo user thất bại" };
    const created = (await res.json()) as User;

    // assign default customer role (role_id = 1)
    await fetch(`${API_URL}/user_role`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: created.id, role_id: 1 }),
    });

    // cleanup otpStore entries for both email and phone if exist
    try {
      if (payload.email) delete otpStore[payload.email];
      if (payload.phone) delete otpStore[payload.phone];
      // eslint-disable-next-line no-empty
    } catch {}

    return { success: true, user: created };
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (e) {
    return { success: false, message: "Tạo user từ pending thất bại" };
  }
}

export async function registerWithOtp(payload: {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{
  success: boolean;
  user?: User;
  message?: string;
  mockOtp?: string;
}> {
  try {
    // basic duplicate check
    const resAll = await fetch(`${API_URL}/users`);
    const all = (await resAll.json()) as User[];
    if (all.some((u) => u.email === payload.email)) {
      return { success: false, message: "Email đã tồn tại" };
    }
    if (all.some((u) => u.phone === payload.phone)) {
      return { success: false, message: "Phone đã tồn tại" };
    }

    // Instead of creating user immediately, store pending registration and
    // issue OTP. The user will be created when OTP is verified.
    const otp = generateOtp();
    otpStore[payload.email] = otp;
    otpStore[payload.phone] = otp;

    const now = Date.now();
    // keep payload under both email and phone keys so verifyOtp can look up
    pendingRegistrations[payload.email] = { payload, createdAt: now };
    pendingRegistrations[payload.phone] = { payload, createdAt: now };

    return { success: true, mockOtp: otp };
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (e) {
    return { success: false, message: "Lỗi đăng ký" };
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function roleCheck(user: any, required: "admin" | "customer"): boolean {
  if (!user) return false;
  if (!user.role) return false;
  if (required === "admin") return user.role === "admin";
  return user.role === "customer" || user.role === "customer"; // simple
}

export default {
  sendOtp,
  verifyOtp,
  registerWithOtp,
  roleCheck,
  cancelPending,
};

export function cancelPending(identifier: string) {
  try {
    const pending = pendingRegistrations[identifier];
    if (pending && pending.payload) {
      const email = pending.payload.email;
      const phone = pending.payload.phone;
      if (email && pendingRegistrations[email])
        delete pendingRegistrations[email];
      if (phone && pendingRegistrations[phone])
        delete pendingRegistrations[phone];
      if (email && otpStore[email]) delete otpStore[email];
      if (phone && otpStore[phone]) delete otpStore[phone];
    } else {
      // just remove the identifier entry and otp
      if (pendingRegistrations[identifier])
        delete pendingRegistrations[identifier];
      if (otpStore[identifier]) delete otpStore[identifier];
    }
    return true;
  } catch {
    return false;
  }
}
