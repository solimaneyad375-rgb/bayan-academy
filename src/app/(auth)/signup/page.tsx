"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthSplitShell } from "../AuthSplitShell";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { AlertIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { normalizeEgyptPhone } from "@/lib/validation";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [duplicateLogin, setDuplicateLogin] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setDuplicateLogin(false);

    if (fullName.trim().length < 3) {
      setErrorMsg("أدخلي الاسم بالكامل (3 أحرف على الأقل)");
      return;
    }

    const normalized = normalizeEgyptPhone(phone);
    if (!normalized) {
      setErrorMsg("أدخلي رقم موبايل مصري صحيح يبدأ بـ 01 ومكون من 11 رقمًا");
      return;
    }

    if (password.length < 8 || !/[0-9٠-٩]/.test(password) || !/[a-zA-Z\u0600-\u06FF]/.test(password)) {
      setErrorMsg("كلمة السر يجب أن تحتوي على حروف وأرقام (8 أحرف على الأقل)");
      return;
    }

    if (!consent) {
      setErrorMsg("يجب الموافقة على شروط الاستخدام وسياسة الخصوصية");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: phone.trim(),
          password,
          consent: true,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || "تعذر إتمام التسجيل");
        if (res.status === 409 && data.loginHref) {
          setDuplicateLogin(true);
        }
        return;
      }

      const params = new URLSearchParams({
        phone: data.phone,
        purpose: "SIGNUP",
        sentAt: data.sentAt,
      });
      if (data.devCode) {
        params.set("devCode", data.devCode);
      }
      router.push(`/verify?${params.toString()}`);
    } catch {
      setErrorMsg("حدث خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitShell>
      <div className="mb-6">
        <div className="type-label mb-1" style={{ color: "var(--accent-text)" }}>
          خطوة واحدة
        </div>
        <h1 className="type-d2 m-0" style={{ color: "var(--ink)" }}>
          أنشئي حسابك
        </h1>
        <p className="type-body-s mt-1 mb-0" style={{ color: "var(--muted)" }}>
          بياناتك دي هي اللي هتظهر على الشهادة، فاكتبي الاسم كما في البطاقة.
        </p>
      </div>

      {errorMsg ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 p-3.5"
          style={{
            backgroundColor: "var(--danger-bg)",
            color: "var(--danger)",
            border: "1px solid var(--danger)",
            borderRadius: "14px",
          }}
        >
          <AlertIcon size={20} className="mt-0.5 shrink-0" />
          <div className="type-body-s">
            <span>{errorMsg}</span>
            {duplicateLogin ? (
              <div className="mt-1">
                <Link href="/login" className="font-semibold underline" style={{ color: "var(--link)" }}>
                  الانتقال إلى تسجيل الدخول
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 pb-24 md:pb-0">
        <Field
          id="fullName"
          label="الاسم بالكامل"
          placeholder="سارة عبد الرحمن محمد"
          helper="كما سيظهر على الشهادة."
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          required
        />

        <Field
          id="phone"
          type="tel"
          dir="ltr"
          inputMode="numeric"
          label="رقم الموبايل (واتساب)"
          placeholder="01X XXXX XXXX"
          helper="عليه هيوصلك كود التحقق."
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          required
        />

        <Field
          id="password"
          type="password"
          label="كلمة السر"
          placeholder="٨ أحرف على الأقل"
          helper="حروف وأرقام، من ٨ أحرف."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <label className="flex cursor-pointer items-start gap-3 py-1">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 accent-[var(--brand)]"
          />
          <span className="type-body-s" style={{ color: "var(--ink-2)" }}>
            أوافق على شروط الاستخدام وسياسة الخصوصية.
          </span>
        </label>

        <Card>
          <div className="flex items-start gap-2.5">
            <span style={{ color: "var(--wa)" }} className="mt-0.5 shrink-0">
              <WhatsAppIcon size={20} />
            </span>
            <p className="type-body-s m-0" style={{ color: "var(--ink-2)" }}>
              بعد الضغط على «عمل حساب» هيوصلك كود من ٦ أرقام على واتساب. بمجرد ما تكتبيه، الحساب يتفعّل وتدخلي على الامتحانات.
            </p>
          </div>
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
            {submitting ? "جاري إرسال الكود..." : "عمل حساب"}
          </Button>
        </div>

        <p className="type-body-s mt-2 text-center" style={{ color: "var(--muted)" }}>
          لديك حساب بالفعل؟{" "}
          <Link href="/login" className="font-semibold" style={{ color: "var(--link)" }}>
            تسجيل الدخول
          </Link>
        </p>
      </form>
    </AuthSplitShell>
  );
}
