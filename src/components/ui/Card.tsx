import React from "react";

export function Card({
  eyebrow,
  title,
  body,
  footer,
  children,
  className = "",
  leadingAccent = false,
}: {
  eyebrow?: React.ReactNode;
  title?: React.ReactNode;
  body?: React.ReactNode;
  footer?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  leadingAccent?: boolean;
}) {
  return (
    <div
      className={`bayan-card ${className}`}
      style={
        leadingAccent
          ? {
              borderInlineStart: "3px solid var(--accent)",
            }
          : undefined
      }
    >
      {eyebrow ? (
        <div className="type-label mb-1" style={{ color: "var(--accent-text)" }}>
          {eyebrow}
        </div>
      ) : null}
      {title ? (
        <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
          {title}
        </h3>
      ) : null}
      {body ? (
        <p className="type-body-s mt-1 mb-0" style={{ color: "var(--muted)" }}>
          {body}
        </p>
      ) : null}
      {children}
      {footer ? (
        <div
          className="mt-4 pt-[14px]"
          style={{ borderTop: "1px solid var(--line)" }}
        >
          {footer}
        </div>
      ) : null}
    </div>
  );
}
