import React from "react";

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "className"> & {
  label: string;
  helper?: string;
  error?: string;
  id: string;
};

export function Field({
  label,
  helper,
  error,
  id,
  disabled,
  dir,
  ...inputProps
}: FieldProps) {
  const hasError = Boolean(error);
  const describedBy = hasError ? `${id}-error` : helper ? `${id}-helper` : undefined;

  return (
    <div className="flex flex-col">
      <label
        htmlFor={id}
        className="type-label mb-[6px]"
        style={{ color: "var(--ink)" }}
      >
        {label}
      </label>
      <input
        id={id}
        dir={dir}
        disabled={disabled}
        aria-invalid={hasError ? "true" : undefined}
        aria-describedby={describedBy}
        className="bayan-field"
        {...inputProps}
      />
      {hasError ? (
        <p
          id={`${id}-error`}
          className="type-label mt-[6px]"
          style={{ color: "var(--danger)" }}
          role="alert"
        >
          {error}
        </p>
      ) : helper ? (
        <p
          id={`${id}-helper`}
          className="type-label mt-[6px]"
          style={{ color: "var(--muted)", fontWeight: 400 }}
        >
          {helper}
        </p>
      ) : null}
    </div>
  );
}
