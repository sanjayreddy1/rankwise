import type { ButtonHTMLAttributes } from "react";

interface SecondaryButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
}

export function SecondaryButton({
  children,
  className,
  type = "button",
  ...rest
}: SecondaryButtonProps) {
  const classes = ["btn", "btn-secondary", className].filter(Boolean).join(" ");
  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}

export default SecondaryButton;
