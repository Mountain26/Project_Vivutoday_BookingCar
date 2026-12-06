const { randomUUID } = require("node:crypto");

const MAX_HISTORY_MESSAGES = 10;
const SESSION_TTL_MS = 60 * 60 * 1000;

class ChatSessionManager {
  constructor(options = {}) {
    this.maxHistoryMessages =
      options.maxHistoryMessages ?? MAX_HISTORY_MESSAGES;
    this.sessionTtlMs = options.sessionTtlMs ?? SESSION_TTL_MS;
    this.sessions = new Map();
  }

  normalizeSessionId(rawSessionId) {
    if (typeof rawSessionId === "string" && rawSessionId.trim()) {
      return rawSessionId.trim().slice(0, 80);
    }
    return `session-${randomUUID()}`;
  }

  cleanupExpired(now = Date.now()) {
    for (const [id, session] of this.sessions.entries()) {
      if (now - session.lastActiveAt >= this.sessionTtlMs) {
        this.sessions.delete(id);
      }
    }
  }

  getOrCreateSession(rawSessionId) {
    const now = Date.now();
    this.cleanupExpired(now);
    const sessionId = this.normalizeSessionId(rawSessionId);
    let session = this.sessions.get(sessionId);
    if (!session) {
      session = {
        sessionId,
        messages: [],
        lastActiveAt: now,
        lastBookingDraftMessageNorm: null,
        lastBookingDraftId: null,
      };
      this.sessions.set(sessionId, session);
    } else {
      session.lastActiveAt = now;
    }
    return session;
  }

  getHistory(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) return [];
    return session.messages.slice(-this.maxHistoryMessages);
  }

  appendTurn(sessionId, userText, botText, meta = {}) {
    const session = this.getOrCreateSession(sessionId);
    session.messages.push(
      { role: "user", text: String(userText || "").slice(0, 1000) },
      { role: "model", text: String(botText || "").slice(0, 2000) }
    );
    if (session.messages.length > this.maxHistoryMessages * 2) {
      session.messages = session.messages.slice(-this.maxHistoryMessages * 2);
    }
    if (meta.bookingDraftMessageNorm) {
      session.lastBookingDraftMessageNorm = meta.bookingDraftMessageNorm;
      session.lastBookingDraftId = meta.draftId || null;
    }
    session.lastActiveAt = Date.now();
  }

  isDuplicateBookingMessage(sessionId, normalizedMsg) {
    const session = this.sessions.get(sessionId);
    if (!session || !session.lastBookingDraftMessageNorm) return false;
    return session.lastBookingDraftMessageNorm === normalizedMsg;
  }
}

module.exports = {
  ChatSessionManager,
  MAX_HISTORY_MESSAGES,
  SESSION_TTL_MS,
};

