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

async function findUserByIdentifier(identifier: string): Promise<User | null> {
  try {
    const res = await fetch(`${API_URL}/users`);
    const data = (await res.json()) as User[];
    const user = data.find(
      (u) => u.email === identifier || u.phone === identifier
    );
    return user || null;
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
  delete otpStore[identifier];

  const user = await findUserByIdentifier(identifier);
  if (!user) {
    return { success: false, message: "Không tìm thấy user sau khi xác thực" };
  }

  return { success: true, user };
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
        created_at: todayStr,
        updated_at: todayStr,
      }),
    });

    if (!res.ok) {
      return { success: false, message: "Đăng ký thất bại (server)" };
    }

    const created = (await res.json()) as User;

    // assign default customer role (role_id = 1)
    await fetch(`${API_URL}/user_role`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: created.id, role_id: 1 }),
    });

    const otp = generateOtp();
    otpStore[payload.email] = otp;
    otpStore[payload.phone] = otp;

    return { success: true, user: created, mockOtp: otp };
  } catch (e) {
    return { success: false, message: "Lỗi đăng ký" };
  }
}

export function roleCheck(user: any, required: "admin" | "customer"): boolean {
  if (!user) return false;
  if (!user.role) return false;
  if (required === "admin") return user.role === "admin";
  return user.role === "customer" || user.role === "customer"; // simple
}

export default { sendOtp, verifyOtp, registerWithOtp, roleCheck };
