import { BusFront, LoaderCircle, MapPin } from "lucide-react";
import logo from "../assets/img/goviet-logo.webp";
import styles from "../styles/LoadingState.module.css";

type Props = {
  variant?: "page" | "cards" | "rows" | "inline";
  label?: string;
  count?: number;
};
export default function LoadingState({
  variant = "inline",
  label = "Đang tải nội dung…",
  count = 6,
}: Props) {
  if (variant === "page")
    return (
      <main
        className={styles.page}
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <img
          className={styles.logo}
          src={logo}
          alt="GoViet"
          width="180"
          height="60"
        />
        <div className={styles.journey} aria-hidden="true">
          <span className={styles.departure} />
          <span className={styles.road} />
          <BusFront className={styles.bus} size={34} strokeWidth={1.7} />
          <MapPin className={styles.destination} size={23} />
        </div>
        <h1>Hành trình sắp bắt đầu</h1>
        <p>{label}</p>
        <div className={styles.progress} aria-hidden="true">
          <span />
        </div>
      </main>
    );
  return (
    <div
      className={`${styles.loading} ${variant === "inline" ? styles.inline : ""}`}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className={styles.caption}>
        <LoaderCircle className={styles.spinner} size={19} aria-hidden="true" />
        <span>{label}</span>
      </div>
      {variant !== "inline" && (
        <div
          className={variant === "cards" ? styles.cards : styles.rows}
          aria-hidden="true"
        >
          {Array.from({ length: count }, (_, index) => (
            <div
              key={index}
              className={variant === "cards" ? styles.card : styles.row}
            >
              {variant === "cards" && (
                <div className={`${styles.bone} ${styles.image}`} />
              )}
              <div className={styles.lines}>
                <div className={`${styles.bone} ${styles.title}`} />
                <div className={styles.bone} />
                <div className={`${styles.bone} ${styles.short}`} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
