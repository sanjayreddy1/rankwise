import type { ButtonHTMLAttributes } from "react";

interface PrimaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

export function PrimaryButton({
  loading = false,
  children,
  className,
  disabled,
  type = "submit",
  ...rest
}: PrimaryButtonProps) {
  const busy = loading === true;
  const classes = ["btn", "btn-primary", className].filter(Boolean).join(" ");
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      {...rest}
    >
      {children}
    </button>
  );
}

export default PrimaryButton;
