import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Send } from "lucide-react";
import styles from "../../styles/ChatBot.module.css";

type ChatInputProps = {
  disabled: boolean;
  onSend: (text: string) => Promise<void> | void;
  autoFocusTrigger?: boolean;
};

const MAX_LENGTH = 1000;
const DEBOUNCE_MS = 300;

function ChatInput({ disabled, onSend, autoFocusTrigger }: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isSubmittingRef = useRef(false);
  const lastSubmitAtRef = useRef(0);

  useEffect(() => {
    if (autoFocusTrigger) {
      textareaRef.current?.focus();
    }
  }, [autoFocusTrigger]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [value]);

  const triggerSend = async () => {
    const trimmed = value.trim();
    const now = Date.now();
    if (
      !trimmed ||
      disabled ||
      isSubmittingRef.current ||
      now - lastSubmitAtRef.current < DEBOUNCE_MS
    ) {
      return;
    }

    isSubmittingRef.current = true;
    lastSubmitAtRef.current = now;
    setValue("");
    try {
      await onSend(trimmed);
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void triggerSend();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Prevent premature submit while composing Vietnamese Telex/VNI IME characters
    if (e.nativeEvent?.isComposing || e.keyCode === 229) {
      return;
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void triggerSend();
    }
  };

  return (
    <form className={styles.inputForm} onSubmit={handleSubmit}>
      <textarea
        ref={textareaRef}
        rows={1}
        className={styles.textarea}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Hỏi tuyến xe, giá vé, báo giá, mã đơn..."
        maxLength={MAX_LENGTH}
        disabled={disabled}
      />
      <button
        type="submit"
        className={styles.sendBtn}
        disabled={!value.trim() || disabled}
        aria-label="Gửi tin nhắn"
      >
        <Send size={17} />
      </button>
    </form>
  );
}

export default ChatInput;

