"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Card } from "@/components/ui/Card";
import { LogoutIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";

type ThemeOption = "light" | "dark" | "system";

function syncDocumentTheme(mode: ThemeOption) {
  const root = document.documentElement;
  if (mode === "system") {
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const resolved = prefersDark ? "dark" : "light";
    root.setAttribute("data-theme", resolved);
    root.style.colorScheme = resolved;
  } else {
    root.setAttribute("data-theme", mode);
    root.style.colorScheme = mode;
  }
}

export function AccountControls({
  initialTheme,
}: {
  initialTheme: ThemeOption;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [theme, setTheme] = useState<ThemeOption>(initialTheme);
  const userChangedThemeRef = useRef(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!userChangedThemeRef.current) return;
    syncDocumentTheme(theme);
  }, [theme]);

  async function handleThemeSelect(nextTheme: ThemeOption) {
    userChangedThemeRef.current = true;
    setTheme(nextTheme);

    const res = await fetch("/api/theme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme: nextTheme }),
    }).catch(() => null);

    if (res?.ok) {
      toast("تم تحديث المظهر");
      router.refresh();
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingPw(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "تعذر تغيير كلمة السر", "danger");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      toast(data.message || "تم تغيير كلمة السر بنجاح");
    } catch {
      toast("تعذر الاتصال بالخادم", "danger");
    } finally {
      setSavingPw(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);
    router.push("/login");
    router.refresh();
  }

  const themeOptions: Array<{ value: ThemeOption; label: string }> = [
    { value: "light", label: "فاتح" },
    { value: "dark", label: "داكن" },
    { value: "system", label: "حسب النظام" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Card title="المظهر" body="اختاري المظهر المناسب للقراءة والامتحان.">
        <div
          className="mt-4 grid grid-cols-3 gap-2 p-1.5"
          style={{
            backgroundColor: "var(--surface-2)",
            borderRadius: "14px",
          }}
        >
          {themeOptions.map((opt) => {
            const active = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => handleThemeSelect(opt.value)}
                className="h-[42px] cursor-pointer border-0 font-body text-[13px] font-semibold transition-colors"
                style={{
                  borderRadius: "14px",
                  backgroundColor: active ? "var(--brand)" : "transparent",
                  color: active ? "var(--brand-ink)" : "var(--ink-2)",
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="تغيير كلمة السر" body="كلمة السر الجديدة يجب ألا تقل عن 8 أحرف أو أرقام.">
        <form onSubmit={handlePasswordSubmit} className="mt-4 flex flex-col gap-3">
          <Field
            id="currentPassword"
            type="password"
            autoComplete="current-password"
            label="كلمة السر الحالية"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Field
            id="newPassword"
            type="password"
            autoComplete="new-password"
            label="كلمة السر الجديدة"
            placeholder="٨ أحرف أو أرقام على الأقل"
            helper="8 أحرف أو أرقام على الأقل."
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" disabled={savingPw}>
            {savingPw ? "جاري الحفظ..." : "حفظ كلمة السر"}
          </Button>
        </form>
      </Card>

      <Button variant="danger" fullWidth onClick={handleLogout} disabled={loggingOut}>
        <LogoutIcon size={20} />
        <span>{loggingOut ? "جاري الخروج..." : "تسجيل الخروج"}</span>
      </Button>
    </div>
  );
}
