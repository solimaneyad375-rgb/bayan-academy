"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthSplitShell } from "../AuthSplitShell";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { AlertIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { normalizeEgyptPhone } from "@/lib/validation";

export default function LoginPage() {
  const router = useRouter();
  const [phoneOrEmail, setPhoneOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [otpSubmitting, setOtpSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phoneOrEmail: phoneOrEmail.trim(),
          password,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "بيانات الدخول غير صحيحة.");
        return;
      }

      if (data.requiresVerification && data.phone) {
        const params = new URLSearchParams({
          phone: data.phone,
          purpose: "SIGNUP",
          sentAt: data.sentAt,
        });
        if (data.devCode) params.set("devCode", data.devCode);
        router.push(`/verify?${params.toString()}`);
        return;
      }

      router.push(data.redirectTo || "/home");
      router.refresh();
    } catch {
      setErrorMsg("تعذر الاتصال بالخادم. يرجى المحاولة لاحقًا.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleWhatsappLogin() {
    setErrorMsg(null);
    const normalized = normalizeEgyptPhone(phoneOrEmail);
    if (!normalized) {
      setErrorMsg("أدخلي رقم الموبايل أولًا للدخول بكود واتساب.");
      return;
    }

    setOtpSubmitting(true);
    try {
      const res = await fetch("/api/auth/otp/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalized, purpose: "LOGIN" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "تعذر إرسال كود الدخول.");
        return;
      }

      const params = new URLSearchParams({
        phone: normalized,
        purpose: "LOGIN",
        sentAt: data.sentAt || new Date().toISOString(),
      });
      if (data.devCode) params.set("devCode", data.devCode);
      router.push(`/verify?${params.toString()}`);
    } catch {
      setErrorMsg("تعذر الاتصال بالخادم.");
    } finally {
      setOtpSubmitting(false);
    }
  }

  return (
    <AuthSplitShell>
      <div className="mb-6">
        <h1 className="type-d2 m-0" style={{ color: "var(--ink)" }}>
          تسجيل الدخول
        </h1>
        <p className="type-body-s mt-1 mb-0" style={{ color: "var(--muted)" }}>
          أدخلي رقم الموبايل وكلمة السر للمتابعة.
        </p>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 flex items-center gap-2.5 p-3.5"
          style={{
            backgroundColor: "var(--danger-bg)",
            color: "var(--danger)",
            border: "1px solid var(--danger)",
            borderRadius: "14px",
          }}
        >
          <AlertIcon size={20} className="shrink-0" />
          <span className="type-body-s">{errorMsg}</span>
        </div>
      ) : null}

      <form onSubmit={handleLogin} className="flex flex-col gap-4 pb-24 md:pb-0">
        <Field
          id="phoneOrEmail"
          dir="ltr"
          label="رقم الموبايل"
          placeholder="01X XXXX XXXX"
          value={phoneOrEmail}
          onChange={(e) => setPhoneOrEmail(e.target.value)}
          required
        />

        <Field
          id="password"
          type="password"
          label="كلمة السر"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <div
          className="fixed inset-x-0 bottom-0 z-20 p-[20px] md:static md:mt-2 md:p-0"
          style={{
            backgroundColor: "var(--bg)",
            paddingBottom: "calc(20px + env(safe-area-inset-bottom))",
            borderTop: "1px solid var(--line)",
          }}
        >
          <Button type="submit" variant="primary" fullWidth disabled={submitting}>
            {submitting ? "جاري الدخول..." : "تسجيل الدخول"}
          </Button>
        </div>

        <Button
          type="button"
          variant="secondary"
          fullWidth
          disabled={otpSubmitting}
          onClick={handleWhatsappLogin}
        >
          <WhatsAppIcon size={18} />
          <span>{otpSubmitting ? "جاري إرسال الكود..." : "الدخول بكود على واتساب"}</span>
        </Button>

        <p className="type-body-s mt-2 text-center" style={{ color: "var(--muted)" }}>
          ليس لديك حساب؟{" "}
          <Link href="/signup" className="font-semibold" style={{ color: "var(--link)" }}>
            إنشاء حساب
          </Link>
        </p>
      </form>
    </AuthSplitShell>
  );
}
