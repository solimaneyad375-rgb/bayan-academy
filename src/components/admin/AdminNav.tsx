"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChartIcon,
  ExamIcon,
  HomeIcon,
  LogoutIcon,
  UsersIcon,
} from "@/components/ui/Icons";

const links = [
  { href: "/admin", label: "الرئيسية", icon: HomeIcon, exact: true },
  { href: "/admin/candidates", label: "المتقدمون", icon: UsersIcon, exact: false },
  { href: "/admin/exams", label: "الامتحانات", icon: ExamIcon, exact: false },
  { href: "/admin/results", label: "النتائج", icon: BarChartIcon, exact: false },
];

export function AdminNav({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/login");
    router.refresh();
  }

  return (
    <header
      className="sticky top-0 z-30"
      style={{
        backgroundColor: "var(--surface)",
        borderBottom: "1px solid var(--line)",
      }}
    >
      <div className="bayan-container flex min-h-[56px] flex-wrap items-center justify-between gap-3 py-2">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="flex items-center gap-2.5 no-underline">
            <img
              src="/logo.png"
              alt="أكاديمية بيان"
              width={34}
              height={34}
              className="h-[34px] w-[34px] object-contain"
              style={{ borderRadius: "14px" }}
            />
            <div>
              <div className="type-t2" style={{ color: "var(--ink)" }}>
                إدارة بيان
              </div>
              <div className="type-micro" style={{ color: "var(--muted)" }}>
                {adminName}
              </div>
            </div>
          </Link>
        </div>

        <nav aria-label="قائمة الإدارة" className="flex flex-wrap items-center gap-1.5">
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

          <button
            type="button"
            onClick={handleLogout}
            className="flex h-[38px] cursor-pointer items-center gap-1.5 border-0 px-3 font-body text-[12px] font-semibold"
            style={{
              borderRadius: "14px",
              backgroundColor: "var(--surface-2)",
              color: "var(--danger)",
            }}
          >
            <LogoutIcon size={16} />
            <span>خروج</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
