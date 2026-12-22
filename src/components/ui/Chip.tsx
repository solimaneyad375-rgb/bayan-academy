import React from "react";

export type ChipTone = "ok" | "warn" | "danger" | "gold" | "neutral";

const toneStyles: Record<ChipTone, { backgroundColor: string; color: string; borderColor?: string }> = {
  ok: { backgroundColor: "var(--ok-bg)", color: "var(--ok)" },
  warn: { backgroundColor: "var(--warn-bg)", color: "var(--warn)" },
  danger: { backgroundColor: "var(--danger-bg)", color: "var(--danger)" },
  gold: { backgroundColor: "var(--accent-soft)", color: "var(--accent-ink)" },
  neutral: { backgroundColor: "var(--surface-2)", color: "var(--ink-2)" },
};

export function Chip({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: ChipTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`bayan-chip ${className}`} style={toneStyles[tone]}>
      {children}
    </span>
  );
}
