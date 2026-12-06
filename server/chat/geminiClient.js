const { GEMINI_TOOL_DECLARATIONS } = require("./tools");

const DEFAULT_TIMEOUT_MS = 20_000;
const MAX_TOOL_TURNS = 3;

function maskApiKey(text) {
  return String(text || "").replace(/key=[^&\s"']+/gi, "key=***");
}

class GeminiClient {
  constructor(options = {}) {
    this.apiKey = options.apiKey;
    this.model = options.model;
    this.timeoutMs = options.timeoutMs;
    this.maxToolTurns = options.maxToolTurns ?? MAX_TOOL_TURNS;
  }

  getApiKey() {
    const raw =
      this.apiKey !== undefined ? this.apiKey : process.env.GEMINI_API_KEY;
    const trimmed = typeof raw === "string" ? raw.trim() : "";
    if (!trimmed || trimmed.startsWith("your_")) return "";
    return trimmed;
  }

  getModel() {
    const raw =
      this.model !== undefined ? this.model : process.env.GEMINI_MODEL;
    return (typeof raw === "string" && raw.trim()) || "gemini-3.5-flash-lite";
  }

  getTimeoutMs() {
    const raw =
      this.timeoutMs !== undefined
        ? this.timeoutMs
        : Number(process.env.GEMINI_TIMEOUT_MS || DEFAULT_TIMEOUT_MS);
    return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_TIMEOUT_MS;
  }

  isAvailable() {
    return Boolean(this.getApiKey());
  }

  async generate({
    systemPrompt,
    history = [],
    userMessage,
    toolDispatcher,
    toolContext = {},
  }) {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error("Gemini API key is not configured.");
    }

    const model = this.getModel();
    const timeoutMs = this.getTimeoutMs();
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const contents = [];
    for (const item of history) {
      if (!item || typeof item.text !== "string" || !item.text.trim()) continue;
      contents.push({
        role: item.role === "model" || item.sender === "bot" ? "model" : "user",
        parts: [{ text: item.text.trim().slice(0, 1000) }],
      });
    }
    contents.push({
      role: "user",
      parts: [{ text: userMessage }],
    });

    const toolLog = [];
    let lastCardType = "NONE";
    let lastCardData = null;

    for (let turn = 0; turn < this.maxToolTurns; turn += 1) {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents,
          tools: GEMINI_TOOL_DECLARATIONS,
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 2048,
          },
        }),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        const safeMsg = maskApiKey(
          `Gemini HTTP ${res.status}: ${errBody.slice(0, 300)}`
        );
        throw new Error(safeMsg);
      }

      const json = await res.json();
      const candidateContent = json?.candidates?.[0]?.content;
      const parts = Array.isArray(candidateContent?.parts)
        ? candidateContent.parts
        : [];

      const functionCalls = parts.filter((p) => p && p.functionCall);
      if (functionCalls.length === 0) {
        const reply = parts
          .map((p) => p.text)
          .filter(Boolean)
          .join("\n")
          .trim();
        if (!reply) {
          throw new Error("Gemini returned an empty response.");
        }

        return {
          reply,
          cardType: lastCardType,
          cardData: lastCardData,
          provider: "gemini",
          model,
          toolLog,
        };
      }

      // Preserve exact model parts (including thought_signature if present)
      contents.push({
        role: "model",
        parts,
      });

      const responseParts = [];
      for (const fcPart of functionCalls) {
        const { name, args } = fcPart.functionCall;
        const toolResult = await toolDispatcher.dispatch(
          name,
          args,
          toolContext
        );

        toolLog.push({ name, args, result: toolResult });
        if (toolResult.cardType && toolResult.cardType !== "NONE") {
          lastCardType = toolResult.cardType;
          lastCardData = toolResult.cardData;
        }

        responseParts.push({
          functionResponse: {
            name,
            response: {
              name,
              content: toolResult,
            },
          },
        });
      }

      contents.push({
        role: "user",
        parts: responseParts,
      });
    }

    throw new Error("Exceeded maximum Gemini tool call turns.");
  }
}

module.exports = {
  GeminiClient,
  maskApiKey,
  DEFAULT_TIMEOUT_MS,
  MAX_TOOL_TURNS,
};

