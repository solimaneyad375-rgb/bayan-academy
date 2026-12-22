"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChartIcon,
  ExamIcon,
  HomeIcon,
  UsersIcon,
} from "@/components/ui/Icons";

const links = [
  { href: "/admin", label: "الرئيسية", icon: HomeIcon, exact: true },
  { href: "/admin/candidates", label: "المتقدمون", icon: UsersIcon, exact: false },
  { href: "/admin/exams", label: "الامتحانات", icon: ExamIcon, exact: false },
  { href: "/admin/results", label: "النتائج", icon: BarChartIcon, exact: false },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="قائمة الإدارة"
      style={{
        backgroundColor: "var(--surface)",
        borderBottom: "1px solid var(--line)",
      }}
    >
      <div className="bayan-container flex flex-wrap items-center gap-1.5 py-2">
        {links.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex h-[38px] items-center gap-2 px-3 no-underline transition-colors"
              style={{
                borderRadius: "14px",
                backgroundColor: active ? "var(--brand)" : "transparent",
                color: active ? "var(--brand-ink)" : "var(--ink-2)",
              }}
            >
              <Icon size={18} />
              <span className="type-label">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
