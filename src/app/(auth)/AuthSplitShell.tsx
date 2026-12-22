import React from "react";
import Link from "next/link";
import { CheckCircleIcon } from "@/components/ui/Icons";

export function AuthSplitShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen md:grid md:grid-cols-12"
      style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}
    >
      {/* Navy Brand Panel (compact header on mobile, full column on desktop) */}
      <aside
        className="flex flex-col justify-between p-5 md:col-span-5 md:p-10"
        style={{
          backgroundColor: "var(--hero)",
          color: "var(--hero-ink)",
        }}
      >
        <div>
          <Link href="/" className="inline-flex items-center gap-3 no-underline">
            <img
              src="/logo.png"
              alt="شعار أكاديمية بيان"
              width={44}
              height={44}
              className="h-11 w-11 object-contain"
              style={{ borderRadius: "14px" }}
            />
            <div>
              <div className="type-t1" style={{ color: "var(--hero-ink)" }}>
                أكاديمية بيان
              </div>
              <div className="type-micro" style={{ color: "var(--hero-soft)" }}>
                لتأهيل معلمات اللغة العربية
              </div>
            </div>
          </Link>

          <div className="mt-8 hidden md:block">
            <p className="type-d3 m-0" style={{ color: "var(--accent-soft)" }}>
              معًا نحو علم نافع ومستقبل مشرق
            </p>
            <div className="mt-8 flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <span style={{ color: "var(--accent-soft)" }}>
                  <CheckCircleIcon size={20} />
                </span>
                <span className="type-body-s" style={{ color: "var(--hero-soft)" }}>
                  تفعيل فوري بكود واتساب دون انتظار مراجعة يدوية
                </span>
              </div>
              <div className="flex items-start gap-3">
                <span style={{ color: "var(--accent-soft)" }}>
                  <CheckCircleIcon size={20} />
                </span>
                <span className="type-body-s" style={{ color: "var(--hero-soft)" }}>
                  حفظ تلقائي للإجابات طوال فترة الامتحان
                </span>
              </div>
              <div className="flex items-start gap-3">
                <span style={{ color: "var(--accent-soft)" }}>
                  <CheckCircleIcon size={20} />
                </span>
                <span className="type-body-s" style={{ color: "var(--hero-soft)" }}>
                  شهادة معتمدة برقم تحقّق دائم قابلة للتنزيل فورًا
                </span>
              </div>
            </div>
          </div>
        </div>

        <p className="type-micro hidden md:block" style={{ color: "var(--hero-soft)" }}>
          بالتعاون مع المركز البريطاني للغات
        </p>
      </aside>

      {/* Form Panel */}
      <main className="flex flex-1 items-center justify-center p-5 md:col-span-7 md:p-10">
        <div className="w-full max-w-[460px]">{children}</div>
      </main>
    </div>
  );
}
