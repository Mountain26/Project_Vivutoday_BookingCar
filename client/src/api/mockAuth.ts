import { apiFetch } from "./http";
import { API_BASE_URL } from "./config";

export type User = {
  id: string;
  legacyId?: number | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  status: string;
  role?: string;
  avatar?: string;
  lastLogin?: string | null;
  created_at: string;
  updated_at: string;
};

export const API_URL = API_BASE_URL;

const TOKEN_KEY = "authToken";
const USER_KEY = "currentUser";

export function getCurrentToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getAuthHeaders(): Record<string, string> {
  const token = getCurrentToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function saveSession(user: User, token?: string) {
  const sessionUser = {
    id: user.id,
    legacyId: user.legacyId ?? null,
    first_name: user.first_name,
    last_name: user.last_name,
    email: user.email,
    phone: user.phone,
    status: user.status,
    avatar: user.avatar || "",
    role: user.role || "customer",
  };
  localStorage.setItem(USER_KEY, JSON.stringify(sessionUser));
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  }
  try {
    window.dispatchEvent(
      new CustomEvent("currentUserChanged", { detail: sessionUser })
    );
    // eslint-disable-next-line no-empty
  } catch {}
}

export function clearSession() {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(TOKEN_KEY);
  try {
    window.dispatchEvent(
      new CustomEvent("currentUserChanged", { detail: null })
    );
    // eslint-disable-next-line no-empty
  } catch {}
}

export async function loginWithPassword(
  identifier: string,
  password: string
): Promise<{
  success: boolean;
  user?: User;
  token?: string;
  message?: string;
  status?: number;
}> {
  try {
    const res = await apiFetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        status: res.status,
        message: data.message || "Đăng nhập thất bại",
      };
    }
    return { success: true, user: data.user, token: data.token };
  } catch {
    return { success: false, message: "Không thể kết nối tới máy chủ" };
  }
}

export async function sendOtp(
  identifier: string
): Promise<{ success: boolean; message?: string; mockOtp?: string }> {
  if (!identifier) {
    return { success: false, message: "Vui lòng cung cấp email hoặc phone" };
  }

  try {
    const res = await apiFetch(`${API_URL}/auth/login/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        message: data.message || "Không thể gửi OTP",
      };
    }
    return { success: true, mockOtp: data.mockOtp };
  } catch {
    return { success: false, message: "Không thể kết nối tới máy chủ" };
  }
}

export async function verifyOtp(
  identifier: string,
  otp: string,
  mode: "login" | "register" = "login"
): Promise<{ success: boolean; user?: User; token?: string; message?: string }> {
  if (!identifier || !otp) {
    return { success: false, message: "Thiếu identifier hoặc otp" };
  }

  const endpoint =
    mode === "register"
      ? `${API_URL}/auth/register/verify-otp`
      : `${API_URL}/auth/login/verify-otp`;

  try {
    const res = await apiFetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, otp }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        message: data.message || "Xác thực OTP thất bại",
      };
    }
    return { success: true, user: data.user, token: data.token };
  } catch {
    return { success: false, message: "Không thể kết nối tới máy chủ" };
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
    const res = await apiFetch(`${API_URL}/auth/register/send-otp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.success) {
      return {
        success: false,
        message: data.message || "Đăng ký thất bại",
      };
    }
    return { success: true, mockOtp: data.mockOtp };
  } catch {
    return { success: false, message: "Không thể kết nối tới máy chủ" };
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function roleCheck(user: any, required: "admin" | "customer"): boolean {
  if (!user || !user.role) return false;
  if (required === "admin") return user.role === "admin";
  return user.role === "customer";
}

export async function cancelPending(identifier: string) {
  try {
    await apiFetch(`${API_URL}/auth/register/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier }),
    });
    return true;
  } catch {
    return false;
  }
}

export default {
  loginWithPassword,
  sendOtp,
  verifyOtp,
  registerWithOtp,
  roleCheck,
  cancelPending,
  saveSession,
  clearSession,
  getAuthHeaders,
  getCurrentToken,
};
