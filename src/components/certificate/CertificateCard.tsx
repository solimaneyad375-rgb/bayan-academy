"use client";

import React from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { formatArabicDate, formatSlashDate } from "@/lib/format";

export interface CertificateData {
  serialNumber: string;
  candidateName: string;
  examTitle: string;
  batchLabel: string;
  scorePercentage: number;
  issuedAt: string | Date;
  issuedByName: string;
  issuedByTitle: string;
  partnerName: string;
  status?: string;
}

interface CertificateCardProps {
  certificate: CertificateData;
  academySubtitle?: string;
  verifyBaseUrl?: string;
  cardRef?: React.RefObject<HTMLDivElement | null>;
}

export function CertificateCard({
  certificate,
  academySubtitle = "أكاديمية بيان لتأهيل معلمات لغير الناطقين باللغة العربية",
  verifyBaseUrl = "verify.bayan-academy.com",
  cardRef,
}: CertificateCardProps) {
  return (
    <div
      ref={cardRef}
      className="rounded-[20px] border border-[#E5DEC9] bg-[#FFFFFF] p-3.5 shadow-[0_6px_28px_rgba(23,53,81,0.06)] sm:p-5"
    >
      {/* Double Gold Border Frame matching Screenshot 5 */}
      <div className="rounded-[14px] border border-[#DFCCA6] bg-[#FEF8EC] p-1.5">
        <div className="rounded-[11px] border border-[#E9DABE] px-5 py-7 text-center sm:px-10 sm:py-9">
          {/* Official Circular Logo */}
          <div className="mx-auto mb-4 flex justify-center">
            <BrandLogo size={108} />
          </div>

          <p className="text-xs font-medium text-[#8B6B32] sm:text-[13px]">
            {academySubtitle}
          </p>

          <p className="mt-2.5 text-sm font-medium text-[#6F6A60]">شهادة إتمام</p>

          <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#152E47] sm:text-[32px]">
            {certificate.candidateName}
          </h2>

          <div className="mx-auto my-4 h-[2px] w-24 rounded-full bg-[#C7A25D]" />

          <p className="mx-auto max-w-md text-sm leading-loose text-[#3B424C] sm:text-[15px]">
            لإتمامها بنجاح {certificate.examTitle}، بدرجة{" "}
            <span className="font-bold text-[#152E47] tabular-nums">
              {Math.round(certificate.scorePercentage)}%
            </span>
            ، وذلك في {formatArabicDate(certificate.issuedAt)}.
          </p>

          {/* Signature + Seal + Date Grid */}
          <div className="mt-8 grid grid-cols-3 items-center gap-3 pt-2">
            {/* Right in RTL: Issue Date */}
            <div className="text-center">
              <div className="mx-auto mb-2 h-px w-20 bg-[#DFCCA6]" />
              <div
                dir="ltr"
                className="text-xs font-bold text-[#152E47] tabular-nums sm:text-sm"
              >
                {formatSlashDate(certificate.issuedAt)}
              </div>
              <div className="mt-0.5 text-[11px] text-[#7A746A]">تاريخ الإصدار</div>
            </div>

            {/* Center: Dashed Circular Gold Seal */}
            <div className="flex justify-center">
              <div className="flex h-[74px] w-[74px] flex-col items-center justify-center rounded-full border border-dashed border-[#BA9352] bg-[#FCF4E3]/70 text-center sm:h-[82px] sm:w-[82px]">
                <span className="text-[10px] leading-none text-[#BA9352]">✦</span>
                <span className="mt-1 text-[11px] font-bold text-[#8B6B32]">
                  معتمدة
                </span>
                <span className="text-[10.5px] font-medium text-[#8B6B32]">بيان</span>
              </div>
            </div>

            {/* Left in RTL: Director Signature */}
            <div className="text-center">
              <div className="mx-auto mb-2 h-px w-20 bg-[#DFCCA6]" />
              <div className="text-xs font-bold text-[#152E47] sm:text-sm">
                {certificate.issuedByName}
              </div>
              <div className="mt-0.5 text-[11px] text-[#7A746A]">
                {certificate.issuedByTitle}
              </div>
            </div>
          </div>

          {/* Bottom Verification Line */}
          <div className="mt-6 border-t border-[#ECE2CC] pt-3.5 text-[11px] leading-relaxed text-[#7A746A]">
            بالتعاون مع{" "}
            <span dir="ltr" className="inline-block font-medium">
              {certificate.partnerName}
            </span>{" "}
            · رقم التحقق{" "}
            <span dir="ltr" className="inline-block font-semibold text-[#152E47] tabular-nums">
              {certificate.serialNumber}
            </span>{" "}
            ·{" "}
            <span dir="ltr" className="inline-block">
              {verifyBaseUrl}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
