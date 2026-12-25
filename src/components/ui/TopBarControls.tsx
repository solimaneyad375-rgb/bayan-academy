"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MenuIcon, MoonIcon, SunIcon } from "./Icons";

export interface TopBarUserInfo {
  fullName: string;
  isAdmin: boolean;
}

const PUBLIC_LINKS = [
  { href: "/about", label: "عن الأكاديمية" },
  { href: "/steps", label: "الخطوات" },
  { href: "/features", label: "المميزات" },
  { href: "/certificate", label: "الشهادة" },
  { href: "/faq", label: "الأسئلة" },
];

export function TopBarClient({
  title,
  subtitle,
  logoHref = "/",
  landing = false,
  publicNav = false,
  user = null,
}: {
  title: string;
  subtitle?: string;
  logoHref?: string;
  landing?: boolean;
  publicNav?: boolean;
  user?: TopBarUserInfo | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [dark, setDark] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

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
    if (!menuOpen && !mobileNavOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileNavOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [menuOpen, mobileNavOpen]);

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
  const showPublicLinks = publicNav || landing || !user;

  return (
    <header
      ref={headerRef}
      className="bayan-topbar"
      style={{
        paddingTop: "env(safe-area-inset-top)",
      }}
    >
      <div className="bayan-container flex h-[56px] items-center justify-between gap-2">
        {/* Leading edge: Logo + Name */}
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          {showPublicLinks ? (
            <button
              type="button"
              onClick={() => setMobileNavOpen((o) => !o)}
              aria-expanded={mobileNavOpen}
              aria-label="تصفح أقسام المنصة"
              className="flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center bg-transparent md:hidden focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
              style={{
                borderRadius: "14px",
                border: "1px solid var(--line-strong)",
                color: "var(--ink)",
              }}
            >
              <MenuIcon size={18} />
            </button>
          ) : null}

          <Link href={logoHref} className="flex min-w-0 shrink-0 items-center gap-2 no-underline">
            <Image
              src="/logo.webp"
              alt="شعار أكاديمية بيان"
              width={34}
              height={34}
              className="h-[34px] w-[34px] shrink-0 object-contain max-[400px]:h-[30px] max-[400px]:w-[30px]"
              style={{ borderRadius: "14px" }}
            />
            <div className="min-w-0">
              <div className="type-t2 truncate max-[400px]:text-[13px]" style={{ color: "var(--ink)" }}>
                {title}
              </div>
              {subtitle ? (
                <div className="type-micro hidden truncate lg:block" style={{ color: "var(--muted)" }}>
                  {subtitle}
                </div>
              ) : null}
            </div>
          </Link>
        </div>

        {/* Center Navigation Links (Desktop) */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden items-center gap-5 md:flex"
        >
          {showPublicLinks ? (
            <>
              {PUBLIC_LINKS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="type-label no-underline transition-colors hover:opacity-80"
                    style={{
                      color: active ? "var(--brand)" : "var(--ink-2)",
                      fontWeight: active ? 700 : 600,
                    }}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                href="/admin"
                className="type-label no-underline transition-colors hover:opacity-80"
                style={{ color: "var(--muted)" }}
              >
                الإدارة
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/about"
                className="type-label no-underline transition-colors hover:opacity-80"
                style={{ color: "var(--ink-2)" }}
              >
                عن الأكاديمية
              </Link>
              <Link
                href="/home"
                className="type-label no-underline transition-colors hover:opacity-80"
                style={{ color: "var(--ink-2)" }}
              >
                لوحتي
              </Link>
              <Link
                href="/exams"
                className="type-label no-underline transition-colors hover:opacity-80"
                style={{ color: "var(--ink-2)" }}
              >
                الامتحانات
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
                className="type-label inline-flex h-[34px] items-center justify-center px-2 no-underline transition-colors max-[400px]:text-[11px] sm:h-[40px] sm:px-3.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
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
                className="type-label inline-flex h-[34px] items-center justify-center px-2 no-underline transition-colors max-[400px]:text-[11px] sm:h-[40px] sm:px-3.5 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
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
            className="flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center bg-transparent transition-colors sm:h-[40px] sm:w-[40px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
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

      {/* Mobile Navigation Drawer */}
      {showPublicLinks && mobileNavOpen ? (
        <nav
          aria-label="التنقل على الجوال"
          className="md:hidden"
          style={{
            backgroundColor: "var(--surface)",
            borderTop: "1px solid var(--line)",
            borderBottom: "1px solid var(--line)",
            boxShadow: "var(--shadow-1)",
          }}
        >
          <div className="bayan-container flex flex-col gap-1 py-2">
            <Link
              href="/"
              onClick={() => setMobileNavOpen(false)}
              className="type-body-s px-3 py-2 no-underline"
              style={{
                color: pathname === "/" ? "var(--brand)" : "var(--ink)",
                fontWeight: pathname === "/" ? 700 : 500,
                borderRadius: "14px",
              }}
            >
              الرئيسية
            </Link>
            {PUBLIC_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="type-body-s px-3 py-2 no-underline"
                  style={{
                    color: active ? "var(--brand)" : "var(--ink)",
                    fontWeight: active ? 700 : 500,
                    backgroundColor: active ? "var(--surface-2)" : "transparent",
                    borderRadius: "14px",
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/admin"
              onClick={() => setMobileNavOpen(false)}
              className="type-body-s px-3 py-2 no-underline"
              style={{
                color: "var(--muted)",
                fontWeight: 500,
                borderRadius: "14px",
              }}
            >
              الإدارة
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
