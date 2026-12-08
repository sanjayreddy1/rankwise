import type { SelectHTMLAttributes, ReactNode } from "react";

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
}

export function SelectField({ label, children, ...rest }: SelectFieldProps) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label className="uppercase-label" htmlFor={rest.id}>
        {label}
      </label>
      <select
        className="input"
        style={{ marginTop: 8, cursor: "pointer" }}
        {...rest}
      >
        {children as ReactNode}
      </select>
    </div>
  );
}

export default SelectField;
