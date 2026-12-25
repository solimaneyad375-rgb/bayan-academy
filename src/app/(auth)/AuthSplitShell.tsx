import React from "react";
import { CheckCircleIcon } from "@/components/ui/Icons";
import { TopBarClient } from "@/components/ui/TopBarControls";

export function AuthSplitShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}
    >
      <TopBarClient
        title="أكاديمية بيان"
        subtitle="لتأهيل معلمات اللغة العربية"
        logoHref="/"
      />

      <div className="flex-1 md:grid md:grid-cols-12">
        {/* Navy Brand Panel (compact header on mobile, full column on desktop) */}
        <aside
          className="flex flex-col justify-between p-5 md:col-span-5 md:p-10"
          style={{
            backgroundColor: "var(--hero)",
            color: "var(--hero-ink)",
          }}
        >
          <div>
            <p className="type-d3 m-0" style={{ color: "var(--accent-soft)" }}>
              معًا نحو علم نافع ومستقبل مشرق
            </p>
            <div className="mt-6 hidden flex-col gap-4 md:flex">
              <div className="flex items-start gap-3">
                <span style={{ color: "var(--accent-soft)" }}>
                  <CheckCircleIcon size={20} />
                </span>
                <span className="type-body-s" style={{ color: "var(--hero-soft)" }}>
                  إنشاء الحساب والدخول فورًا دون انتظار مراجعة يدوية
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

          <p className="type-micro mt-4 hidden md:block" style={{ color: "var(--hero-soft)" }}>
            بالتعاون مع المركز البريطاني للغات
          </p>
        </aside>

        {/* Form Panel */}
        <main className="flex flex-1 items-center justify-center p-5 md:col-span-7 md:p-10">
          <div className="w-full max-w-[460px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
