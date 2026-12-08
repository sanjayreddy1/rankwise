"use client";

import { useState, type InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/Input";

interface PasswordFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
}

export function PasswordField({ label, error, ...rest }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  return (
    <div style={{ position: "relative", width: "100%" }}>
      <Input
        {...rest}
        type={visible ? "text" : "password"}
        label={label}
        error={error}
        autoComplete={rest.autoComplete ?? "current-password"}
        style={{ paddingRight: 50, ...(rest.style || {}) }}
      />
      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        title={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((v) => !v)}
        style={{
          position: "absolute",
          right: 12,
          top: label ? 34 : 12,
          background: "transparent",
          border: "none",
          cursor: "pointer",
          fontSize: 14,
          color: "var(--fg-muted)",
          padding: 4,
          lineHeight: 1,
        }}
      >
        {visible ? "👁️" : "🔒"}
      </button>
    </div>
  );
}

export default PasswordField;
