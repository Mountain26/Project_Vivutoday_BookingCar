const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;
const MAX_MESSAGES_PER_SESSION = 30;
const SESSION_TTL_MS = 60 * 60 * 1000;

class ChatRateLimiter {
  constructor(options = {}) {
    this.windowMs = options.windowMs ?? WINDOW_MS;
    this.maxRequestsPerWindow =
      options.maxRequestsPerWindow ?? MAX_REQUESTS_PER_WINDOW;
    this.maxMessagesPerSession =
      options.maxMessagesPerSession ?? MAX_MESSAGES_PER_SESSION;
    this.sessionTtlMs = options.sessionTtlMs ?? SESSION_TTL_MS;

    this.ipTimestamps = new Map();
    this.sessionCounts = new Map();
  }

  cleanupExpired(now = Date.now()) {
    for (const [ip, timestamps] of this.ipTimestamps.entries()) {
      const valid = timestamps.filter((ts) => now - ts < this.windowMs);
      if (valid.length === 0) {
        this.ipTimestamps.delete(ip);
      } else {
        this.ipTimestamps.set(ip, valid);
      }
    }

    for (const [sessionId, entry] of this.sessionCounts.entries()) {
      if (now - entry.lastActiveAt >= this.sessionTtlMs) {
        this.sessionCounts.delete(sessionId);
      }
    }
  }

  checkAndConsume(ip, sessionId) {
    const now = Date.now();
    this.cleanupExpired(now);

    const ipKey = ip || "unknown";
    const recent = (this.ipTimestamps.get(ipKey) || []).filter(
      (ts) => now - ts < this.windowMs
    );
    if (recent.length >= this.maxRequestsPerWindow) {
      return {
        allowed: false,
        reason: "ip_rate_limit",
        message: "Bạn đang gửi tin nhắn quá nhanh, vui lòng thử lại sau ít phút.",
      };
    }

    if (sessionId) {
      const sess = this.sessionCounts.get(sessionId);
      const currentCount = sess ? sess.count : 0;
      if (currentCount >= this.maxMessagesPerSession) {
        return {
          allowed: false,
          reason: "session_limit",
          message:
            "Phiên trò chuyện đã đạt giới hạn 30 tin nhắn. Vui lòng bấm làm mới cuộc trò chuyện để tiếp tục.",
        };
      }
      this.sessionCounts.set(sessionId, {
        count: currentCount + 1,
        lastActiveAt: now,
      });
    }

    recent.push(now);
    this.ipTimestamps.set(ipKey, recent);
    return { allowed: true };
  }
}

module.exports = {
  ChatRateLimiter,
  WINDOW_MS,
  MAX_REQUESTS_PER_WINDOW,
  MAX_MESSAGES_PER_SESSION,
};

