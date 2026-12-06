import type { ReactNode } from "react";
import { validateCatalogUrl } from "./chatHelpers";
import styles from "../../styles/ChatBot.module.css";

type MarkdownContentProps = {
  text: string;
  onNavigate?: (to: string) => void;
};

function MarkdownContent({ text, onNavigate }: MarkdownContentProps) {
  const tokenRegex =
    /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts = String(text || "").split(tokenRegex);

  const nodes: ReactNode[] = parts.map((part, idx) => {
    if (part.startsWith("[") && part.includes("](") && part.endsWith(")")) {
      const splitIdx = part.indexOf("](");
      const label = part.slice(1, splitIdx);
      const rawUrl = part.slice(splitIdx + 2, -1);
      const safeUrl = validateCatalogUrl(rawUrl);
      if (safeUrl && onNavigate) {
        return (
          <button
            key={idx}
            type="button"
            className={styles.inlineLink}
            onClick={() => onNavigate(safeUrl)}
          >
            {label}
          </button>
        );
      }
      return <span key={idx}>{label}</span>;
    }

    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={idx} className={styles.inlineCode}>
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={idx}>{part.slice(1, -1)}</em>;
    }

    return <span key={idx}>{part}</span>;
  });

  return <>{nodes}</>;
}

export default MarkdownContent;
