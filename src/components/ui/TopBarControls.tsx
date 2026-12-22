"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoonIcon, SunIcon } from "./Icons";

export interface TopBarUserInfo {
  fullName: string;
  isAdmin: boolean;
}

const LANDING_LINKS = [
  { href: "/#about", label: "عن الأكاديمية" },
  { href: "/#steps", label: "الخطوات" },
  { href: "/#features", label: "المميزات" },
  { href: "/#certificate", label: "الشهادة" },
  { href: "/#faq", label: "الأسئلة" },
];

export function TopBarClient({
  title,
  subtitle,
  logoHref = "/",
  landing = false,
  user = null,
}: {
  title: string;
  subtitle?: string;
  logoHref?: string;
  landing?: boolean;
  user?: TopBarUserInfo | null;
}) {
  const router = useRouter();
  const [dark, setDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncFromDomOrMedia = () => {
      const hasCookie = /(?:^|; )theme=(light|dark)(?:;|$)/.test(document.cookie);
      if (hasCookie) {
        const attr = document.documentElement.getAttribute("data-theme");
        setDark(attr === "dark");
      } else {
        const prefersDark =
          window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
        const resolved = prefersDark ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", resolved);
        document.documentElement.style.colorScheme = resolved;
        setDark(prefersDark);
      }
    };

    syncFromDomOrMedia();

    const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const onMediaChange = (e: MediaQueryListEvent) => {
      const hasCookie = /(?:^|; )theme=(light|dark)(?:;|$)/.test(document.cookie);
      if (!hasCookie) {
        const next = e.matches ? "dark" : "light";
        document.documentElement.setAttribute("data-theme", next);
        document.documentElement.style.colorScheme = next;
        setDark(e.matches);
      }
    };
    mq?.addEventListener("change", onMediaChange);
    return () => mq?.removeEventListener("change", onMediaChange);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen]);

  function handleToggleTheme() {
    const next = dark ? "light" : "dark";
    setDark(!dark);
    document.documentElement.setAttribute("data-theme", next);
    document.documentElement.style.colorScheme = next;
    document.cookie = `theme=${next}; path=/; max-age=31536000; SameSite=Lax`;
    fetch("/api/theme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: next }),
    }).catch(() => null);
  }

  async function handleLogout() {
    setMenuOpen(false);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/login");
    router.refresh();
  }

  const initial = user?.fullName.trim().charAt(0) || "م";

  return (
    <header
      className="bayan-topbar"
      style={{
        paddingTop: "env(safe-area-inset-top)",
      }}
    >
      <div className="bayan-container flex h-[56px] items-center justify-between gap-2">
        {/* Leading edge: Logo + Name */}
        <Link href={logoHref} className="flex min-w-0 shrink-0 items-center gap-2 no-underline">
          <Image
            src="/logo.png"
            alt="شعار أكاديمية بيان"
            width={34}
            height={34}
            className="h-[34px] w-[34px] shrink-0 object-contain max-[400px]:h-[30px] max-[400px]:w-[30px]"
            style={{ borderRadius: "14px" }}
          />
          <div className="min-w-0">
            <div className="type-t2 truncate max-[400px]:text-[14px]" style={{ color: "var(--ink)" }}>
              {title}
            </div>
            {subtitle ? (
              <div className="type-micro hidden truncate lg:block" style={{ color: "var(--muted)" }}>
                {subtitle}
              </div>
            ) : null}
          </div>
        </Link>

        {/* Center Navigation Links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-5 md:flex"
        >
          {landing
            ? LANDING_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="type-label no-underline transition-colors hover:opacity-80"
                  style={{ color: "var(--ink-2)" }}
                >
                  {item.label}
                </Link>
              ))
            : (
              <>
                <Link
                  href="/#about"
                  className="type-label no-underline transition-colors hover:opacity-80"
                  style={{ color: "var(--ink-2)" }}
                >
                  عن الأكاديمية
                </Link>
                <Link
                  href={user ? "/home" : "/#steps"}
                  className="type-label no-underline transition-colors hover:opacity-80"
                  style={{ color: "var(--ink-2)" }}
                >
                  {user ? "لوحتي" : "الخطوات"}
                </Link>
                <Link
                  href={user ? "/exams" : "/#certificate"}
                  className="type-label no-underline transition-colors hover:opacity-80"
                  style={{ color: "var(--ink-2)" }}
                >
                  {user ? "الامتحانات" : "الشهادة"}
                </Link>
              </>
            )}
        </nav>

        {/* Trailing edge: Signup + Login (or Account) + Theme toggle */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {user ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-label="قائمة الحساب"
                className="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-full font-display text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
                style={{
                  backgroundColor: "var(--brand)",
                  color: "var(--brand-ink)",
                  border: "1px solid transparent",
                }}
              >
                {initial}
              </button>

              {menuOpen ? (
                <div
                  className="absolute left-0 top-[44px] z-50 min-w-[168px] p-1.5"
                  style={{
                    backgroundColor: "var(--surface)",
                    border: "1px solid var(--line)",
                    borderRadius: "14px",
                    boxShadow: "var(--shadow-2)",
                  }}
                >
                  {user.isAdmin ? (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="type-body-s block px-3 py-2 no-underline"
                      style={{ color: "var(--ink)", borderRadius: "14px" }}
                    >
                      لوحة الإدارة
                    </Link>
                  ) : null}
                  <Link
                    href="/home"
                    onClick={() => setMenuOpen(false)}
                    className="type-body-s block px-3 py-2 no-underline"
                    style={{ color: "var(--ink)", borderRadius: "14px" }}
                  >
                    الرئيسية
                  </Link>
                  <Link
                    href="/account"
                    onClick={() => setMenuOpen(false)}
                    className="type-body-s block px-3 py-2 no-underline"
                    style={{ color: "var(--ink)", borderRadius: "14px" }}
                  >
                    حسابي
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="type-body-s block w-full cursor-pointer border-0 bg-transparent px-3 py-2 text-start font-body"
                    style={{ color: "var(--danger)", borderRadius: "14px" }}
                  >
                    تسجيل الخروج
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <Link
                href="/signup"
                className="type-label inline-flex h-[36px] items-center justify-center px-2.5 no-underline transition-colors sm:h-[40px] sm:px-3.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
                style={{
                  borderRadius: "14px",
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-ink)",
                }}
              >
                إنشاء حساب
              </Link>
              <Link
                href="/login"
                className="type-label inline-flex h-[36px] items-center justify-center px-2.5 no-underline transition-colors sm:h-[40px] sm:px-3.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
                style={{
                  borderRadius: "14px",
                  backgroundColor: "var(--surface)",
                  color: "var(--ink)",
                  border: "1px solid var(--line-strong)",
                }}
              >
                تسجيل الدخول
              </Link>
            </>
          )}

          {/* Theme toggle immediately to the left (outside) of account controls */}
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={dark ? "الوضع الداكن" : "الوضع الفاتح"}
            title={dark ? "الوضع الداكن" : "الوضع الفاتح"}
            className="flex h-[36px] w-[36px] shrink-0 cursor-pointer items-center justify-center bg-transparent transition-colors sm:h-[40px] sm:w-[40px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
            style={{
              borderRadius: "14px",
              border: "1px solid var(--line-strong)",
              color: "var(--ink)",
            }}
          >
            {dark ? <MoonIcon size={20} /> : <SunIcon size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
