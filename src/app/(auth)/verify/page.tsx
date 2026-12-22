"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthSplitShell } from "../AuthSplitShell";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { AlertIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { maskPhone } from "@/lib/validation";

function VerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const phone = searchParams.get("phone") || "";
  const purpose = searchParams.get("purpose") === "LOGIN" ? "LOGIN" : "SIGNUP";
  const initialDevCode = searchParams.get("devCode") || "";
  const initialSentAt = searchParams.get("sentAt") || new Date().toISOString();

  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [devCode, setDevCode] = useState(initialDevCode);
  const [sentAt, setSentAt] = useState(initialSentAt);
  const [countdown, setCountdown] = useState(45);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  if (!phone) {
    return (
      <Card title="بيانات التحقق غير مكتملة" body="يرجى إدخال رقم الموبايل أولًا لإرسال كود واتساب.">
        <div className="mt-4 flex gap-3">
          <Button variant="primary" href="/signup" fullWidth>
            إنشاء حساب
          </Button>
          <Button variant="secondary" href="/login" fullWidth>
            تسجيل الدخول
          </Button>
        </div>
      </Card>
    );
  }

  const formattedTime = new Intl.DateTimeFormat("ar-EG", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(sentAt));

  function handleDigitChange(index: number, value: string) {
    const clean = value.replace(/[^0-9]/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6; i++) {
        next[i] = clean[i] || next[i];
      }
      setDigits(next);
      const focusIdx = Math.min(5, clean.length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      const next = [...digits];
      next[index - 1] = "";
      setDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/[^0-9]/g, "").slice(0, 6);
    if (!pasted) return;
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i] || "";
    }
    setDigits(next);
    inputRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    const code = digits.join("");
    if (code.length !== 6) {
      setErrorMsg("الكود غير صحيح. جرّبي تاني أو اطلبي كودًا جديدًا.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code, purpose }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "الكود غير صحيح. جرّبي تاني أو اطلبي كودًا جديدًا.");
        return;
      }
      router.push(data.redirectTo || "/home");
      router.refresh();
    } catch {
      setErrorMsg("تعذر الاتصال بالخادم. حاولي مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (countdown > 0 || resending) return;
    setResending(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/otp/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, purpose }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "تعذر إرسال كود جديد.");
        return;
      }
      setSentAt(data.sentAt || new Date().toISOString());
      if (data.devCode) setDevCode(data.devCode);
      setCountdown(45);
      setDigits(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch {
      setErrorMsg("تعذر الاتصال بالخادم.");
    } finally {
      setResending(false);
    }
  }

  const mmss = `00:${String(countdown).padStart(2, "0")}`;

  return (
    <div>
      <div className="mb-5">
        <div className="type-label mb-1" style={{ color: "var(--accent-text)" }}>
          كود واتساب
        </div>
        <h1 className="type-d2 m-0" style={{ color: "var(--ink)" }}>
          اكتبي الكود اللي وصلك
        </h1>
        <p className="type-body-s mt-1 mb-0" style={{ color: "var(--muted)" }}>
          بعتنا كود من ٦ أرقام على واتساب للرقم{" "}
          <span className="ltr-inline tabular-nums font-semibold" dir="ltr" style={{ color: "var(--ink)" }}>
            {maskPhone(phone)}
          </span>
          .
        </p>
      </div>

      {/* WhatsApp Card */}
      <div
        className="mb-4 flex items-center justify-between gap-3 p-4"
        style={{
          backgroundColor: "var(--wa-bg)",
          border: "1px solid var(--wa-line)",
          borderRadius: "14px",
        }}
      >
        <div className="flex items-center gap-3">
          <span style={{ color: "var(--wa)" }}>
            <WhatsAppIcon size={24} />
          </span>
          <div>
            <div className="type-t2" style={{ color: "var(--wa-ink)" }}>
              اتبعت على واتساب
            </div>
            <div className="type-micro" style={{ color: "var(--wa-ink)" }}>
              من رقم أكاديمية بيان · {formattedTime}
            </div>
          </div>
        </div>
        <Chip tone="ok">تم الإرسال</Chip>
      </div>

      {devCode ? (
        <div
          className="mb-4 p-3 text-center"
          style={{
            backgroundColor: "var(--warn-bg)",
            color: "var(--warn)",
            borderRadius: "14px",
          }}
        >
          <span className="type-label">وضع التطوير — الكود التجريبي: </span>
          <span className="ltr-inline type-t2 tabular-nums font-bold" dir="ltr">
            {devCode}
          </span>
        </div>
      ) : null}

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

      <form onSubmit={handleVerify} className="flex flex-col gap-5 pb-24 md:pb-0">
        {/* 6 Single-digit OTP boxes ordered LTR strictly */}
        <div dir="ltr" className="grid grid-cols-6 gap-2.5">
          {digits.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={idx === 0 ? "one-time-code" : "off"}
              maxLength={1}
              value={digit}
              onChange={(e) => handleDigitChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={handlePaste}
              aria-label={`الرقم ${idx + 1}`}
              className="bayan-field px-0 text-center font-display text-[24px] font-bold tabular-nums"
            />
          ))}
        </div>

        {/* Resend Row */}
        <div className="flex items-center justify-between text-center">
          <span className="type-body-s" style={{ color: "var(--muted)" }}>
            ما وصلش الكود؟
          </span>
          {countdown > 0 ? (
            <span className="type-label tabular-nums" style={{ color: "var(--muted)" }}>
              أرسليه تاني · بعد{" "}
              <span className="ltr-inline" dir="ltr">
                {mmss}
              </span>
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="type-label cursor-pointer border-0 bg-transparent underline"
              style={{ color: "var(--link)" }}
            >
              {resending ? "جاري الإرسال..." : "أرسليه تاني"}
            </button>
          )}
        </div>

        <Card>
          <p className="type-body-s m-0" style={{ color: "var(--muted)" }}>
            الكود صالح ٥ دقائق ولمرة واحدة. لو الرقم غلط،{" "}
            <Link
              href={purpose === "SIGNUP" ? "/signup" : "/login"}
              className="font-semibold underline"
              style={{ color: "var(--link)" }}
            >
              ارجعي وعدّليه
            </Link>{" "}
            قبل ما تطلبي كودًا جديدًا.
          </p>
        </Card>

        <div
          className="fixed inset-x-0 bottom-0 z-20 p-[20px] md:static md:p-0"
          style={{
            backgroundColor: "var(--bg)",
            paddingBottom: "calc(20px + env(safe-area-inset-bottom))",
            borderTop: "1px solid var(--line)",
          }}
        >
          <Button type="submit" variant="primary" fullWidth disabled={submitting}>
            {submitting ? "جاري التحقق..." : "تأكيد وتفعيل الحساب"}
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <AuthSplitShell>
      <Suspense
        fallback={
          <div className="type-body-s py-8 text-center" style={{ color: "var(--muted)" }}>
            جاري التحميل...
          </div>
        }
      >
        <VerifyContent />
      </Suspense>
    </AuthSplitShell>
  );
}
