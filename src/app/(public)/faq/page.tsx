import React from "react";
import { TopBar } from "@/components/ui/TopBar";
import { Button } from "@/components/ui/Button";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";

export default function FaqPage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}>
      <TopBar
        title="أكاديمية بيان"
        subtitle="لتأهيل معلمات اللغة العربية"
        logoHref="/"
        publicNav
      />

      <PublicPageHeader
        eyebrow="الأسئلة"
        title="أسئلة سريعة"
        subtitle="إجابات واضحة عن محاولة الامتحان والنتيجة واعتماد الشهادة."
      />

      <main className="bayan-container flex-1 py-[40px] md:py-[64px]">
        <div className="mx-auto flex w-full max-w-[760px] flex-col gap-8">
          <section>
            <div className="bayan-card overflow-hidden p-0">
              <div className="p-[18px]">
                <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                  هل يمكن إعادة الامتحان؟
                </h2>
                <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                  الامتحان محاولة واحدة. وفي حال حدوث عطل تقني، تفتح الأكاديمية محاولة بديلة.
                </p>
              </div>
              <div className="p-[18px]" style={{ borderTop: "1px solid var(--line)" }}>
                <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                  متى تظهر النتيجة؟
                </h2>
                <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                  تُصحَّح الأسئلة الاختيارية فورًا، وتراجع الأكاديمية الأسئلة المقالية خلال ٤٨ ساعة.
                </p>
              </div>
              <div className="p-[18px]" style={{ borderTop: "1px solid var(--line)" }}>
                <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                  هل الشهادة معتمدة؟
                </h2>
                <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                  نعم، تصدر عن أكاديمية بيان بالتعاون مع المركز البريطاني للغات، وتحمل رقم تحقّق دائمًا.
                </p>
              </div>
            </div>
          </section>

          <div className="mx-auto flex w-full max-w-[460px] flex-col gap-3 sm:flex-row">
            <Button variant="gold" fullWidth href="/signup">
              إنشاء حساب
            </Button>
            <Button variant="secondary" fullWidth href="/">
              العودة للرئيسية
            </Button>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
