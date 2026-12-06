import styles from "../../styles/ChatBot.module.css";

function ChatLoading() {
  return (
    <div className={`${styles.messageRow} ${styles.botRow}`}>
      <div
        className={`${styles.bubble} ${styles.botBubble} ${styles.typing}`}
        aria-label="Trợ lý đang trả lời"
      >
        <span className={styles.typingDot} />
        <span className={styles.typingDot} />
        <span className={styles.typingDot} />
      </div>
    </div>
  );
}

export default ChatLoading;

