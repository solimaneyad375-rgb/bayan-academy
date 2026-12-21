"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, AlertCircle } from "lucide-react";
import { StudentHeader } from "@/components/layout/StudentHeader";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/components/ui/ToastProvider";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("unauthorized") === "1") {
      setErrorMessage("غير مصرح لك بالوصول إلى الصفحة المطلوبة. يرجى تسجيل الدخول بحساب مخوّل.");
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!identifier.trim() || !password) {
      const msg = "يرجى إدخال البريد الإلكتروني أو رقم الملف وكلمة المرور.";
      setErrorMessage(msg);
      showToast(msg, "error");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "بيانات الدخول غير صحيحة.";
        setErrorMessage(msg);
        showToast(msg, "error");
        return;
      }

      showToast(`أهلًا بك، ${data.user.fullName}`);
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      const msg = "حدث خطأ في الاتصال بالخادم.";
      setErrorMessage(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1E5]">
      <StudentHeader rightLinkText="التسجيل في الامتحان" rightLinkHref="/" />

      <main className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <div className="bayan-card p-6 sm:p-8">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3.5 flex justify-center">
              <BrandLogo size={72} />
            </div>
            <h1 className="text-xl font-bold text-[#152E47]">تسجيل الدخول للمنصة</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[#767268]">
              أدخلي البريد الإلكتروني أو رقم الملف وكلمة المرور للوصول إلى حسابك
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#F2CECE] bg-[#FCECEC] px-3.5 py-3 text-xs font-medium leading-relaxed text-[#A93838]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="mb-1.5 block text-xs font-bold text-[#152E47]"
              >
                البريد الإلكتروني أو رقم الملف
              </label>
              <input
                id="login-identifier"
                type="text"
                dir="ltr"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="name@mail.com  أو  BYN-2026-0418"
                className="bayan-input text-left"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-xs font-bold text-[#152E47]"
              >
                كلمة المرور
              </label>
              <input
                id="login-password"
                type="password"
                dir="ltr"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="bayan-input text-left"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="bayan-btn-navy flex w-full items-center justify-center gap-2 py-3.5 text-sm"
            >
              <Lock className="h-4 w-4" />
              <span>{loading ? "جاري التحقق..." : "دخول"}</span>
            </button>
          </form>

          <div className="mt-5 border-t border-[#EFEAE0] pt-4 text-center text-xs text-[#767268]">
            لم تسجّلي بعد في الدفعة الحالية؟{" "}
            <Link href="/" className="font-bold text-[#152E47] underline decoration-[#BA9352]">
              سجّلي الآن
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
