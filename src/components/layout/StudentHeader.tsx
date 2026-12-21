"use client";

import React from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";

interface StudentHeaderProps {
  rightLinkText?: string;
  rightLinkHref?: string;
  onActionClick?: () => void;
  academyName?: string;
  academySubtitle?: string;
  showNavPills?: boolean;
  activeTab?: "home" | "exam" | "certificate" | "account";
  examHref?: string;
  certificateHref?: string;
}

export function StudentHeader({
  rightLinkText = "الدعم",
  rightLinkHref,
  onActionClick,
  academyName = "أكاديمية بيان",
  academySubtitle = "لتأهيل معلمات لغير الناطقين باللغة العربية",
  showNavPills = false,
  activeTab,
  examHref = "/dashboard",
  certificateHref = "/dashboard",
}: StudentHeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#EAE4D6] bg-white">
      <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Right side in RTL: Official Logo + Academy Name */}
        <Link href="/" className="flex items-center gap-3 min-w-0">
          <BrandLogo size={42} />
          <div className="min-w-0">
            <div className="truncate text-[15px] font-bold leading-tight text-[#152E47]">
              {academyName}
            </div>
            <div className="truncate text-[11.5px] font-normal text-[#767268]">
              {academySubtitle}
            </div>
          </div>
        </Link>

        {/* Optional desktop nav links */}
        {showNavPills && (
          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/dashboard"
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === "home"
                  ? "bg-[#F5F1E5] font-semibold text-[#152E47]"
                  : "text-[#767268] hover:text-[#152E47]"
              }`}
            >
              الرئيسية
            </Link>
            <Link
              href={examHref}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === "exam"
                  ? "bg-[#F5F1E5] font-semibold text-[#152E47]"
                  : "text-[#767268] hover:text-[#152E47]"
              }`}
            >
              امتحاني
            </Link>
            <Link
              href={certificateHref}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === "certificate"
                  ? "bg-[#F5F1E5] font-semibold text-[#152E47]"
                  : "text-[#767268] hover:text-[#152E47]"
              }`}
            >
              شهادتي
            </Link>
            <Link
              href="/dashboard/account"
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                activeTab === "account"
                  ? "bg-[#F5F1E5] font-semibold text-[#152E47]"
                  : "text-[#767268] hover:text-[#152E47]"
              }`}
            >
              حسابي
            </Link>
          </nav>
        )}

        {/* Left side in RTL: Action / Label */}
        <div className="flex items-center gap-3 shrink-0">
          {onActionClick ? (
            <button
              type="button"
              onClick={onActionClick}
              className="text-sm font-medium text-[#767268] transition hover:text-[#152E47]"
            >
              {rightLinkText}
            </button>
          ) : rightLinkHref ? (
            <Link
              href={rightLinkHref}
              className="text-sm font-medium text-[#767268] transition hover:text-[#152E47]"
            >
              {rightLinkText}
            </Link>
          ) : (
            <span className="text-sm font-medium text-[#767268]">{rightLinkText}</span>
          )}
        </div>
      </div>
    </header>
  );
}
