"use client";

import React, { useEffect, useRef } from "react";

export interface RealCertificatePreviewProps {
  studentName: string;
  gradeText: string;
  certificateNumber: string;
  maxWidthPx?: number;
}

export function RealCertificatePreview({
  studentName,
  gradeText,
  certificateNumber,
  maxWidthPx = 560,
}: RealCertificatePreviewProps) {
  const nameBoxRef = useRef<HTMLDivElement>(null);
  const nameSpanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    function fitName() {
      const box = nameBoxRef.current;
      const span = nameSpanRef.current;
      if (!box || !span) return;
      const limit = box.clientWidth;
      if (!limit) return;

      let size = 33;
      span.style.fontSize = `calc(${size} / 905 * 100cqw)`;
      while (span.getBoundingClientRect().width > limit && size > 14) {
        size -= 0.5;
        span.style.fontSize = `calc(${size} / 905 * 100cqw)`;
      }
    }

    fitName();
    window.addEventListener("resize", fitName);
    return () => window.removeEventListener("resize", fitName);
  }, [studentName]);

  return (
    <div
      className="mx-auto w-full select-none"
      style={{ maxWidth: `${maxWidthPx}px` }}
      aria-label="معاينة الشهادة الرسمية"
    >
      <div
        dir="ltr"
        className="relative w-full overflow-hidden"
        style={{
          aspectRatio: "905 / 1280",
          containerType: "inline-size",
          backgroundImage: 'url("/certificate-artwork.webp")',
          backgroundSize: "100% 100%",
          backgroundRepeat: "no-repeat",
          backgroundPosition: "center",
          boxShadow: "0 6px 28px rgba(20, 35, 70, .28)",
        }}
      >
        {/* 1. STUDENT NAME (145, 455, 613, 37 on 905x1280) */}
        <div
          ref={nameBoxRef}
          style={{
            position: "absolute",
            left: "calc(145 / 905 * 100%)",
            top: "calc(455 / 1280 * 100%)",
            width: "calc(613 / 905 * 100%)",
            height: "calc(37 / 1280 * 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            whiteSpace: "nowrap",
            lineHeight: 1,
            fontFamily: '"Times New Roman", "Liberation Serif", Times, serif',
            fontStyle: "italic",
            fontWeight: 700,
            color: "#000030",
            letterSpacing: "calc(0.35 / 905 * 100cqw)",
          }}
        >
          <span
            ref={nameSpanRef}
            dir="auto"
            style={{ fontSize: "calc(33 / 905 * 100cqw)" }}
          >
            {studentName}
          </span>
        </div>

        {/* 2. FINAL GRADE (395, 853, 358, 32 on 905x1280) */}
        <div
          style={{
            position: "absolute",
            left: "calc(395 / 905 * 100%)",
            top: "calc(853 / 1280 * 100%)",
            width: "calc(358 / 905 * 100%)",
            height: "calc(32 / 1280 * 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            whiteSpace: "nowrap",
            lineHeight: 1,
            fontFamily: '"Times New Roman", "Liberation Serif", Times, serif',
            fontStyle: "normal",
            fontWeight: 700,
            color: "#e30d0d",
            fontSize: "calc(28 / 905 * 100cqw)",
            letterSpacing: "calc(0.3 / 905 * 100cqw)",
          }}
        >
          <span>{gradeText}</span>
        </div>

        {/* 3. CERTIFICATE NUMBER MASK (467, 1221, 182, 24 on 905x1280) */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            left: "calc(467 / 905 * 100%)",
            top: "calc(1221 / 1280 * 100%)",
            width: "calc(182 / 905 * 100%)",
            height: "calc(24 / 1280 * 100%)",
            background:
              "linear-gradient(to right, rgb(250,250,252) 0%, rgb(248,249,252) 50%, rgb(244,247,252) 100%)",
          }}
        />

        {/* 4. CERTIFICATE NUMBER (471, 1217, 250, 40 on 905x1280) */}
        <div
          style={{
            position: "absolute",
            left: "calc(471 / 905 * 100%)",
            top: "calc(1217 / 1280 * 100%)",
            width: "calc(250 / 905 * 100%)",
            height: "calc(40 / 1280 * 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-start",
            whiteSpace: "nowrap",
            lineHeight: 1,
            fontFamily: '"Times New Roman", "Liberation Serif", Times, serif',
            fontStyle: "italic",
            fontWeight: 700,
            color: "#000030",
            fontSize: "calc(26 / 905 * 100cqw)",
            letterSpacing: "calc(-0.15 / 905 * 100cqw)",
          }}
        >
          <span>{certificateNumber}</span>
        </div>
      </div>
    </div>
  );
}
