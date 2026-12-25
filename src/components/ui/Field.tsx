"use client";

import React, { useState } from "react";
import { EyeIcon, EyeOffIcon } from "./Icons";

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
  type,
  style,
  ...inputProps
}: FieldProps) {
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword ? (revealed ? "text" : "password") : type;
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

      {isPassword ? (
        <div className="relative">
          <input
            id={id}
            type={resolvedType}
            dir={dir}
            disabled={disabled}
            aria-invalid={hasError ? "true" : undefined}
            aria-describedby={describedBy}
            className="bayan-field"
            style={{
              paddingInlineEnd: "48px",
              ...style,
            }}
            {...inputProps}
          />
          <button
            type="button"
            disabled={disabled}
            aria-label={revealed ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
            aria-pressed={revealed}
            title={revealed ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setRevealed((prev) => !prev)}
            className="absolute top-1/2 flex h-[38px] w-[38px] -translate-y-1/2 cursor-pointer items-center justify-center border-0 bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)] disabled:pointer-events-none disabled:opacity-40"
            style={{
              insetInlineEnd: "6px",
              borderRadius: "14px",
              color: "var(--muted)",
            }}
          >
            {revealed ? <EyeOffIcon size={20} /> : <EyeIcon size={20} />}
          </button>
        </div>
      ) : (
        <input
          id={id}
          type={type}
          dir={dir}
          disabled={disabled}
          aria-invalid={hasError ? "true" : undefined}
          aria-describedby={describedBy}
          className="bayan-field"
          style={style}
          {...inputProps}
        />
      )}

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
