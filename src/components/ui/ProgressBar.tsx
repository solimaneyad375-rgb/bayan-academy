import React from "react";

export function ProgressBar({ value, max = 100 }: { value: number; max?: number }) {
  const safeMax = max <= 0 ? 100 : max;
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-[6px] w-full overflow-hidden"
      style={{
        backgroundColor: "var(--surface-3)",
        borderRadius: "999px",
      }}
    >
      <div
        className="h-full transition-[width] duration-300"
        style={{
          width: `${pct}%`,
          backgroundColor: "var(--brand)",
          borderRadius: "999px",
        }}
      />
    </div>
  );
}
