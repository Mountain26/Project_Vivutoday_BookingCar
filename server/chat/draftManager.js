const { randomUUID } = require("node:crypto");

const QUOTE_EXPIRATION_MINUTES = 15;
const DRAFT_EXPIRATION_MINUTES = 15;

class BookingDraftManager {
  constructor(options = {}) {
    this.quoteTtlMs =
      (options.quoteMinutes ?? QUOTE_EXPIRATION_MINUTES) * 60 * 1000;
    this.draftTtlMs =
      (options.draftMinutes ?? DRAFT_EXPIRATION_MINUTES) * 60 * 1000;
    this.quotes = new Map();
    this.drafts = new Map();
    this.idempotencyStore = new Map();
  }

  cleanupExpired(now = Date.now()) {
    for (const [key, entry] of this.idempotencyStore.entries()) if (entry.expiresAt <= now) this.idempotencyStore.delete(key);
    for (const [id, q] of this.quotes.entries()) {
      if (Date.parse(q.expiresAt) <= now) {
        this.quotes.delete(id);
      }
    }
    for (const [id, d] of this.drafts.entries()) {
      if (d.status === "DRAFT" && Date.parse(d.expiresAt) <= now) {
        d.status = "EXPIRED";
      }
      if (now - Date.parse(d.createdAt) >= this.draftTtlMs * 4) {
        this.drafts.delete(id);
      }
    }
  }

  createQuote(payload) {
    this.cleanupExpired();
    const now = Date.now();
    const quoteId = `quote-${randomUUID().slice(0, 8)}`;
    const quote = {
      ...payload,
      quoteId,
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + this.quoteTtlMs).toISOString(),
    };
    this.quotes.set(quoteId, quote);
    return quote;
  }

  getValidQuote(quoteId) {
    this.cleanupExpired();
    const q = this.quotes.get(String(quoteId || "").trim());
    if (!q) return null;
    if (Date.parse(q.expiresAt) <= Date.now()) {
      this.quotes.delete(q.quoteId);
      return null;
    }
    return q;
  }

  createDraft(payload) {
    this.cleanupExpired();
    const now = Date.now();
    const draftId = `draft-${randomUUID()}`;
    const draft = {
      ...payload,
      draftId,
      status: "DRAFT",
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + this.draftTtlMs).toISOString(),
    };
    this.drafts.set(draftId, draft);
    return draft;
  }

  getDraft(draftId) {
    this.cleanupExpired();
    return this.drafts.get(String(draftId || "").trim()) || null;
  }

  markDraftConfirmed(draftId) {
    const draft = this.drafts.get(draftId);
    if (draft) {
      draft.status = "CONFIRMED";
    }
  }

  getIdempotentResult(idempotencyKey) {
    if (!idempotencyKey) return null;
    this.cleanupExpired();
    return this.idempotencyStore.get(idempotencyKey)?.result || null;
  }

  saveIdempotentResult(idempotencyKey, result) {
    if (!idempotencyKey) return;
    this.idempotencyStore.set(idempotencyKey, { result, expiresAt: Date.now() + this.draftTtlMs * 4 });
  }
}

module.exports = {
  BookingDraftManager,
  QUOTE_EXPIRATION_MINUTES,
  DRAFT_EXPIRATION_MINUTES,
};
