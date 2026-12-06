const { ChatToolNames } = require("./tools");
const {
  normalizeVi,
  isEnglishText,
  isBookingIntent,
  runGuardrails,
} = require("./promptManager");

const MAX_MESSAGE_LENGTH = 1000;

function getDisclaimer(isEnglish) {
  return isEnglish
    ? "AI responses are based on live Vivutoday system data. Please verify seat details before payment."
    : "Thông tin dựa trên dữ liệu trực tiếp của Vivutoday. Vui lòng kiểm tra kỹ thông tin ghế trước khi thanh toán.";
}

function resolveCtaAndActions({ cardType, cardData, toolLog = [], isEnglish }) {
  const actions = [];
  const suggestions = new Set();

  const pushAction = (label, to, state) => {
    if (!actions.some((a) => a.label === label && a.to === to)) {
      actions.push(state ? { label, to, state } : { label, to });
    }
  };

  if (cardType === "TRIP_OPTIONS" && Array.isArray(cardData) && cardData[0]) {
    const first = cardData[0];
    const parts = String(first.routeName || "")
      .split("-")
      .map((p) => p.trim())
      .filter(Boolean);
    const ticketTo =
      parts.length >= 2
        ? `/ticket?from=${encodeURIComponent(parts[0])}&to=${encodeURIComponent(parts[1])}`
        : "/ticket";
    pushAction(isEnglish ? "Browse all trips" : "Xem tất cả chuyến", ticketTo);
    suggestions.add(
      isEnglish
        ? `Quote 2 seats for schedule ${first.scheduleId}`
        : `Báo giá 2 ghế chuyến ${first.scheduleId}`
    );
    suggestions.add(isEnglish ? "Cancellation policy" : "Chính sách hủy vé");
  }

  for (const entry of toolLog) {
    if (entry.name === ChatToolNames.LOOKUP_TICKET) {
      pushAction(isEnglish ? "Open Check Ticket" : "Mở trang Kiểm tra vé", "/check-ticket");
      suggestions.add(isEnglish ? "Cancellation policy" : "Chính sách hủy vé");
    }
    if (entry.name === ChatToolNames.GET_COMPANIES_AND_STATIONS) {
      if (entry.result?.data?.companies?.length === 1) {
        const comp = entry.result.data.companies[0];
        pushAction(
          isEnglish ? `Operator ${comp.name}` : `Chi tiết nhà xe ${comp.name}`,
          `/companies/${comp.id}`
        );
      } else if (entry.result?.data?.companies?.length) {
        pushAction(isEnglish ? "View Bus Operators" : "Xem thông tin nhà xe", "/information");
      }
      if (entry.result?.data?.stations?.length) {
        pushAction(isEnglish ? "View All Stations" : "Xem tất cả bến xe", "/station");
      }
    }
    if (entry.name === ChatToolNames.GET_ALL_ROUTES && cardType === "NONE") {
      pushAction(isEnglish ? "Search Trips" : "Tìm chuyến xe", "/ticket");
      pushAction(isEnglish ? "All Routes" : "Xem tất cả tuyến đường", "/routes");
    }
  }

  let cta = null;
  if (cardType === "NONE" && actions.length > 0) {
    cta = { label: actions[0].label, url: actions[0].to, state: actions[0].state };
  } else if (cardType === "LOGIN_REQUIRED" && cardData?.checkoutUrl) {
    cta = {
      label: isEnglish ? "Login Now" : "Đăng nhập ngay",
      url: "/login",
    };
  }

  if (suggestions.size === 0) {
    if (isEnglish) {
      suggestions.add("Available routes");
      suggestions.add("Check my ticket");
      suggestions.add("Cancellation policy");
    } else {
      suggestions.add("Các tuyến đường đang có");
      suggestions.add("Danh sách nhà xe");
      suggestions.add("Kiểm tra vé");
    }
  }

  return {
    cta,
    actions: actions.slice(0, 3),
    suggestions: Array.from(suggestions).slice(0, 4),
  };
}

class ChatService {
  constructor({
    rateLimiter,
    sessionManager,
    promptManager,
    toolDispatcher,
    geminiClient,
    stubClient,
  }) {
    this.rateLimiter = rateLimiter;
    this.sessionManager = sessionManager;
    this.promptManager = promptManager;
    this.toolDispatcher = toolDispatcher;
    this.geminiClient = geminiClient;
    this.stubClient = stubClient;
  }

  async handleMessage({ message, sessionId: rawSessionId, ip, authUser }) {
    // Step 1: Input Validation & Session normalization
    const trimmed = typeof message === "string" ? message.trim() : "";
    if (!trimmed) {
      const err = new Error("Vui lòng nhập nội dung câu hỏi.");
      err.statusCode = 400;
      throw err;
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      const err = new Error(
        `Tin nhắn quá dài (tối đa ${MAX_MESSAGE_LENGTH} ký tự).`
      );
      err.statusCode = 400;
      throw err;
    }

    const session = this.sessionManager.getOrCreateSession(rawSessionId);
    const sessionId = session.sessionId;

    // Step 2: Rate Limiter (Sliding Window 20/60s + 30 msgs/session)
    const rateCheck = this.rateLimiter.checkAndConsume(ip, sessionId);
    if (!rateCheck.allowed) {
      const err = new Error(rateCheck.message);
      err.statusCode = 429;
      throw err;
    }

    // Step 3: Language detection
    const isEnglish = isEnglishText(trimmed);

    // Step 4: 4-Layer Guardrails before AI
    const guard = runGuardrails(trimmed, isEnglish);
    if (guard.blocked) {
      this.sessionManager.appendTurn(sessionId, trimmed, guard.reply);
      return {
        sessionId,
        reply: guard.reply,
        text: guard.reply,
        cardType: "NONE",
        cardData: null,
        cta: null,
        actions: [],
        suggestions: isEnglish
          ? ["Available routes", "Check my ticket"]
          : ["Các tuyến đường đang có", "Kiểm tra vé"],
        provider: guard.provider,
        model: "guardrail-engine",
        disclaimer: getDisclaimer(isEnglish),
        isEnglish,
        toolsUsed: [],
      };
    }

    // Step 5: Duplicate Booking Request Protection
    const normMsg = normalizeVi(trimmed);
    const bookingRequested = isBookingIntent(trimmed);
    if (
      bookingRequested &&
      this.sessionManager.isDuplicateBookingMessage(sessionId, normMsg)
    ) {
      const dupReply = isEnglish
        ? "You already requested this booking above. Please click the **Confirm Booking** button on the draft card above to proceed without creating a duplicate."
        : "Bạn vừa tạo yêu cầu giữ ghế tương tự ở phía trên rồi. Vui lòng bấm nút **Xác nhận đặt vé** trên thẻ bản nháp phía trên để tránh đặt trùng nhé!";
      return {
        sessionId,
        reply: dupReply,
        text: dupReply,
        cardType: "NONE",
        cardData: null,
        cta: null,
        actions: [],
        suggestions: isEnglish ? ["Check my ticket"] : ["Kiểm tra vé"],
        provider: "duplicate-protection",
        model: "session-guard",
        disclaimer: getDisclaimer(isEnglish),
        isEnglish,
        toolsUsed: [],
      };
    }

    // Step 6: Build Dynamic System Prompt with MongoDB Ground Truth
    const routesResult = await this.toolDispatcher.dispatch(
      ChatToolNames.GET_ALL_ROUTES,
      {},
      { authUser, isEnglish }
    );
    const systemPrompt = this.promptManager.buildDynamicSystemPrompt({
      authUser,
      routes: routesResult.data?.routes || [],
      locations: routesResult.data?.locations || [],
      isEnglish,
    });

    const history = this.sessionManager.getHistory(sessionId);
    const toolContext = { authUser, isEnglish };

    // Step 7: Dual-Client Execution (Gemini -> Stub -> System Fallback)
    let result = null;
    if (this.geminiClient.isAvailable()) {
      try {
        result = await this.geminiClient.generate({
          systemPrompt,
          history,
          userMessage: trimmed,
          toolDispatcher: this.toolDispatcher,
          toolContext,
        });
      } catch (err) {
        console.warn("[ChatBot] Gemini failed, falling back to stub:", err.message);
      }
    }

    if (!result) {
      try {
        result = await this.stubClient.generate({
          userMessage: trimmed,
          toolDispatcher: this.toolDispatcher,
          toolContext,
        });
      } catch (err) {
        console.error("[ChatBot] Stub failed:", err.message);
        const sysMsg = isEnglish
          ? "Our virtual assistant is temporarily busy. Please try again shortly or call **1900 0152**."
          : "Trợ lý ảo đang bảo trì tạm thời. Bạn vui lòng thử lại sau hoặc gọi tổng đài **1900 0152** nhé!";
        return {
          sessionId,
          reply: sysMsg,
          text: sysMsg,
          cardType: "NONE",
          cardData: null,
          cta: null,
          actions: [],
          suggestions: [],
          provider: "system-fallback",
          model: "none",
          disclaimer: getDisclaimer(isEnglish),
          isEnglish,
          toolsUsed: [],
        };
      }
    }

    // Step 8: Auto-Chaining BOOKING_QUOTE -> BOOKING_DRAFT / LOGIN_REQUIRED when user explicitly asked to book
    if (
      bookingRequested &&
      result.cardType === "BOOKING_QUOTE" &&
      result.cardData?.quoteId
    ) {
      const prepRes = await this.toolDispatcher.dispatch(
        ChatToolNames.PREPARE_BOOKING,
        { quoteId: result.cardData.quoteId },
        toolContext
      );
      result.toolLog = result.toolLog || [];
      result.toolLog.push({
        name: ChatToolNames.PREPARE_BOOKING,
        result: prepRes,
      });
      if (prepRes.success) {
        result.cardType = prepRes.cardType;
        result.cardData = prepRes.cardData;
        if (prepRes.cardType === "BOOKING_DRAFT") {
          result.reply += isEnglish
            ? `\n\n✅ Created booking draft **#${prepRes.cardData.draftId.slice(0, 12)}** (valid for 15 minutes). Click **Confirm Booking** below to hold your seats!`
            : `\n\n✅ Đã tạo bản nháp giữ chỗ (hiệu lực **15 phút**). Bạn bấm **Xác nhận đặt vé** ở thẻ bên dưới để giữ ghế và lấy mã vé nhé!`;
        } else if (prepRes.cardType === "LOGIN_REQUIRED") {
          result.reply += isEnglish
            ? "\n\n🔐 Please log in to confirm your draft in chat, or continue directly on the Seat Selection page."
            : "\n\n🔐 Bạn vui lòng đăng nhập để xác nhận giữ chỗ ngay trong chat, hoặc chuyển sang trang Chọn ghế để đặt trực tiếp nhé!";
        }
      }
    }

    // Step 9: Post-Checks (Bilingual Enforcement & Logged-in History Fix)
    if (isEnglish && /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(result.reply)) {
      try {
        const enStub = await this.stubClient.generate({
          userMessage: trimmed,
          toolDispatcher: this.toolDispatcher,
          toolContext: { ...toolContext, isEnglish: true },
        });
        if (enStub && enStub.reply) {
          result.reply = enStub.reply;
          if (enStub.cardType && enStub.cardType !== "NONE") {
            result.cardType = enStub.cardType;
            result.cardData = enStub.cardData;
          }
        }
      } catch {
        // ignore secondary stub error
      }
    }

    if (
      authUser &&
      (normMsg.includes("lich su") || normMsg.includes("ho so") || normMsg.includes("my booking")) &&
      normalizeVi(result.reply).includes("vui long dang nhap")
    ) {
      result.reply = isEnglish
        ? `You are already signed in as **${authUser.email}**. You can view your profile at [/profile](/profile) or check your tickets at [/check-ticket](/check-ticket).`
        : `Bạn đã đăng nhập bằng tài khoản **${authUser.email}**. Bạn có thể xem hồ sơ tại [Hồ sơ cá nhân](/profile) hoặc tra cứu vé tại [Kiểm tra vé](/check-ticket).`;
    }

    // Step 10: Save session & Resolve CTA/Actions
    this.sessionManager.appendTurn(
      sessionId,
      trimmed,
      result.reply,
      result.cardType === "BOOKING_DRAFT"
        ? {
            bookingDraftMessageNorm: normMsg,
            draftId: result.cardData?.draftId,
          }
        : {}
    );

    const { cta, actions, suggestions } = resolveCtaAndActions({
      cardType: result.cardType || "NONE",
      cardData: result.cardData || null,
      toolLog: result.toolLog || [],
      isEnglish,
    });

    const finalSuggestions =
      Array.isArray(result.suggestions) && result.suggestions.length > 0
        ? result.suggestions
        : suggestions;

    return {
      sessionId,
      reply: result.reply,
      text: result.reply,
      cardType: result.cardType || "NONE",
      cardData: result.cardData || null,
      cta,
      actions,
      suggestions: finalSuggestions,
      provider: result.provider || "gemini",
      model: result.model || "gemini-3.5-flash-lite",
      disclaimer: getDisclaimer(isEnglish),
      isEnglish,
      toolsUsed: (result.toolLog || []).map((t) => t.name),
    };
  }
}

module.exports = {
  ChatService,
  MAX_MESSAGE_LENGTH,
  getDisclaimer,
  resolveCtaAndActions,
};

