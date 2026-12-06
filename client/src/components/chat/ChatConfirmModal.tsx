import styles from "../../styles/ChatBot.module.css";

type ChatConfirmModalProps = {
  isOpen: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

function ChatConfirmModal({
  isOpen,
  onCancel,
  onConfirm,
}: ChatConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className={styles.modalBackdrop}
      role="dialog"
      aria-modal="true"
      aria-label="Xác nhận xóa lịch sử trò chuyện"
    >
      <div className={styles.modalCard}>
        <div className={styles.modalTitle}>Làm mới cuộc trò chuyện?</div>
        <p className={styles.modalDesc}>
          Toàn bộ lịch sử trò chuyện hiện tại trong tab này sẽ được xóa để bắt đầu phiên mới.
        </p>
        <div className={styles.modalActions}>
          <button
            type="button"
            className={styles.modalCancelBtn}
            onClick={onCancel}
          >
            Hủy
          </button>
          <button
            type="button"
            className={styles.modalConfirmBtn}
            onClick={onConfirm}
          >
            Xóa & Làm mới
          </button>
        </div>
      </div>
    </div>
  );
}

export default ChatConfirmModal;

