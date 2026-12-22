"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AwardIcon, ExamIcon, HomeIcon, UserIcon } from "./Icons";

const navItems = [
  { href: "/home", label: "الرئيسية", icon: HomeIcon },
  { href: "/exams", label: "الامتحانات", icon: ExamIcon },
  { href: "/certificates", label: "الشهادات", icon: AwardIcon },
  { href: "/account", label: "حسابي", icon: UserIcon },
];

export function BottomNav() {
  const pathname = usePathname();

  // Only show on the four main app sections; hidden inside exam runner, intro, result, and certificate detail
  const showNav =
    pathname === "/home" ||
    pathname === "/exams" ||
    pathname === "/certificates" ||
    pathname === "/account";

  if (!showNav) return null;

  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed inset-x-0 bottom-0 z-40"
      style={{
        backgroundColor: "var(--surface)",
        borderTop: "1px solid var(--line)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      <div className="mx-auto grid h-[64px] max-w-[1120px] grid-cols-4">
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="relative flex flex-col items-center justify-center gap-1 no-underline transition-colors"
              style={{
                color: active ? "var(--brand)" : "var(--muted)",
              }}
            >
              {active ? (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[3px] w-10"
                  style={{
                    backgroundColor: "var(--accent)",
                    borderRadius: "999px",
                  }}
                />
              ) : null}
              <Icon size={22} />
              <span className="type-micro">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
