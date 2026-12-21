"use client";

import React from "react";
import Link from "next/link";
import { Home, FileEdit, FileBadge2, CircleDot } from "lucide-react";

interface StudentBottomNavProps {
  activeTab: "home" | "exam" | "certificate" | "account";
  examHref?: string;
  certificateHref?: string;
}

export function StudentBottomNav({
  activeTab,
  examHref = "/dashboard?tab=exam",
  certificateHref = "/dashboard?tab=certificate",
}: StudentBottomNavProps) {
  const items = [
    { key: "home", label: "الرئيسية", href: "/dashboard", icon: Home },
    { key: "exam", label: "امتحاني", href: examHref, icon: FileEdit },
    { key: "certificate", label: "شهادتي", href: certificateHref, icon: FileBadge2 },
    { key: "account", label: "حسابي", href: "/dashboard/account", icon: CircleDot },
  ] as const;

  return (
    <nav className="no-print fixed bottom-0 inset-x-0 z-30 border-t border-[#E6E0D2] bg-white/95 backdrop-blur md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] transition ${
                isActive
                  ? "font-bold text-[#152E47]"
                  : "font-medium text-[#8A8478] hover:text-[#152E47]"
              }`}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={isActive ? 2.2 : 1.7} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
