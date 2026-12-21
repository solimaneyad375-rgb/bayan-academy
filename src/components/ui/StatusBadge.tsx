import React from "react";

export type BadgeTone = "success" | "warning" | "neutral" | "danger" | "gold" | "navy";

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: "bg-[#EAF4EE] text-[#236B48] border-[#D3E8DB]",
  warning: "bg-[#FBF4E4] text-[#8B6721] border-[#EFE0BC]",
  neutral: "bg-[#F2F0E8] text-[#4A4E48] border-[#E3DFD3]",
  danger: "bg-[#FCECEC] text-[#A93838] border-[#F4D3D3]",
  gold: "bg-[#F7EFE0] text-[#8D692B] border-[#E5D3B0]",
  navy: "bg-[#EAF0F5] text-[#173551] border-[#CFDCE7]",
};

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  icon?: React.ReactNode;
  className?: string;
}

export function StatusBadge({
  label,
  tone = "neutral",
  icon,
  className = "",
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
}
