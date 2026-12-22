import React from "react";
import Image from "next/image";
import Link from "next/link";
import { TopBar } from "@/components/ui/TopBar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { ClockIcon, WhatsAppIcon } from "@/components/ui/Icons";
import { LandingMotion } from "@/components/landing/LandingMotion";
import { CertificateShowcaseClient } from "@/components/landing/CertificateShowcaseClient";

const FEATURE_STAGGER = ["0ms", "260ms", "520ms", "0ms", "260ms", "520ms"];

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}>
      <LandingMotion />

      <TopBar
        title="أكاديمية بيان"
        subtitle="لتأهيل معلمات اللغة العربية"
        logoHref="/"
        landing
      />

      {/* Unified Above-The-Fold Hero on Seamless Cream Ground (--bg) */}
      <section style={{ backgroundColor: "var(--bg)", borderBottom: "1px solid var(--line)" }}>
        {/* Responsive Hero Banner trimmed of blank lower void on mobile & sized cleanly for 1440/1920 */}
        <div className="bayan-hero-frame">
          <picture>
            <source
              type="image/avif"
              media="(max-width: 767px)"
              srcSet="/hero/bayan-hero-1080.avif"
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
              srcSet="/hero/bayan-hero-1080.webp"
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

        {/* Hero Copy & Primary CTA directly below banner on exact same --bg cream ground */}
        <div className="bayan-container pt-3 pb-7 md:pt-4 md:pb-8">
          <div className="mx-auto max-w-[540px] text-center">
            <p className="type-label m-0 mb-1.5" style={{ color: "var(--accent-text)" }}>
              أكاديمية بيان · إعداد وتأهيل معلمي اللغة العربية
            </p>
            <h1
              className="font-display m-0 text-[30px] leading-[36px] font-bold md:text-[38px] md:leading-[44px]"
              style={{ color: "var(--ink)" }}
            >
              منصّة أكاديمية بيان
            </h1>
            <p
              className="font-display mt-1 mb-2.5 text-[19px] leading-[26px] font-semibold md:text-[24px] md:leading-[32px]"
              style={{ color: "var(--accent-text)" }}
            >
              لتأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها
            </p>
            <p className="type-body-s mx-auto mb-5" style={{ color: "var(--ink-2)" }}>
              إعداد وتأهيل، وتدريب عملي على مهارات التدريس باحترافية. من هنا: التسجيل، ثم امتحان التأهيل، ثم الشهادة المعتمدة.
            </p>

            <div className="mx-auto flex max-w-[460px] flex-col gap-2.5 sm:flex-row">
              <Button variant="gold" fullWidth href="/signup">
                إنشاء حساب
              </Button>
              <Button variant="secondary" fullWidth href="/login">
                لديك حساب؟ تسجيل الدخول
              </Button>
            </div>

            <div
              className="mt-3.5 flex items-center justify-center gap-2"
              style={{ color: "var(--muted)" }}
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
            <div className="py-5">
              <div className="type-d1 tabular-nums" style={{ color: "var(--ink)" }}>
                ٤٠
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
          {/* مين إحنا */}
          <section id="about" className="mx-auto w-full max-w-[760px] scroll-mt-16">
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
          <section id="steps" className="mx-auto w-full max-w-[760px] scroll-mt-16">
            <h2 className="type-d3 m-0 mb-5" style={{ color: "var(--ink)" }}>
              المنصة في ثلاث خطوات
            </h2>
            <div className="flex flex-col gap-0">
              <div
                data-reveal="hidden"
                style={{ ["--reveal-delay" as string]: "0ms" }}
                className="bayan-card flex items-start gap-4"
              >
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

              <div aria-hidden="true" className="flex justify-center py-1">
                <svg width="2" height="22" viewBox="0 0 2 22">
                  <line
                    x1="1"
                    y1="0"
                    x2="1"
                    y2="22"
                    stroke="var(--accent)"
                    strokeWidth="2"
                    className="bayan-march-line"
                  />
                </svg>
              </div>

              <div
                data-reveal="hidden"
                style={{ ["--reveal-delay" as string]: "260ms" }}
                className="bayan-card flex items-start gap-4"
              >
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

              <div aria-hidden="true" className="flex justify-center py-1">
                <svg width="2" height="22" viewBox="0 0 2 22">
                  <line
                    x1="1"
                    y1="0"
                    x2="1"
                    y2="22"
                    stroke="var(--accent)"
                    strokeWidth="2"
                    className="bayan-march-line"
                  />
                </svg>
              </div>

              <div
                data-reveal="hidden"
                style={{ ["--reveal-delay" as string]: "520ms" }}
                className="bayan-card flex items-start gap-4"
              >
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
                    شهادة صادرة عن الأكاديمية برقم تحقّق دائم، تُستخرج ملف{" "}
                    <span className="ltr-inline" dir="ltr">
                      PDF
                    </span>{" "}
                    أو صورة، وتُقدَّم إلى أي جهة تطلبها.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* لماذا المنصة */}
          <section className="mx-auto w-full max-w-[760px]">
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
          <div className="mx-auto w-full max-w-[760px]">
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
          </div>

          {/* مميزات المنصة — ALL 6 cards populated with real inert UI mocks */}
          <section id="features" className="w-full scroll-mt-16">
            <h2 className="type-d3 m-0 mb-6" style={{ color: "var(--ink)" }}>
              مميزات المنصة
            </h2>
            <div className="grid grid-cols-1 gap-[24px] md:grid-cols-3">
              {/* 1. Mock: Phone receiving WhatsApp OTP */}
              <div
                data-reveal="hidden"
                style={{ ["--reveal-delay" as string]: FEATURE_STAGGER[0] }}
                className="bayan-card flex flex-col justify-between gap-4"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none flex aspect-[16/10] w-full flex-col justify-between overflow-hidden p-3 select-none"
                  style={{
                    borderRadius: "14px",
                    border: "1px solid var(--line)",
                    backgroundColor: "var(--surface-2)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="type-micro font-semibold" style={{ color: "var(--ink)" }}>
                      أكاديمية بيان
                    </span>
                    <span
                      className="bayan-chip"
                      style={{ backgroundColor: "var(--wa-bg)", color: "var(--wa-ink)" }}
                    >
                      واتساب
                    </span>
                  </div>
                  <div
                    className="p-2.5"
                    style={{
                      backgroundColor: "var(--wa-bg)",
                      border: "1px solid var(--wa-line)",
                      borderRadius: "14px",
                    }}
                  >
                    <div className="type-micro" style={{ color: "var(--wa-ink)" }}>
                      كود التفعيل الخاص بك:
                    </div>
                    <div
                      className="ltr-inline mt-1 font-display text-[18px] font-bold tabular-nums"
                      dir="ltr"
                      style={{ color: "var(--ink)" }}
                    >
                      4 8 2 9 1 5
                      <span className="bayan-cursor-blink">|</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1" style={{ color: "var(--muted)" }}>
                    <span className="bayan-typing-dot h-1.5 w-1.5 rounded-full bg-current" />
                    <span className="bayan-typing-dot h-1.5 w-1.5 rounded-full bg-current" />
                    <span className="bayan-typing-dot h-1.5 w-1.5 rounded-full bg-current" />
                  </div>
                </div>
                <div>
                  <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    تسجيل في دقيقتين
                  </h3>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    الاسم ورقم الهاتف وكلمة السر، وكود من ستة أرقام على واتساب، والحساب يعمل فور إدخال الكود.
                  </p>
                </div>
              </div>

              {/* 2. Mock: Exam Question Screen */}
              <div
                data-reveal="hidden"
                style={{ ["--reveal-delay" as string]: FEATURE_STAGGER[1] }}
                className="bayan-card flex flex-col justify-between gap-4"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none flex aspect-[16/10] w-full flex-col justify-between overflow-hidden p-3 select-none"
                  style={{
                    borderRadius: "14px",
                    border: "1px solid var(--line)",
                    backgroundColor: "var(--bg)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="type-micro tabular-nums" style={{ color: "var(--muted)" }}>
                      ١ من ٤٠
                    </span>
                    <span
                      className="ltr-inline type-micro flex items-center gap-1 px-2 py-0.5 tabular-nums"
                      dir="ltr"
                      style={{
                        backgroundColor: "var(--surface)",
                        color: "var(--ink)",
                        borderRadius: "999px",
                      }}
                    >
                      <ClockIcon size={12} />
                      48:20
                    </span>
                  </div>
                  <div className="type-micro font-semibold" style={{ color: "var(--ink)" }}>
                    أي الأنشطة التالية أنسب لمستوى A2؟
                  </div>
                  <div className="flex flex-col gap-1">
                    <div
                      className="type-micro px-2.5 py-1"
                      style={{
                        borderRadius: "14px",
                        backgroundColor: "var(--brand)",
                        color: "var(--brand-ink)",
                      }}
                    >
                      استماع لحوار يومي قصير
                    </div>
                    <div
                      className="type-micro px-2.5 py-1"
                      style={{
                        borderRadius: "14px",
                        backgroundColor: "var(--surface)",
                        color: "var(--ink-2)",
                        border: "1px solid var(--line)",
                      }}
                    >
                      نقد أدبي مطوّل
                    </div>
                    <div
                      className="type-micro px-2.5 py-1"
                      style={{
                        borderRadius: "14px",
                        backgroundColor: "var(--surface)",
                        color: "var(--ink-2)",
                        border: "1px solid var(--line)",
                      }}
                    >
                      ترجمة نصوص فلسفية
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    امتحان من أي جهاز
                  </h3>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    أربعون سؤالًا في ستين دقيقة، والوقت والتقدّم ظاهران دائمًا، والإجابات تُحفظ أثناء الكتابة.
                  </p>
                </div>
              </div>

              {/* 3. Mock: Result Screen */}
              <div
                data-reveal="hidden"
                style={{ ["--reveal-delay" as string]: FEATURE_STAGGER[2] }}
                className="bayan-card flex flex-col justify-between gap-4"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none flex aspect-[16/10] w-full flex-col justify-between overflow-hidden p-3 select-none"
                  style={{
                    borderRadius: "14px",
                    border: "1px solid var(--line)",
                    backgroundColor: "var(--bg)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="type-micro font-semibold" style={{ color: "var(--ink)" }}>
                      نتيجة الامتحان
                    </span>
                    <span
                      className="bayan-chip"
                      style={{ backgroundColor: "var(--ok-bg)", color: "var(--ok)" }}
                    >
                      ناجحة
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <div className="font-display text-[28px] leading-[32px] font-bold tabular-nums" style={{ color: "var(--ink)" }}>
                      88%
                    </div>
                    <div className="type-micro tabular-nums" style={{ color: "var(--muted)" }}>
                      ٣٥ من ٤٠ صحيحة
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div
                      className="h-[6px] w-full overflow-hidden"
                      style={{ backgroundColor: "var(--surface-3)", borderRadius: "999px" }}
                    >
                      <div
                        className="h-full"
                        style={{ width: "88%", backgroundColor: "var(--brand)", borderRadius: "999px" }}
                      />
                    </div>
                    <div className="flex items-center justify-between type-micro" style={{ color: "var(--muted)" }}>
                      <span>درجة النجاح: 60%</span>
                      <span>شهادة جاهزة</span>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    نتيجة بعد التسليم
                  </h3>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    تصحيح آلي للأسئلة الاختيارية فور التسليم، والدرجة تظهر برقمها وبنسبة النجاح.
                  </p>
                </div>
              </div>

              {/* 4. Mock: Certificate */}
              <div
                data-reveal="hidden"
                style={{ ["--reveal-delay" as string]: FEATURE_STAGGER[3] }}
                className="bayan-card flex flex-col justify-between gap-4"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none flex aspect-[16/10] w-full flex-col items-center justify-between overflow-hidden p-3 text-center select-none"
                  style={{
                    borderRadius: "14px",
                    border: "1px solid var(--accent)",
                    backgroundColor: "var(--surface)",
                  }}
                >
                  <Image src="/logo.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
                  <div>
                    <div className="font-cert text-[18px] leading-[26px]" style={{ color: "var(--ink)" }}>
                      سارة عبد الرحمن
                    </div>
                    <div className="type-micro" style={{ color: "var(--accent-text)" }}>
                      شهادة إتمام معتمدة
                    </div>
                  </div>
                  <div
                    className="flex w-full items-center justify-between pt-1"
                    style={{ borderTop: "1px solid var(--line)" }}
                  >
                    <span className="ltr-inline type-micro tabular-nums" dir="ltr" style={{ color: "var(--muted)" }}>
                      BYN-2026-0412
                    </span>
                    <span className="ltr-inline type-micro tabular-nums" dir="ltr" style={{ color: "var(--muted)" }}>
                      326X3XYB6AA2
                    </span>
                  </div>
                </div>
                <div>
                  <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    شهادة رقمية
                  </h3>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    تصدر باسم الأكاديمية والمركز، وتُحمَّل ملف{" "}
                    <span className="ltr-inline" dir="ltr">
                      PDF
                    </span>{" "}
                    وصورة، وتحمل رقم تحقّق دائمًا.
                  </p>
                </div>
              </div>

              {/* 5. Mock: Public Verification Page */}
              <div
                data-reveal="hidden"
                style={{ ["--reveal-delay" as string]: FEATURE_STAGGER[4] }}
                className="bayan-card flex flex-col justify-between gap-4"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none flex aspect-[16/10] w-full flex-col justify-between overflow-hidden p-3 select-none"
                  style={{
                    borderRadius: "14px",
                    border: "1px solid var(--line)",
                    backgroundColor: "var(--surface-2)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="type-micro font-semibold" style={{ color: "var(--ink)" }}>
                      التحقّق العام
                    </span>
                    <span
                      className="bayan-chip"
                      style={{ backgroundColor: "var(--ok-bg)", color: "var(--ok)" }}
                    >
                      صحيحة ومعتمدة
                    </span>
                  </div>
                  <div
                    className="p-2"
                    style={{
                      backgroundColor: "var(--surface)",
                      border: "1px solid var(--line)",
                      borderRadius: "14px",
                    }}
                  >
                    <div className="type-micro font-semibold" style={{ color: "var(--ink)" }}>
                      سارة عبد الرحمن محمد
                    </div>
                    <div className="type-micro mt-0.5" style={{ color: "var(--muted)" }}>
                      تأهيل معلمات العربية · 92%
                    </div>
                  </div>
                  <div className="flex items-center justify-between type-micro" style={{ color: "var(--muted)" }}>
                    <span className="ltr-inline tabular-nums" dir="ltr">
                      /c/326X3XYB6AA2
                    </span>
                    <span>المركز البريطاني</span>
                  </div>
                </div>
                <div>
                  <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    تحقّق من أي شهادة
                  </h3>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    صفحة عامة يفتحها أي جهة من رابط واحد، وتؤكد صحة الشهادة واسم صاحبتها ودرجتها.
                  </p>
                </div>
              </div>

              {/* 6. Mock: Admin Tracking Dashboard */}
              <div
                data-reveal="hidden"
                style={{ ["--reveal-delay" as string]: FEATURE_STAGGER[5] }}
                className="bayan-card flex flex-col justify-between gap-4"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none flex aspect-[16/10] w-full flex-col justify-between overflow-hidden p-3 select-none"
                  style={{
                    borderRadius: "14px",
                    border: "1px solid var(--line)",
                    backgroundColor: "var(--bg)",
                  }}
                >
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    <div
                      className="p-1.5"
                      style={{ backgroundColor: "var(--surface)", borderRadius: "14px", border: "1px solid var(--line)" }}
                    >
                      <div className="type-micro tabular-nums font-bold" style={{ color: "var(--ink)" }}>
                        248
                      </div>
                      <div className="type-micro" style={{ color: "var(--muted)", fontSize: "9px" }}>
                        المتقدمون
                      </div>
                    </div>
                    <div
                      className="p-1.5"
                      style={{ backgroundColor: "var(--surface)", borderRadius: "14px", border: "1px solid var(--line)" }}
                    >
                      <div className="type-micro tabular-nums font-bold" style={{ color: "var(--ok)" }}>
                        84%
                      </div>
                      <div className="type-micro" style={{ color: "var(--muted)", fontSize: "9px" }}>
                        النجاح
                      </div>
                    </div>
                    <div
                      className="p-1.5"
                      style={{ backgroundColor: "var(--surface)", borderRadius: "14px", border: "1px solid var(--line)" }}
                    >
                      <div className="type-micro tabular-nums font-bold" style={{ color: "var(--accent-text)" }}>
                        96
                      </div>
                      <div className="type-micro" style={{ color: "var(--muted)", fontSize: "9px" }}>
                        الشهادات
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <div
                      className="flex items-center justify-between px-2.5 py-1"
                      style={{ backgroundColor: "var(--surface)", borderRadius: "14px", border: "1px solid var(--line)" }}
                    >
                      <span className="type-micro" style={{ color: "var(--ink)" }}>
                        فاطمة علي
                      </span>
                      <span className="type-micro font-semibold tabular-nums" style={{ color: "var(--ok)" }}>
                        94%
                      </span>
                    </div>
                    <div
                      className="flex items-center justify-between px-2.5 py-1"
                      style={{ backgroundColor: "var(--surface)", borderRadius: "14px", border: "1px solid var(--line)" }}
                    >
                      <span className="type-micro" style={{ color: "var(--ink)" }}>
                        رحمة أحمد
                      </span>
                      <span className="type-micro" style={{ color: "var(--warn)" }}>
                        قيد المراجعة
                      </span>
                    </div>
                  </div>
                </div>
                <div>
                  <h3 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    متابعة من الأكاديمية
                  </h3>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    لوحة واحدة للإدارة: المتقدمات، وبناء الامتحان، والنتائج، وإصدار الشهادات.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* إيه اللي بيميزنا */}
          <section className="w-full">
            <h2 className="type-d3 m-0 mb-6" style={{ color: "var(--ink)" }}>
              إيه اللي بيميزنا
            </h2>
            <div className="grid grid-cols-1 gap-[24px] md:grid-cols-2">
              {[
                {
                  num: "01",
                  title: "إعداد وتأهيل، لا امتحان وخلاص",
                  body: "الأكاديمية تُعدّ معلمات العلوم الشرعية وتؤهلهن، والامتحان يقيس جاهزيتهن بعد الإعداد.",
                },
                {
                  num: "02",
                  title: "تدريب عملي على مهارات التدريس",
                  body: "إعداد في المادة الشرعية وطريقة تدريسها معًا، لا حفظ للمتن فقط.",
                },
                {
                  num: "03",
                  title: "شهادة تُعرض على سوق العمل",
                  body: "«تؤهلك لسوق العمل وتوفر لكِ فرص عمل»: الشهادة وثيقة تُقدَّم لجهة عمل، لا شهادة حضور.",
                },
                {
                  num: "04",
                  title: "تحقّق موثّق",
                  body: "كل شهادة برقم تحقّق وصفحة عامة، فلا يدّعي أحد شهادة لم يحصل عليها، ولا تُشكَّك شهادة صحيحة.",
                },
              ].map((item, idx) => (
                <div
                  key={item.num}
                  data-reveal="hidden"
                  style={{
                    ["--reveal-delay" as string]: `${(idx % 2) * 260}ms`,
                    borderInlineStart: "3px solid var(--accent)",
                    paddingInlineStart: "16px",
                  }}
                >
                  <div className="type-label tabular-nums" style={{ color: "var(--accent-text)" }}>
                    {item.num}
                  </div>
                  <h3 className="type-t2 m-0 mt-1" style={{ color: "var(--ink)" }}>
                    {item.title}
                  </h3>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* الشهادة على الصفحة */}
          <section
            id="certificate"
            data-reveal="hidden"
            style={{ ["--reveal-delay" as string]: "0ms" }}
            className="mx-auto w-full max-w-[1120px] scroll-mt-16 py-[40px] md:py-[96px]"
          >
            <div className="mb-6 text-center">
              <h2 className="type-d2 m-0" style={{ color: "var(--ink)" }}>
                الشهادة
              </h2>
              <p className="type-body-s m-0 mt-2" style={{ color: "var(--muted)" }}>
                شهادة صادرة عن الأكاديمية بالتعاون مع المركز البريطاني للغات، برقم تحقّق دائم.
              </p>
            </div>

            <CertificateShowcaseClient
              serialNumber="BYN-2026-0412"
              verificationCode="326X3XYB6AA2"
            />

            <div
              className="mx-auto mt-6 grid max-w-[760px] grid-cols-1 gap-4 pt-5 text-center sm:grid-cols-3"
              style={{ borderTop: "1px solid var(--line)" }}
            >
              <div>
                <div className="type-micro" style={{ color: "var(--muted)" }}>
                  الرقم التسلسلي
                </div>
                <div className="ltr-inline type-t2 tabular-nums" dir="ltr" style={{ color: "var(--ink)" }}>
                  BYN-2026-0412
                </div>
              </div>
              <div>
                <div className="type-micro" style={{ color: "var(--muted)" }}>
                  كود التحقّق
                </div>
                <div className="ltr-inline type-t2 tabular-nums" dir="ltr" style={{ color: "var(--ink)" }}>
                  326X3XYB6AA2
                </div>
              </div>
              <div>
                <Link
                  href="/c/326X3XYB6AA2"
                  className="type-body-s font-semibold underline"
                  style={{ color: "var(--link)" }}
                >
                  أي جهة تفتح الرابط ده تتأكد إن الشهادة صحيحة.
                </Link>
              </div>
            </div>
          </section>

          {/* أسئلة سريعة */}
          <section id="faq" className="mx-auto w-full max-w-[760px] scroll-mt-16">
            <h2 className="type-d3 m-0 mb-5" style={{ color: "var(--ink)" }}>
              أسئلة سريعة
            </h2>
            <div className="bayan-card overflow-hidden p-0">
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
            <Image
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
