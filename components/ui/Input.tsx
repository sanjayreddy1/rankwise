import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string | null;
  label?: string;
}

export function Input({ label, error, className, ...rest }: InputProps) {
  const classes = ["input", error ? "input--error" : "", className]
    .filter(Boolean)
    .join(" ");
  return (
    <>
      {label ? (
        <label className="uppercase-label" htmlFor={rest.id}>
          {label}
        </label>
      ) : null}
      <input className={classes} {...rest} />
      {error ? (
        <p className="input-error-message" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}

export default Input;
