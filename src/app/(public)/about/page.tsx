import React from "react";
import { TopBar } from "@/components/ui/TopBar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}>
      <TopBar
        title="أكاديمية بيان"
        subtitle="لتأهيل معلمات اللغة العربية"
        logoHref="/"
        publicNav
      />

      <PublicPageHeader
        eyebrow="مين إحنا"
        title="أكاديمية في تعليم العربية والقرآن لغير الناطقين بها"
        subtitle="نبذة عن رسالة أكاديمية بيان وتخصصاتها ومسار الشراكة المعتمدة."
      />

      <main className="bayan-container flex-1 py-[40px] md:py-[64px]">
        <div className="mx-auto flex w-full max-w-[760px] flex-col gap-[40px] md:gap-[56px]">
          {/* مين إحنا */}
          <section>
            <p className="type-body m-0 mb-3" style={{ color: "var(--ink)" }}>
              تعمل أكاديمية بيان على إعداد وتأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها، وتدريبهم العملي على مهارات التدريس باحترافية، مع تأهيل متخصص لتعليم القرآن الكريم واللغة العربية.
            </p>
            <p className="type-body-s m-0 mb-4" style={{ color: "var(--muted)" }}>
              ومن تخصصاتها: تعليم العربية لغير الناطقين بها، وتعليم الآداب الإسلامية، وتعليم القرآن الكريم والتجويد. وهذه المنصة هي الطريق الرسمي للالتحاق بامتحان التأهيل: التسجيل، ثم الامتحان، ثم الشهادة، في مكان واحد.
            </p>
            <div className="flex flex-wrap gap-2">
              <Chip tone="gold">اللغة العربية لغير الناطقين بها</Chip>
              <Chip tone="neutral">الآداب الإسلامية</Chip>
              <Chip tone="neutral">القرآن الكريم والتجويد</Chip>
            </div>
          </section>

          {/* لماذا المنصة */}
          <section>
            <h2 className="type-d3 m-0 mb-5" style={{ color: "var(--ink)" }}>
              لماذا المنصة
            </h2>
            <div className="flex flex-col gap-5">
              <div style={{ borderInlineStart: "2px solid var(--accent)", paddingInlineStart: "16px" }}>
                <div className="type-t2" style={{ color: "var(--ink)" }}>
                  لا انتظار ولا موافقات
                </div>
                <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                  يُنشأ الحساب ويُفعَّل بمجرد الضغط على إنشاء حساب: لا طابور موافقات، ولا مكالمات تفعيل.
                </p>
              </div>
              <div style={{ borderInlineStart: "2px solid var(--accent)", paddingInlineStart: "16px" }}>
                <div className="type-t2" style={{ color: "var(--ink)" }}>
                  شهادة يمكن التحقق منها
                </div>
                <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                  لكل شهادة رقم تحقّق واحد، تستطيع أي جهة التأكد منه من صفحة واحدة.
                </p>
              </div>
              <div style={{ borderInlineStart: "2px solid var(--accent)", paddingInlineStart: "16px" }}>
                <div className="type-t2" style={{ color: "var(--ink)" }}>
                  مسار معلوم من أوله
                </div>
                <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                  من التسجيل إلى الشهادة، كل خطوة معروفة مقدمًا: الموعد، والمدة، ودرجة النجاح.
                </p>
              </div>
            </div>
          </section>

          {/* الشراكة */}
          <section>
            <Card
              leadingAccent
              eyebrow="الشراكة"
              title="بالشراكة مع المركز البريطاني للغات"
              body="تصدر الشهادة باسم الأكاديمية والمركز معًا، وتحمل رقم تحقّق يمكن لأي جهة التأكد منه."
            >
              <div className="mt-4">
                <Chip tone="gold">منح دراسية بنسبة ١٠٠٪</Chip>
              </div>
            </Card>
          </section>

          {/* Next / Onward Actions */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="gold" fullWidth href="/signup">
              إنشاء حساب
            </Button>
            <Button variant="secondary" fullWidth href="/steps">
              خطوات المنصة
            </Button>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
