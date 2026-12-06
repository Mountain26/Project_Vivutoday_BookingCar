import { apiFetch } from "./http";
import { API_BASE_URL } from "./config";
import { getAuthHeaders, getCurrentToken } from "./mockAuth";
import type {
  ChatMessageItem,
  ChatResponse,
  ChatSessionState,
  ConfirmBookingDraftResponse,
} from "../types/chat";

export type { ChatAction, ChatMessageItem } from "../types/chat";

const SESSION_STORAGE_KEY = "vivutoday_chatbot_session_v2";
const MAX_STORED_MESSAGES = 50;
const REQUEST_TIMEOUT_MS = 45_000;

let isProcessingMutex = false;

export function isChatProcessing(): boolean {
  return isProcessingMutex;
}

export function loadStoredSession(): ChatSessionState | null {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ChatSessionState;
    if (!parsed || !Array.isArray(parsed.messages)) return null;

    // Recover any interrupted "sending" message after page refresh -> "error" with retry
    const recoveredMessages: ChatMessageItem[] = parsed.messages
      .slice(-MAX_STORED_MESSAGES)
      .map((msg) =>
        msg.status === "sending"
          ? {
              ...msg,
              status: "error",
              errorMessage: "Kết nối bị gián đoạn khi tải lại trang.",
            }
          : msg
      );

    return {
      sessionId: typeof parsed.sessionId === "string" ? parsed.sessionId : "",
      messages: recoveredMessages,
      messageCount: Number(parsed.messageCount || 0),
    };
  } catch {
    return null;
  }
}

export function saveStoredSession(state: ChatSessionState): void {
  try {
    const payload: ChatSessionState = {
      sessionId: state.sessionId,
      messages: state.messages.slice(-MAX_STORED_MESSAGES),
      messageCount: state.messageCount,
    };
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

export function clearStoredSession(): void {
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

function mapHttpError(status: number, serverMessage?: string): string {
  if (serverMessage && serverMessage.trim()) return serverMessage.trim();
  if (status === 400) return "Yêu cầu chưa hợp lệ, bạn vui lòng kiểm tra lại nội dung.";
  if (status === 401 || status === 403)
    return "Phiên đăng nhập đã hết hạn hoặc bạn chưa có quyền thực hiện thao tác này.";
  if (status === 404) return "Không tìm thấy dữ liệu phù hợp trên hệ thống.";
  if (status === 408) return "Máy chủ phản hồi quá lâu, bạn vui lòng thử lại.";
  if (status === 429)
    return "Bạn đang gửi quá nhanh hoặc đã đạt giới hạn phiên chat. Vui lòng thử lại sau ít phút.";
  if (status >= 500)
    return "Hệ thống máy chủ đang bảo trì hoặc chưa kết nối được MongoDB. Vui lòng thử lại sau.";
  return "Có lỗi xảy ra, vui lòng thử lại.";
}

export async function sendChatMessage(
  rawInput: string,
  sessionId?: string
): Promise<ChatResponse> {
  const message = rawInput.trim();
  if (!message) {
    throw new Error("Vui lòng nhập nội dung câu hỏi.");
  }
  if (isProcessingMutex) {
    throw new Error("Đang xử lý tin nhắn trước đó, vui lòng đợi một chút.");
  }

  isProcessingMutex = true;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await apiFetch(`${API_BASE_URL}/chat/message`, {
      method: "POST",
      headers: getAuthHeaders(),
      signal: controller.signal,
      body: JSON.stringify({
        sessionId: sessionId || undefined,
        message,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(mapHttpError(res.status, data?.message));
    }

    return data as ChatResponse;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(mapHttpError(408));
    }
    if (err instanceof TypeError) {
      throw new Error(
        "Không thể kết nối tới máy chủ Vivutoday (port 8080). Vui lòng kiểm tra server đã chạy chưa hoặc gọi **1900 0152**."
      );
    }
    throw err instanceof Error
      ? err
      : new Error("Không thể gửi tin nhắn, vui lòng thử lại.");
  } finally {
    window.clearTimeout(timeoutId);
    isProcessingMutex = false;
  }
}

export async function confirmBookingDraft(
  draftId: string,
  paymentMethod = "momo",
  note = ""
): Promise<ConfirmBookingDraftResponse> {
  if (!getCurrentToken()) {
    throw new Error("Vui lòng đăng nhập trước khi xác nhận đặt vé.");
  }

  const idempotencyKey =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `chat-${crypto.randomUUID()}`
      : `chat-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  let res: Response;
  try {
    res = await apiFetch(`${API_BASE_URL}/chat/booking/confirm`, {
      method: "POST",
      headers: getAuthHeaders(),
      body: JSON.stringify({
        draftId,
        idempotencyKey,
        paymentMethod,
        note,
      }),
    });
  } catch {
    throw new Error("Không thể kết nối tới máy chủ để xác nhận đặt vé.");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(mapHttpError(res.status, data?.message));
  }

  return data as ConfirmBookingDraftResponse;
}
