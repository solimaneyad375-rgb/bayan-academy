import React from "react";
import { Button } from "./Button";

export function Empty({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}) {
  return (
    <div
      className="bayan-card flex flex-col items-center justify-center py-10 text-center"
      style={{ borderStyle: "dashed" }}
    >
      <div
        className="mb-3 flex h-[48px] w-[48px] items-center justify-center"
        style={{ color: "var(--muted)" }}
      >
        {icon}
      </div>
      <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
        {title}
      </h3>
      <p className="type-body-s mt-1 mb-0 max-w-sm" style={{ color: "var(--muted)" }}>
        {description}
      </p>
      {actionLabel && actionHref ? (
        <div className="mt-5">
          <Button variant="secondary" href={actionHref}>
            {actionLabel}
          </Button>
        </div>
      ) : actionLabel && onAction ? (
        <div className="mt-5">
          <Button variant="secondary" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
