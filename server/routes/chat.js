const express = require("express");
const jwt = require("jsonwebtoken");
const { requireMongoReady } = require("../config/db");
const { authenticate } = require("../middleware/auth");
const { User, toPublicUser } = require("../models/User");
const { ChatRateLimiter } = require("../chat/rateLimiter");
const { ChatSessionManager } = require("../chat/sessionManager");
const { VivutodayPromptManager } = require("../chat/promptManager");
const { BookingDraftManager } = require("../chat/draftManager");
const {
  ChatToolAdapterService,
  ChatToolDispatcher,
  confirmBookingDraft,
} = require("../chat/tools");
const { GeminiClient } = require("../chat/geminiClient");
const { GeminiStubClient } = require("../chat/stubClient");
const { ChatService } = require("../chat/chatService");

async function resolveOptionalAuthUser(req) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) return null;
    const secret =
      (process.env.JWT_SECRET && process.env.JWT_SECRET.trim()) ||
      "vivutoday_dev_jwt_secret_change_in_env";
    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.sub);
    if (!user || user.status === "locked" || user.status === "suspended") {
      return null;
    }
    return toPublicUser(user);
  } catch {
    return null;
  }
}

function createChatDependencies({ releaseExpiredHolds } = {}) {
  const rateLimiter = new ChatRateLimiter();
  const sessionManager = new ChatSessionManager();
  const promptManager = new VivutodayPromptManager();
  const draftManager = new BookingDraftManager();
  const adapter = new ChatToolAdapterService({
    draftManager,
    releaseExpiredHolds,
  });
  const toolDispatcher = new ChatToolDispatcher(adapter);
  const geminiClient = new GeminiClient();
  const stubClient = new GeminiStubClient();
  const chatService = new ChatService({
    rateLimiter,
    sessionManager,
    promptManager,
    toolDispatcher,
    geminiClient,
    stubClient,
  });

  return {
    rateLimiter,
    sessionManager,
    promptManager,
    draftManager,
    adapter,
    toolDispatcher,
    geminiClient,
    stubClient,
    chatService,
  };
}

function createChatRouter({ releaseExpiredHolds } = {}) {
  const router = express.Router();
  const deps = createChatDependencies({ releaseExpiredHolds });

  router.use(requireMongoReady);

  const handleMessage = async (req, res) => {
    try {
      const clientIp = req.ip || req.socket?.remoteAddress || "unknown";
      const authUser = await resolveOptionalAuthUser(req);
      const response = await deps.chatService.handleMessage({
        message: req.body?.message,
        sessionId: req.body?.sessionId,
        ip: clientIp,
        authUser,
      });
      return res.json(response);
    } catch (error) {
      const status = error.statusCode || 500;
      if (status >= 500) {
        console.error("[ChatBot] Error:", error);
      }
      return res.status(status).json({
        message:
          error.message ||
          "Trợ lý ảo đang gặp sự cố tạm thời, vui lòng thử lại sau.",
      });
    }
  };

  router.post("/", handleMessage);
  router.post("/message", handleMessage);

  router.post("/booking/confirm", authenticate, async (req, res) => {
    try {
      const result = await confirmBookingDraft({
        draftId: req.body?.draftId,
        idempotencyKey: req.body?.idempotencyKey,
        paymentMethod: req.body?.paymentMethod || "momo",
        note: req.body?.note || "",
        authUser: req.authUser,
        draftManager: deps.draftManager,
        releaseExpiredHolds,
      });
      return res.status(201).json(result);
    } catch (error) {
      const status = error.statusCode || 500;
      if (status >= 500) {
        console.error("[ChatBot] Confirm booking error:", error);
      }
      return res.status(status).json({
        message: error.message || "Không thể xác nhận đặt vé.",
      });
    }
  });

  return router;
}

module.exports = {
  createChatRouter,
  createChatDependencies,
};
