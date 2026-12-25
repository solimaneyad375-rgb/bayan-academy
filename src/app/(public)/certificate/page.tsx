import React from "react";
import Image from "next/image";
import { TopBar } from "@/components/ui/TopBar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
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

          <div
            className="mx-auto w-full max-w-[600px] overflow-hidden"
            style={{
              borderRadius: "14px",
              border: "1px solid var(--line)",
              boxShadow: "var(--shadow-1)",
              backgroundColor: "var(--surface)",
            }}
          >
            <Image
              src="/certificate-sample.webp"
              width={905}
              height={1280}
              decoding="async"
              alt="نموذج الشهادة الرسمية الصادرة عن أكاديمية بيان والمركز البريطاني للغات"
              className="block h-auto w-full select-none"
            />
          </div>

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
