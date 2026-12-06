import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import {
  clearStoredSession,
  loadStoredSession,
  saveStoredSession,
  sendChatMessage,
} from "../../api/chatbotService";
import type {
  ChatMessageItem,
  ConfirmBookingDraftResponse,
} from "../../types/chat";
import ChatWindow from "./ChatWindow";
import { getTimeAwareWelcomeConfig } from "./chatHelpers";
import styles from "../../styles/ChatBot.module.css";

function nowTime(): string {
  return new Date().toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function createWelcomeMessage(): ChatMessageItem {
  const { welcomeText } = getTimeAwareWelcomeConfig();
  return {
    id: "welcome",
    sender: "bot",
    text: welcomeText,
    timestamp: nowTime(),
    status: "sent",
    actions: [
      { label: "Tìm chuyến xe", to: "/ticket" },
      { label: "Kiểm tra vé", to: "/check-ticket" },
    ],
  };
}

function ChatWidget() {
  const navigate = useNavigate();
  const location = useLocation();
  const initialStored = useRef(loadStoredSession());
  const initialConfig = useRef(getTimeAwareWelcomeConfig());

  const [isOpen, setIsOpen] = useState(false);
  const [hasOpenedOnce, setHasOpenedOnce] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId, setSessionId] = useState<string>(
    () => initialStored.current?.sessionId || ""
  );
  const [messageCount, setMessageCount] = useState<number>(
    () => initialStored.current?.messageCount || 0
  );
  const [disclaimer, setDisclaimer] = useState<string>("");
  const [suggestions, setSuggestions] = useState<string[]>(
    () => initialConfig.current.suggestions
  );
  const [messages, setMessages] = useState<ChatMessageItem[]>(() => {
    if (
      initialStored.current?.messages &&
      initialStored.current.messages.length > 0
    ) {
      return initialStored.current.messages;
    }
    return [createWelcomeMessage()];
  });

  const isProcessingRef = useRef(false);

  useEffect(() => {
    saveStoredSession({ sessionId, messages, messageCount });
  }, [sessionId, messages, messageCount]);

  // Keep admin dashboard clean without customer chat overlay
  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  const handleToggle = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) setHasOpenedOnce(true);
      return next;
    });
  };

  const handleResetConfirmed = () => {
    clearStoredSession();
    const fresh = getTimeAwareWelcomeConfig();
    setSessionId("");
    setMessageCount(0);
    setDisclaimer("");
    setMessages([createWelcomeMessage()]);
    setSuggestions(fresh.suggestions);
  };

  const processMessage = async (
    rawText: string,
    retryTargetId?: string
  ) => {
    const trimmed = rawText.trim();
    if (!trimmed || isProcessingRef.current) return;

    isProcessingRef.current = true;
    const msgId = retryTargetId || `user-${Date.now()}`;

    if (retryTargetId) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === retryTargetId
            ? { ...m, status: "sending", errorMessage: undefined }
            : m
        )
      );
    } else {
      const userMsg: ChatMessageItem = {
        id: msgId,
        sender: "user",
        text: trimmed,
        timestamp: nowTime(),
        status: "sending",
      };
      setMessages((prev) => [...prev, userMsg]);
    }

    setIsTyping(true);

    try {
      const [reply] = await Promise.all([
        sendChatMessage(trimmed, sessionId),
        new Promise((resolve) => setTimeout(resolve, 300)),
      ]);

      if (reply.sessionId) {
        setSessionId(reply.sessionId);
      }
      if (reply.disclaimer) {
        setDisclaimer(reply.disclaimer);
      }

      const botMsg: ChatMessageItem = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text: reply.reply || reply.text,
        timestamp: nowTime(),
        status: "sent",
        cardType: reply.cardType,
        cardData: reply.cardData,
        cta: reply.cta,
        actions: reply.actions,
        disclaimer: reply.disclaimer,
        isEnglish: reply.isEnglish,
      };

      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === msgId ? { ...m, status: "sent" as const } : m
        ),
        botMsg,
      ]);

      if (!retryTargetId) {
        setMessageCount((c) => c + 1);
      }

      if (reply.suggestions && reply.suggestions.length > 0) {
        setSuggestions(reply.suggestions);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error && err.message
          ? err.message
          : "Không thể gửi tin nhắn, vui lòng thử lại.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId
            ? { ...m, status: "error", errorMessage }
            : m
        )
      );
    } finally {
      setIsTyping(false);
      isProcessingRef.current = false;
    }
  };

  const handleRetry = (msg: ChatMessageItem) => {
    void processMessage(msg.text, msg.id);
  };

  const handleNavigate = (to: string, state?: Record<string, unknown>) => {
    navigate(to, state ? { state } : undefined);
    if (window.innerWidth <= 480) {
      setIsOpen(false);
    }
  };

  const handleDraftConfirmed = (
    messageId: string,
    result: ConfirmBookingDraftResponse
  ) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, confirmedBooking: result } : m
      )
    );
  };

  return (
    <div className={styles.container}>
      {isOpen ? (
        <ChatWindow
          messages={messages}
          suggestions={suggestions}
          isTyping={isTyping}
          disclaimer={disclaimer}
          onSend={(text) => processMessage(text)}
          onRetry={handleRetry}
          onResetConfirmed={handleResetConfirmed}
          onClose={handleToggle}
          onNavigate={handleNavigate}
          onDraftConfirmed={handleDraftConfirmed}
        />
      ) : (
        <>
          {!hasOpenedOnce && (
            <div className={styles.fabTooltip}>Hỏi trợ lý đặt vé Vivutoday!</div>
          )}
          <button
            type="button"
            className={styles.fab}
            onClick={handleToggle}
            aria-label="Mở trợ lý ảo Vivutoday"
            title="Trợ lý ảo Vivutoday"
          >
            <MessageCircle size={27} />
            {!hasOpenedOnce && <span className={styles.unreadBadge}>1</span>}
          </button>
        </>
      )}
    </div>
  );
}

export default ChatWidget;
