import React from "react";
import Image from "next/image";
import Link from "next/link";
import { TopBar } from "@/components/ui/TopBar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CheckCircleIcon, ChevronBackIcon } from "@/components/ui/Icons";
import { PublicFooter } from "@/components/public/PublicFooter";

const SECTION_TEASERS = [
  {
    href: "/about",
    eyebrow: "عن الأكاديمية",
    title: "مين إحنا والشراكة",
    summary: "أكاديمية متخصصة في إعداد وتأهيل معلمي ومعلمات العربية والقرآن لغير الناطقين بها بالشراكة مع المركز البريطاني للغات.",
  },
  {
    href: "/steps",
    eyebrow: "الخطوات",
    title: "المنصة في ثلاث خطوات",
    summary: "تسجيل فوري دون انتظار، ثم امتحان التأهيل الإلكتروني، ثم استلام الشهادة المعتمدة.",
  },
  {
    href: "/features",
    eyebrow: "المميزات",
    title: "مميزات المنصة",
    summary: "تسجيل في خطوة واحدة، حفظ تلقائي للإجابات، تصحيح فوري، وتحقق عام لأي جهة.",
  },
  {
    href: "/faq",
    eyebrow: "الأسئلة",
    title: "أسئلة سريعة",
    summary: "إجابات مباشرة حول محاولة الامتحان وظهور النتيجة واعتماد الشهادة.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}>
      <TopBar
        title="أكاديمية بيان"
        subtitle="لتأهيل معلمات اللغة العربية"
        logoHref="/"
        landing
      />

      <section style={{ backgroundColor: "var(--bg)", borderBottom: "1px solid var(--line)" }}>
        <div className="bayan-hero-frame">
          <picture>
            <source
              type="image/avif"
              media="(max-width: 767px)"
              srcSet="/hero/bayan-hero-band-1080.avif"
              sizes="100vw"
            />
            <source
              type="image/avif"
              media="(min-width: 768px)"
              srcSet="/hero/bayan-hero-1920.avif 1920w, /hero/bayan-hero-2560.avif 2560w"
              sizes="100vw"
            />
            <source
              type="image/webp"
              media="(max-width: 767px)"
              srcSet="/hero/bayan-hero-band-1080.webp"
              sizes="100vw"
            />
            <source
              type="image/webp"
              media="(min-width: 768px)"
              srcSet="/hero/bayan-hero-1920.webp 1920w, /hero/bayan-hero-2560.webp 2560w"
              sizes="100vw"
            />
            <img
              src="/hero/bayan-hero-1920.webp"
              width={2560}
              height={1100}
              alt="أكاديمية بيان — إعداد وتأهيل معلمات العلوم الشرعية وتعليم القرآن"
              fetchPriority="high"
              decoding="async"
            />
          </picture>
        </div>

        <div className="bayan-container pt-3 pb-5 md:pt-2.5 md:pb-4">
          <div className="mx-auto max-w-[780px] text-center">
            <h1
              className="font-display m-0 text-[28px] leading-[34px] font-bold md:text-[32px] md:leading-[38px]"
              style={{ color: "var(--ink)" }}
            >
              منصّة أكاديمية بيان{" "}
              <span style={{ color: "var(--accent-text)" }} className="font-semibold">
                لتأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها
              </span>
            </h1>
            <p className="type-body-s mx-auto mt-1 mb-3.5 max-w-[600px]" style={{ color: "var(--ink-2)" }}>
              إعداد وتأهيل، وتدريب عملي على مهارات التدريس باحترافية. من هنا: التسجيل، ثم امتحان التأهيل، ثم الشهادة المعتمدة.
            </p>

            <div className="mx-auto flex max-w-[460px] flex-col gap-2 sm:flex-row">
              <Button variant="gold" fullWidth href="/signup">
                إنشاء حساب
              </Button>
              <Button variant="secondary" fullWidth href="/login">
                لديك حساب؟ تسجيل الدخول
              </Button>
            </div>

            <div
              className="mt-2.5 flex items-center justify-center gap-2"
              style={{ color: "var(--muted)" }}
            >
              <CheckCircleIcon size={16} />
              <span className="type-micro">
                يُنشأ الحساب فور الضغط على إنشاء حساب، دون انتظار موافقة أو كود تفعيل
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Stat Strip */}
      <section style={{ borderBottom: "1px solid var(--line)", backgroundColor: "var(--bg)" }}>
        <div className="bayan-container">
          <div className="mx-auto grid max-w-[760px] grid-cols-3 text-center">
            <div className="py-5">
              <div className="type-d1 tabular-nums" style={{ color: "var(--ink)" }}>
                ٣٦
              </div>
              <div className="type-micro mt-1" style={{ color: "var(--muted)" }}>
                سؤالًا
              </div>
            </div>
            <div
              className="py-5"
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
            <div className="py-5">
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

      <main className="bayan-container py-[40px] md:py-[64px]">
        <div className="flex flex-col gap-[40px] md:gap-[64px]">
          {/* Compact Section Teasers linking to dedicated routes */}
          <section className="mx-auto w-full max-w-[960px]">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {SECTION_TEASERS.map((item) => (
                <Link key={item.href} href={item.href} className="block no-underline">
                  <Card
                    leadingAccent
                    eyebrow={item.eyebrow}
                    title={item.title}
                    body={item.summary}
                    footer={
                      <span
                        className="type-label inline-flex items-center gap-1"
                        style={{ color: "var(--link)" }}
                      >
                        <span>استعراض القسم</span>
                        <ChevronBackIcon size={16} />
                      </span>
                    }
                  />
                </Link>
              ))}
            </div>
          </section>

          {/* Real Certificate Preview Section (Read-only Sample Placeholder, No Download / Print) */}
          <section className="mx-auto w-full max-w-[760px]">
            <div className="mb-5 text-center">
              <div className="type-label mb-1" style={{ color: "var(--accent-text)" }}>
                نموذج الشهادة
              </div>
              <h2 className="type-d2 m-0" style={{ color: "var(--ink)" }}>
                الشهادة المعتمدة
              </h2>
              <p className="type-body-s m-0 mt-2" style={{ color: "var(--muted)" }}>
                هذه هي الشهادة التي يحصل عليها الطالب عند اجتياز الامتحان بنجاح.
              </p>
            </div>

            <div
              className="mx-auto w-full max-w-[520px] overflow-hidden"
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
                loading="lazy"
                decoding="async"
                alt="نموذج الشهادة الرسمية الصادرة عن أكاديمية بيان والمركز البريطاني للغات"
                className="block h-auto w-full select-none"
              />
            </div>

            <div className="mt-5 text-center">
              <Link
                href="/certificate"
                className="type-label inline-flex items-center gap-1 underline"
                style={{ color: "var(--link)" }}
              >
                <span>عرض صفحة الشهادة والتحقق</span>
                <ChevronBackIcon size={16} />
              </Link>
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
            <Image
              src="/logo.webp"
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

      <PublicFooter />
    </div>
  );
}
