import React from "react";
import { formatCertificateScore } from "@/lib/score-format";
import Image from "next/image";

export function CertificateSheet({
  candidateName,
  examTitle,
  scorePercentage,
  issuedAt,
  directorName,
  directorTitle,
  partnerName,
  serialNumber,
  verificationCode,
  compact = false,
}: {
  candidateName: string;
  examTitle: string;
  scorePercentage: number;
  issuedAt: Date | string;
  directorName: string;
  directorTitle: string;
  partnerName: string;
  serialNumber: string;
  verificationCode: string;
  compact?: boolean;
}) {
  const dateObj = typeof issuedAt === "string" ? new Date(issuedAt) : issuedAt;
  const formattedDate = new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dateObj);

  return (
    <div
      dir="rtl"
      className="w-full overflow-hidden p-[12px] sm:p-[24px]"
      style={{
        backgroundColor: "var(--bg)",
        borderRadius: "14px",
        boxShadow: "var(--shadow-2)",
      }}
    >
      <div
        className="p-[6px]"
        style={{
          border: "2px solid var(--accent)",
          borderRadius: "14px",
        }}
      >
        <div
          className={`flex flex-col items-center justify-between text-center ${
            compact ? "px-4 py-6" : "px-5 py-8 sm:px-10 sm:py-10"
          }`}
          style={{
            backgroundColor: "var(--surface)",
            border: "1px solid var(--accent)",
            borderRadius: "14px",
          }}
        >
          {/* Logo & Academy Header */}
          <div className="flex flex-col items-center">
            <Image
              src="/logo.png"
              alt="شعار أكاديمية بيان"
              width={compact ? 48 : 80}
              height={compact ? 48 : 80}
              className={compact ? "h-12 w-12 object-contain" : "h-16 w-16 object-contain sm:h-20 sm:w-20"}
            />
            <div
              className="type-t1 mt-2"
              style={{ color: "var(--brand)" }}
            >
              أكاديمية بيان
            </div>
            <div className="type-micro" style={{ color: "var(--muted)" }}>
              لتأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها
            </div>
          </div>

          {/* Candidate Name & Statement */}
          <div className={compact ? "my-5" : "my-7"}>
            <div className="font-cert text-[18px] leading-[28px]" style={{ color: "var(--ink-2)" }}>
              تشهد بأن
            </div>
            <div
              className={compact ? "font-cert text-[28px] leading-[42px]" : "type-cert-name my-1"}
              style={{ color: "var(--ink)" }}
            >
              {candidateName}
            </div>
            <div
              className="mx-auto my-3 h-[2px] w-28"
              style={{ backgroundColor: "var(--accent)" }}
            />
            <p
              className="font-cert mx-auto m-0 max-w-xl text-[17px] leading-[30px]"
              style={{ color: "var(--ink)" }}
            >
              قد أتمّت بنجاح «{examTitle}» بدرجة{" "}
              <span className="tabular-nums font-bold">
                {formatCertificateScore({ scorePercentage, serialNumber })}
              </span>{" "}
              وفق معايير التقييم المعتمدة لدى الأكاديمية.
            </p>
            <div className="type-micro mt-2" style={{ color: "var(--muted)" }}>
              صدر في {formattedDate}
            </div>
          </div>

          {/* Two Signatures & Seal */}
          <div className="grid w-full grid-cols-1 items-center gap-5 sm:grid-cols-3">
            <div className="flex flex-col items-center">
              <div className="mb-2 h-[1px] w-32" style={{ backgroundColor: "var(--line-strong)" }} />
              <div className="type-label" style={{ color: "var(--ink)" }}>
                {directorName}
              </div>
              <div className="type-micro" style={{ color: "var(--muted)" }}>
                {directorTitle}
              </div>
            </div>

            <div className="flex justify-center">
              <div
                className="flex h-[72px] w-[72px] flex-col items-center justify-center text-center"
                style={{
                  borderRadius: "999px",
                  border: "1.5px dashed var(--accent)",
                  backgroundColor: "var(--bg)",
                  color: "var(--accent-text)",
                }}
              >
                <span className="type-micro font-bold">معتمدة</span>
              </div>
            </div>

            <div className="flex flex-col items-center">
              <div className="mb-2 h-[1px] w-32" style={{ backgroundColor: "var(--line-strong)" }} />
              <div className="type-label" style={{ color: "var(--ink)" }}>
                {partnerName}
              </div>
              <div className="type-micro" style={{ color: "var(--muted)" }}>
                الشريك الأكاديمي
              </div>
            </div>
          </div>

          {/* Bottom Verification Code Strip */}
          <div
            className="mt-6 flex w-full flex-wrap items-center justify-between gap-2 pt-3"
            style={{ borderTop: "1px solid var(--line)" }}
          >
            <span className="type-micro" style={{ color: "var(--muted)" }}>
              الرقم التسلسلي:{" "}
              <span className="ltr-inline tabular-nums font-semibold" dir="ltr" style={{ color: "var(--ink)" }}>
                {serialNumber}
              </span>
            </span>
            <span className="type-micro" style={{ color: "var(--muted)" }}>
              رمز التحقّق:{" "}
              <span className="ltr-inline tabular-nums font-semibold" dir="ltr" style={{ color: "var(--ink)" }}>
                {verificationCode}
              </span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
