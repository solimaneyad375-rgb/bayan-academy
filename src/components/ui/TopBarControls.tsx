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
  const [condensed, setCondensed] = useState(false);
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

  // Section 13.3: Landing bar condenses once on first scroll and stays condensed
  useEffect(() => {
    if (!landing) return;
    const rafCheck = window.requestAnimationFrame(() => {
      if (window.scrollY > 12) {
        setCondensed(true);
      }
    });
    const onScroll = () => {
      if (window.scrollY > 12) {
        setCondensed(true);
        window.removeEventListener("scroll", onScroll);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafCheck);
      window.removeEventListener("scroll", onScroll);
    };
  }, [landing]);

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

  const onDarkHeroHeader = landing && !condensed;
  const initial = user?.fullName.trim().charAt(0) || "م";

  return (
    <header
      className={`bayan-topbar ${condensed ? "bayan-topbar-condensed" : ""}`}
      style={{
        paddingTop: "env(safe-area-inset-top)",
        backgroundColor: onDarkHeroHeader ? "var(--hero)" : "var(--bg)",
        borderBottom: condensed
          ? undefined
          : `1px solid ${onDarkHeroHeader ? "var(--panel-line)" : "var(--line)"}`,
      }}
    >
      <div
        className={`mx-auto flex w-full max-w-[1120px] items-center justify-between gap-2 px-[20px] ${
          condensed ? "h-[64px]" : "h-[56px]"
        }`}
      >
        {/* Leading edge: Logo + Name */}
        <Link href={logoHref} className="flex min-w-0 items-center gap-2.5 no-underline">
          <Image
            src="/logo.png"
            alt="شعار أكاديمية بيان"
            width={34}
            height={34}
            className="h-[34px] w-[34px] shrink-0 object-contain max-[380px]:h-[30px] max-[380px]:w-[30px]"
            style={{ borderRadius: "14px" }}
          />
          <div className="min-w-0">
            <div
              className="type-t2 truncate"
              style={{ color: onDarkHeroHeader ? "var(--hero-ink)" : "var(--ink)" }}
            >
              {title}
            </div>
            {subtitle ? (
              <div
                className="type-micro truncate max-[400px]:hidden"
                style={{ color: onDarkHeroHeader ? "var(--hero-soft)" : "var(--muted)" }}
              >
                {subtitle}
              </div>
            ) : null}
          </div>
        </Link>

        {/* Trailing edge: Account control + Theme toggle side by side */}
        <div className="flex shrink-0 items-center gap-2">
          {user ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-label="قائمة الحساب"
                className="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-full font-display text-[15px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
                style={{
                  backgroundColor: onDarkHeroHeader ? "var(--accent)" : "var(--brand)",
                  color: onDarkHeroHeader ? "var(--accent-ink)" : "var(--brand-ink)",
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
            <Link
              href="/login"
              className="type-label inline-flex h-[40px] items-center justify-center px-3.5 no-underline transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
              style={{
                borderRadius: "14px",
                backgroundColor: onDarkHeroHeader ? "transparent" : "var(--surface)",
                color: onDarkHeroHeader ? "var(--hero-ink)" : "var(--ink)",
                border: `1px solid ${onDarkHeroHeader ? "var(--panel-line)" : "var(--line-strong)"}`,
              }}
            >
              تسجيل الدخول
            </Link>
          )}

          {/* Theme toggle immediately to the left (outside) of account control */}
          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={dark ? "الوضع الداكن" : "الوضع الفاتح"}
            title={dark ? "الوضع الداكن" : "الوضع الفاتح"}
            className="flex h-[40px] w-[40px] shrink-0 cursor-pointer items-center justify-center bg-transparent transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--focus)]"
            style={{
              borderRadius: "14px",
              border: `1px solid ${onDarkHeroHeader ? "var(--panel-line)" : "var(--line-strong)"}`,
              color: onDarkHeroHeader ? "var(--hero-ink)" : "var(--ink)",
            }}
          >
            {dark ? <MoonIcon size={20} /> : <SunIcon size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
