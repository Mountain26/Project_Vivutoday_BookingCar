import type { KeyboardEvent } from "react";
import { useRef, useState } from "react";

type Props = {
  length?: number;
  onComplete: (otp: string) => void;
  onCancel?: () => void;
};

function OTPInput(props: Props) {
  const len = props.length || 6;
  const [values, setValues] = useState<string[]>(Array(len).fill(""));
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  function onlyDigits(s: string): string {
    let out = "";
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch >= "0" && ch <= "9") out += ch;
    }
    return out;
  }

  function handleChange(index: number, v: string) {
    const filtered = onlyDigits(v);
    const ch = filtered.slice(-1);
    const next = [...values];
    next[index] = ch;
    setValues(next);
    if (ch && index < len - 1) {
      const nextInput = inputs.current[index + 1];
      if (nextInput) nextInput.focus();
    }
    const joined = next.join("");
    if (joined.length === len) {
      props.onComplete(joined);
    }
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>, idx: number) {
    if (e.key === "Backspace") {
      if (values[idx] === "" && idx > 0) {
        const prev = inputs.current[idx - 1];
        if (prev) prev.focus();
      }
    }
  }

  return (
    <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
      {values.map((v, i) => (
        <input
          key={i}
          ref={(el) => { inputs.current[i] = el; }}
          value={v}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKey(e, i)}
          style={{
            width: 44,
            height: 44,
            textAlign: "center",
            fontSize: 18,
            borderRadius: 6,
            border: "1px solid #d1d5db",
          }}
          inputMode="numeric"
        />
      ))}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <button
          type="button"
          onClick={() => props.onCancel && props.onCancel()}
          style={{ padding: "8px 12px", borderRadius: 6 }}
        >
          Hủy
        </button>
      </div>
    </div>
  );
}

export default OTPInput;
