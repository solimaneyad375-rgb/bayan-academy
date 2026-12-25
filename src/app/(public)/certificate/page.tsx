import React from "react";
import { TopBar } from "@/components/ui/TopBar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RealCertificatePreview } from "@/components/certificate/RealCertificatePreview";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";

export default function CertificatePublicPage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}>
      <TopBar
        title="أكاديمية بيان"
        subtitle="لتأهيل معلمات اللغة العربية"
        logoHref="/"
        publicNav
      />

      <PublicPageHeader
        eyebrow="الشهادة"
        title="الشهادة المعتمدة"
        subtitle="نموذج الشهادة الرسمية التي تصدر عن أكاديمية بيان بالتعاون مع المركز البريطاني للغات."
      />

      <main className="bayan-container flex-1 py-[40px] md:py-[64px]">
        <div className="mx-auto flex w-full max-w-[760px] flex-col gap-6">
          <p className="type-body m-0 text-center font-semibold" style={{ color: "var(--ink)" }}>
            هذه هي الشهادة التي يحصل عليها الطالب عند اجتياز الامتحان بنجاح.
          </p>

          <RealCertificatePreview
            studentName="اسم الطالب (نموذج)"
            gradeText="32 / 36"
            certificateNumber="BC-2026-000000"
            maxWidthPx={600}
          />

          <Card
            leadingAccent
            eyebrow="التحقّق والإصدار"
            title="نموذج توضيحي للشهادة"
            body="بعد اجتياز الامتحان، يحصل الطالب على نسخته الشخصية باسمه المسجل ودرجته الفعلية ورقم شهادته الفريد القابل للتحقق العام من أي جهة."
          />

          <div className="mx-auto flex w-full max-w-[460px] flex-col gap-3 sm:flex-row">
            <Button variant="gold" fullWidth href="/signup">
              إنشاء حساب
            </Button>
            <Button variant="secondary" fullWidth href="/faq">
              الأسئلة الشائعة
            </Button>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
