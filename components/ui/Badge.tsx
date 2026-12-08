import type { HTMLAttributes } from "react";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children?: React.ReactNode;
}

export function Badge({ children, className, ...rest }: BadgeProps) {
  const classes = ["badge", className].filter(Boolean).join(" ");
  return (
    <span className={classes} {...rest}>
      {children}
    </span>
  );
}

export default Badge;
