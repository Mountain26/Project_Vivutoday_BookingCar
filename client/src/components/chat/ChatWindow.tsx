import { useEffect, useRef, useState } from "react";
import { Bot, RotateCcw, X } from "lucide-react";
import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import ChatLoading from "./ChatLoading";
import ChatConfirmModal from "./ChatConfirmModal";
import type {
  ChatMessageItem,
  ConfirmBookingDraftResponse,
} from "../../types/chat";
import { getTimeAwareHeaderSubtitle } from "./chatHelpers";
import styles from "../../styles/ChatBot.module.css";

type ChatWindowProps = {
  messages: ChatMessageItem[];
  suggestions: string[];
  isTyping: boolean;
  disclaimer?: string;
  onSend: (text: string) => Promise<void> | void;
  onRetry: (message: ChatMessageItem) => void;
  onResetConfirmed: () => void;
  onClose: () => void;
  onNavigate: (to: string, state?: Record<string, unknown>) => void;
  onDraftConfirmed: (
    messageId: string,
    result: ConfirmBookingDraftResponse
  ) => void;
};

function ChatWindow({
  messages,
  suggestions,
  isTyping,
  disclaimer,
  onSend,
  onRetry,
  onResetConfirmed,
  onClose,
  onNavigate,
  onDraftConfirmed,
}: ChatWindowProps) {
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  return (
    <div
      className={styles.chatWindow}
      role="dialog"
      aria-label="Trợ lý ảo Vivutoday"
    >
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <div className={styles.avatar}>
            <Bot size={22} />
          </div>
          <div>
            <div className={styles.headerTitle}>Trợ lý ảo Vivutoday</div>
            <div className={styles.headerStatus}>
              <span className={styles.statusDot} />
              <span>{getTimeAwareHeaderSubtitle()}</span>
            </div>
          </div>
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={() => setShowConfirmReset(true)}
            title="Làm mới cuộc trò chuyện"
            aria-label="Làm mới cuộc trò chuyện"
          >
            <RotateCcw size={16} />
          </button>
          <button
            type="button"
            className={styles.iconBtn}
            onClick={onClose}
            title="Đóng chat"
            aria-label="Đóng chat"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      <div className={styles.messages}>
        {messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            message={msg}
            onNavigate={onNavigate}
            onQuickPrompt={(q) => void onSend(q)}
            onRetry={onRetry}
            onDraftConfirmed={onDraftConfirmed}
          />
        ))}
        {isTyping && <ChatLoading />}
        <div ref={endRef} />
      </div>

      {suggestions.length > 0 && (
        <div className={styles.suggestionsBar}>
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              className={styles.suggestionChip}
              onClick={() => void onSend(item)}
              disabled={isTyping}
            >
              {item}
            </button>
          ))}
        </div>
      )}

      <ChatInput disabled={isTyping} onSend={onSend} autoFocusTrigger />

      <div className={styles.disclaimer}>
        {disclaimer ||
          "Thông tin dựa trên dữ liệu trực tiếp của Vivutoday. Vui lòng kiểm tra kỹ trước khi thanh toán."}
      </div>

      <ChatConfirmModal
        isOpen={showConfirmReset}
        onCancel={() => setShowConfirmReset(false)}
        onConfirm={() => {
          setShowConfirmReset(false);
          onResetConfirmed();
        }}
      />
    </div>
  );
}

export default ChatWindow;
