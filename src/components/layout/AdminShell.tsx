"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutGrid,
  Users,
  FilePenLine,
  FileSpreadsheet,
  Sparkles,
  Settings,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/components/ui/ToastProvider";
import { getInitials, ROLE_LABELS } from "@/lib/format";

type StaffRole = "SUPER_ADMIN" | "EXAMINER" | "COORDINATOR" | "CANDIDATE";

interface AdminShellProps {
  breadcrumb: string;
  title: string;
  actions?: React.ReactNode;
  userName?: string;
  userRoleTitle?: string;
  children: React.ReactNode;
}

const ALL_PRIMARY_NAV = [
  {
    href: "/admin",
    label: "لوحة التحكم",
    icon: LayoutGrid,
    exact: true,
    roles: ["SUPER_ADMIN"],
  },
  {
    href: "/examiner",
    label: "لوحة المصححة",
    icon: LayoutGrid,
    exact: true,
    roles: ["EXAMINER"],
  },
  {
    href: "/coordinator",
    label: "لوحة القبول",
    icon: LayoutGrid,
    exact: true,
    roles: ["COORDINATOR"],
  },
  {
    href: "/admin/candidates",
    label: "المتقدمون",
    icon: Users,
    exact: false,
    roles: ["SUPER_ADMIN", "COORDINATOR"],
  },
  {
    href: "/admin/exams",
    label: "الامتحانات",
    icon: FilePenLine,
    exact: false,
    roles: ["SUPER_ADMIN", "EXAMINER"],
  },
  {
    href: "/admin/results",
    label: "النتائج",
    icon: FileSpreadsheet,
    exact: false,
    roles: ["SUPER_ADMIN", "EXAMINER"],
  },
  {
    href: "/admin/certificates",
    label: "الشهادات",
    icon: Sparkles,
    exact: false,
    roles: ["SUPER_ADMIN", "EXAMINER"],
  },
];

const SETTINGS_NAV = [
  {
    href: "/admin/settings",
    label: "بيانات الأكاديمية",
    icon: Settings,
    roles: ["SUPER_ADMIN"],
  },
  {
    href: "/admin/users",
    label: "المستخدمون والصلاحيات",
    icon: ShieldCheck,
    roles: ["SUPER_ADMIN"],
  },
];

export function AdminShell({
  breadcrumb,
  title,
  actions,
  userName,
  userRoleTitle,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sessionUser, setSessionUser] = useState<{
    fullName: string;
    role: StaffRole;
  } | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("unauthorized") === "1") {
      showToast("ليس لديك صلاحية للوصول إلى الصفحة المطلوبة.", "error");
      sp.delete("unauthorized");
      const cleanUrl = sp.toString() ? `${pathname}?${sp.toString()}` : pathname;
      window.history.replaceState({}, "", cleanUrl);
    }
  }, [pathname, showToast]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!res.ok) return;
        const json = await res.json();
        if (json.user) {
          setSessionUser({
            fullName: json.user.fullName,
            role: json.user.role,
          });
        }
      })
      .catch(() => {});
  }, []);

  const effectiveRole: StaffRole = sessionUser?.role || "SUPER_ADMIN";
  const displayName = userName || sessionUser?.fullName || "إدارة الأكاديمية";
  const displayRoleTitle =
    userRoleTitle ||
    (sessionUser?.role ? ROLE_LABELS[sessionUser.role] : "لوحة الإدارة");

  const homeHref =
    effectiveRole === "EXAMINER"
      ? "/examiner"
      : effectiveRole === "COORDINATOR"
        ? "/coordinator"
        : "/admin";

  const portalSubtitle =
    effectiveRole === "EXAMINER"
      ? "لوحة التصحيح"
      : effectiveRole === "COORDINATOR"
        ? "لوحة القبول"
        : "لوحة الإدارة";

  const primaryNav = ALL_PRIMARY_NAV.filter((item) =>
    item.roles.includes(effectiveRole)
  );
  const settingsNav = SETTINGS_NAV.filter((item) =>
    item.roles.includes(effectiveRole)
  );

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#1A3254] text-white">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <Link href={homeHref} className="flex items-center gap-3">
            <BrandLogo size={42} className="ring-1 ring-[#BA9352]/40" />
            <div>
              <div className="text-[15px] font-bold leading-tight text-white">
                أكاديمية بيان
              </div>
              <div className="text-[11px] text-white/65">{portalSubtitle}</div>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="إغلاق القائمة"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <div className="px-3.5 py-5">
          <ul className="space-y-1.5">
            {primaryNav.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href, item.exact);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
                      active
                        ? "bg-[#314B64] font-semibold text-white shadow-sm"
                        : "font-medium text-white/75 hover:bg-white/8 hover:text-white"
                    }`}
                  >
                    <Icon className="h-[17px] w-[17px] shrink-0 opacity-90" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>

          {settingsNav.length > 0 && (
            <>
              <div className="mt-7 mb-2.5 px-3.5 text-[11px] font-semibold text-white/45">
                الإعدادات
              </div>
              <ul className="space-y-1.5">
                {settingsNav.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href, false);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setDrawerOpen(false)}
                        className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
                          active
                            ? "bg-[#314B64] font-semibold text-white shadow-sm"
                            : "font-medium text-white/75 hover:bg-white/8 hover:text-white"
                        }`}
                      >
                        <Icon className="h-[17px] w-[17px] shrink-0 opacity-90" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>
      </div>

      {/* Bottom Profile Card */}
      <div className="border-t border-white/10 px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#BA9352] text-xs font-bold text-white">
              {getInitials(displayName)}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">
                {displayName}
              </div>
              <div className="truncate text-[11px] text-white/65">
                {displayRoleTitle}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="تسجيل الخروج"
            className="rounded-lg p-2 text-white/65 transition hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3EFE3] lg:flex">
      {/* Desktop Fixed Right Sidebar */}
      <aside className="hidden w-[244px] shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-[260px] shrink-0 shadow-2xl">{sidebarContent}</div>
          <div
            className="flex-1 bg-[#152E47]/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top White Subheader matching Screenshots 6, 7, 8 */}
        <header className="sticky top-0 z-20 border-b border-[#E6E0D2] bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-7">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-xl border border-[#E6E0D2] bg-[#FCFCF4] p-2 text-[#152E47] hover:bg-[#F5F1E5] lg:hidden"
                aria-label="فتح القائمة"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="text-[11.5px] text-[#807B70]">{breadcrumb}</div>
                <h1 className="truncate text-lg font-bold text-[#152E47] sm:text-xl">
                  {title}
                </h1>
              </div>
            </div>

            {actions && (
              <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
            )}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-7">{children}</main>
      </div>
    </div>
  );
}
