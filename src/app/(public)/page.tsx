import React from "react";
import { TopBar } from "@/components/ui/TopBar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { WhatsAppIcon } from "@/components/ui/Icons";

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}>
      <TopBar
        title="أكاديمية بيان"
        subtitle="لتأهيل معلمات اللغة العربية"
        logoHref="/"
        action={
          <Button variant="secondary" href="/login" className="h-[40px] px-4 text-[13px]">
            تسجيل الدخول
          </Button>
        }
      />

      {/* Hero Section */}
      <section
        className="py-[40px] md:py-[96px]"
        style={{
          backgroundColor: "var(--hero)",
          color: "var(--hero-ink)",
        }}
      >
        <div className="bayan-container">
          <div className="mx-auto max-w-[460px] text-center">
            <p className="type-label mb-3" style={{ color: "var(--accent-soft)" }}>
              أكاديمية بيان · إعداد وتأهيل معلمي اللغة العربية
            </p>
            <h1 className="type-d1 m-0" style={{ color: "var(--hero-ink)" }}>
              منصّة أكاديمية بيان
            </h1>
            <p
              className="font-display mt-2 mb-4 text-[26px] leading-[34px] font-semibold"
              style={{ color: "var(--accent-soft)" }}
            >
              لتأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها
            </p>
            <p
              className="type-body-s mx-auto mb-7"
              style={{ color: "var(--hero-soft)" }}
            >
              إعداد وتأهيل، وتدريب عملي على مهارات التدريس باحترافية. من هنا: التسجيل، ثم امتحان التأهيل، ثم الشهادة المعتمدة.
            </p>

            <div className="flex flex-col gap-3">
              <Button variant="gold" fullWidth href="/signup">
                إنشاء حساب
              </Button>
              <LinkButtonHeroSecondary href="/login">
                لديك حساب؟ تسجيل الدخول
              </LinkButtonHeroSecondary>
            </div>

            <div
              className="mt-5 flex items-center justify-center gap-2"
              style={{ color: "var(--hero-soft)" }}
            >
              <WhatsAppIcon size={18} />
              <span className="type-micro">
                كود التحقق يصلك على واتساب، ويُفعَّل الحساب فور إدخاله
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Stat Strip */}
      <section style={{ borderBottom: "1px solid var(--line)", backgroundColor: "var(--bg)" }}>
        <div className="bayan-container">
          <div className="mx-auto grid max-w-[760px] grid-cols-3 text-center">
            <div className="py-6">
              <div className="type-d1 tabular-nums" style={{ color: "var(--ink)" }}>
                ٤٠
              </div>
              <div className="type-micro mt-1" style={{ color: "var(--muted)" }}>
                سؤالًا
              </div>
            </div>
            <div
              className="py-6"
              style={{
                borderInlineStart: "1px solid var(--line)",
                borderInlineEnd: "1px solid var(--line)",
              }}
            >
              <div className="type-d1 tabular-nums" style={{ color: "var(--ink)" }}>
                ٦٠
              </div>
              <div className="type-micro mt-1" style={{ color: "var(--muted)" }}>
                دقيقة
              </div>
            </div>
            <div className="py-6">
              <div className="type-d1" style={{ color: "var(--ink)" }}>
                شهادة
              </div>
              <div className="type-micro mt-1" style={{ color: "var(--muted)" }}>
                معتمدة
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Sections */}
      <main className="bayan-container py-[40px] md:py-[64px]">
        <div className="mx-auto flex max-w-[760px] flex-col gap-[40px] md:gap-[64px]">
          {/* مين إحنا */}
          <section>
            <div className="type-label mb-2" style={{ color: "var(--accent-text)" }}>
              مين إحنا
            </div>
            <h2 className="type-d3 m-0 mb-4" style={{ color: "var(--ink)" }}>
              أكاديمية في تعليم العربية والقرآن لغير الناطقين بها
            </h2>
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

          {/* المنصة في ثلاث خطوات */}
          <section>
            <h2 className="type-d3 m-0 mb-5" style={{ color: "var(--ink)" }}>
              المنصة في ثلاث خطوات
            </h2>
            <div className="flex flex-col gap-4">
              <div className="bayan-card flex items-start gap-4">
                <span
                  className="font-display text-[26px] leading-[34px] font-bold tabular-nums"
                  style={{ color: "var(--accent-text)" }}
                >
                  01
                </span>
                <div>
                  <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    التسجيل
                  </h3>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    الاسم ورقم الهاتف وكلمة السر، ثم كود من ستة أرقام على واتساب. يُنشأ الحساب فور إدخال الكود، دون انتظار موافقة أو تفعيل يدوي.
                  </p>
                </div>
              </div>

              <div className="bayan-card flex items-start gap-4">
                <span
                  className="font-display text-[26px] leading-[34px] font-bold tabular-nums"
                  style={{ color: "var(--accent-text)" }}
                >
                  02
                </span>
                <div>
                  <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    امتحان التأهيل
                  </h3>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    أربعون سؤالًا في ستين دقيقة، بمحاولة واحدة، والوقت يُحتسب تلقائيًا. وتظهر النتيجة بعد التسليم.
                  </p>
                </div>
              </div>

              <div className="bayan-card flex items-start gap-4">
                <span
                  className="font-display text-[26px] leading-[34px] font-bold tabular-nums"
                  style={{ color: "var(--accent-text)" }}
                >
                  03
                </span>
                <div>
                  <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    الشهادة
                  </h3>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    شهادة صادرة عن الأكاديمية برقم تحقّق دائم، تُستخرج ملف <span className="ltr-inline" dir="ltr">PDF</span> أو صورة، وتُقدَّم إلى أي جهة تطلبها.
                  </p>
                </div>
              </div>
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
                  يُفعَّل الحساب بمجرد إدخال كود الواتساب: لا طابور موافقات، ولا مكالمات تفعيل.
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

          {/* أسئلة سريعة */}
          <section>
            <h2 className="type-d3 m-0 mb-5" style={{ color: "var(--ink)" }}>
              أسئلة سريعة
            </h2>
            <div className="bayan-card p-0 overflow-hidden">
              <div className="p-[18px]">
                <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                  هل يمكن إعادة الامتحان؟
                </h3>
                <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                  الامتحان محاولة واحدة. وفي حال حدوث عطل تقني، تفتح الأكاديمية محاولة بديلة.
                </p>
              </div>
              <div className="p-[18px]" style={{ borderTop: "1px solid var(--line)" }}>
                <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                  متى تظهر النتيجة؟
                </h3>
                <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                  تُصحَّح الأسئلة الاختيارية فورًا، وتراجع الأكاديمية الأسئلة المقالية خلال ٤٨ ساعة.
                </p>
              </div>
              <div className="p-[18px]" style={{ borderTop: "1px solid var(--line)" }}>
                <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                  هل الشهادة معتمدة؟
                </h3>
                <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                  نعم، تصدر عن أكاديمية بيان بالتعاون مع المركز البريطاني للغات، وتحمل رقم تحقّق دائمًا.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Closing Block */}
      <section
        className="py-[48px] md:py-[64px]"
        style={{
          backgroundColor: "var(--hero)",
          color: "var(--hero-ink)",
        }}
      >
        <div className="bayan-container">
          <div className="mx-auto flex max-w-[460px] flex-col items-center text-center">
            <img
              src="/logo.png"
              alt="شعار أكاديمية بيان"
              width={64}
              height={64}
              className="mb-4 h-16 w-16 object-contain"
              style={{ borderRadius: "14px" }}
            />
            <p className="type-d3 m-0 max-w-xs text-balance" style={{ color: "var(--hero-ink)" }}>
              معًا نحو علم نافع ومستقبل مشرق
            </p>
            <p className="type-body-s mt-3 mb-6" style={{ color: "var(--hero-soft)" }}>
              التسجيل دقيقتان، والامتحان في الوقت الذي يناسبك، والشهادة تصلك موثّقة.
            </p>
            <Button variant="gold" fullWidth href="/signup">
              إنشاء حساب
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="py-6 text-center"
        style={{
          backgroundColor: "var(--bg)",
          borderTop: "1px solid var(--line)",
        }}
      >
        <div className="bayan-container flex flex-col gap-1">
          <p className="type-micro m-0" style={{ color: "var(--muted)" }}>
            أكاديمية بيان ·{" "}
            <span className="ltr-inline tabular-nums" dir="ltr">
              010 38379566
            </span>
          </p>
          <p className="type-micro m-0" style={{ color: "var(--muted)" }}>
            بالتعاون مع المركز البريطاني للغات
          </p>
          <p className="type-micro m-0" style={{ color: "var(--muted)" }}>
            سياسة الخصوصية · شروط الاستخدام
          </p>
        </div>
      </footer>
    </div>
  );
}

function LinkButtonHeroSecondary({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="quiet"
      fullWidth
      href={href}
      className="border"
      // Use CSS custom property panel-line and hero-ink cleanly via class/wrapper
    >
      <span
        className="w-full"
        style={{
          color: "var(--hero-ink)",
        }}
      >
        {children}
      </span>
    </Button>
  );
}
