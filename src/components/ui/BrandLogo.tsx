import React from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
  alt?: string;
}

export function BrandLogo({
  size = 44,
  className = "",
  alt = "شعار أكاديمية بيان",
}: BrandLogoProps) {
  return (
    <img
      src="/images/bayan-logo.png"
      alt={alt}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full object-contain select-none ${className}`}
    />
  );
}
