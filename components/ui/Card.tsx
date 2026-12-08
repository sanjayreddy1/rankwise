import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  highlight?: boolean;
  elevated?: boolean;
  interactive?: boolean;
  children?: ReactNode;
}

export function Card({
  highlight = false,
  elevated = false,
  interactive = false,
  children,
  className,
  ...rest
}: CardProps) {
  const classes = [
    "card",
    highlight ? "card--highlight" : "",
    elevated ? "card--elevated" : "",
    interactive ? "card--interactive" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} {...rest}>
      {children}
    </div>
  );
}

export default Card;
