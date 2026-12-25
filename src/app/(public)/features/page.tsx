import React from "react";
import { TopBar } from "@/components/ui/TopBar";
import { Button } from "@/components/ui/Button";
import { CheckCircleIcon, ClockIcon } from "@/components/ui/Icons";
import { LandingMotion } from "@/components/landing/LandingMotion";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";

const FEATURE_STAGGER = ["0ms", "260ms", "520ms", "0ms", "260ms", "520ms"];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}>
      <LandingMotion />

      <TopBar
        title="أكاديمية بيان"
        subtitle="لتأهيل معلمات اللغة العربية"
        logoHref="/"
        publicNav
      />

      <PublicPageHeader
        eyebrow="المميزات"
        title="مميزات المنصة"
        subtitle="كل ما تحتاجه المتقدمة والإدارة في مكان واحد من التسجيل الفوري حتى الشهادة الموثقة."
      />

      <main className="bayan-container flex-1 py-[40px] md:py-[64px]">
        <div className="flex flex-col gap-[48px] md:gap-[64px]">
          <section className="w-full">
            <div className="grid grid-cols-1 gap-[24px] md:grid-cols-3">
              {/* 1. Mock: Instant Signup */}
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
                      style={{ backgroundColor: "var(--ok-bg)", color: "var(--ok)" }}
                    >
                      دخول فوري
                    </span>
                  </div>
                  <div
                    className="flex items-center gap-2 p-2.5"
                    style={{
                      backgroundColor: "var(--surface)",
                      border: "1px solid var(--line)",
                      borderRadius: "14px",
                    }}
                  >
                    <span style={{ color: "var(--ok)" }}>
                      <CheckCircleIcon size={18} />
                    </span>
                    <div className="type-micro font-semibold" style={{ color: "var(--ink)" }}>
                      تم إنشاء الحساب وفتحه مباشرة
                    </div>
                  </div>
                  <div className="type-micro" style={{ color: "var(--muted)" }}>
                    الانتقال التلقائي إلى صفحة الامتحانات...
                  </div>
                </div>
                <div>
                  <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    تسجيل فوري في خطوة واحدة
                  </h2>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    الاسم ورقم الموبايل وكلمة السر، والحساب يُنشأ ويُفتح فور الضغط على عمل حساب دون أي انتظار.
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
                      ١ من ٣٦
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
                  </div>
                </div>
                <div>
                  <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    امتحان من أي جهاز
                  </h2>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    ستة وثلاثون سؤالًا في ستين دقيقة، والوقت والتقدّم ظاهران دائمًا، والإجابات تُحفظ تلقائيًا.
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
                    <div className="ltr-inline font-display text-[26px] leading-[32px] font-bold tabular-nums" dir="ltr" style={{ color: "var(--ink)" }}>
                      32 / 36
                    </div>
                    <div className="type-micro tabular-nums" style={{ color: "var(--muted)" }}>
                      درجة النجاح: 25 من 36
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div
                      className="h-[6px] w-full overflow-hidden"
                      style={{ backgroundColor: "var(--surface-3)", borderRadius: "999px" }}
                    >
                      <div
                        className="h-full"
                        style={{ width: "89%", backgroundColor: "var(--brand)", borderRadius: "999px" }}
                      />
                    </div>
                    <div className="type-micro" style={{ color: "var(--muted)" }}>
                      الشهادة تصدر فور اجتياز الامتحان
                    </div>
                  </div>
                </div>
                <div>
                  <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    تصحيح فوري بعد التسليم
                  </h2>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    تُصحَّح الأسئلة تلقائيًا على الخادم فور التسليم، وتظهر النتيجة من ٣٦ مباشرة.
                  </p>
                </div>
              </div>

              {/* 4. Mock: Official British Center Certificate Summary */}
              <div
                data-reveal="hidden"
                style={{ ["--reveal-delay" as string]: FEATURE_STAGGER[3] }}
                className="bayan-card flex flex-col justify-between gap-4"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none flex aspect-[16/10] w-full flex-col justify-between overflow-hidden p-3 select-none"
                  style={{
                    borderRadius: "14px",
                    border: "1px solid var(--accent)",
                    backgroundColor: "var(--surface)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="type-micro font-semibold" style={{ color: "var(--ink)" }}>
                      British Center for Languages
                    </span>
                    <span
                      className="bayan-chip"
                      style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent-ink)" }}
                    >
                      A4 معتمدة
                    </span>
                  </div>
                  <div className="text-center">
                    <div className="type-micro font-semibold" style={{ color: "var(--ink)" }}>
                      Certificate of Completion
                    </div>
                    <div className="ltr-inline type-micro tabular-nums" dir="ltr" style={{ color: "var(--danger)" }}>
                      Final Grade: 32 / 36
                    </div>
                  </div>
                  <div
                    className="flex w-full items-center justify-between pt-1"
                    style={{ borderTop: "1px solid var(--line)" }}
                  >
                    <span className="ltr-inline type-micro tabular-nums" dir="ltr" style={{ color: "var(--muted)" }}>
                      BC-2026-XXXXXX
                    </span>
                    <span className="type-micro" style={{ color: "var(--muted)" }}>
                      نسخة طباعة A4
                    </span>
                  </div>
                </div>
                <div>
                  <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    شهادة رسمية معتمدة
                  </h2>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    تصدر بالتصميم الرسمي للمركز البريطاني للغات برقم شهادة فريد وحفظ مباشر بصيغة PDF.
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
                      Student Full Name
                    </div>
                    <div className="ltr-inline type-micro mt-0.5 tabular-nums" dir="ltr" style={{ color: "var(--muted)" }}>
                      32 / 36 · BC-2026-000001
                    </div>
                  </div>
                  <div className="flex items-center justify-between type-micro" style={{ color: "var(--muted)" }}>
                    <span className="ltr-inline tabular-nums" dir="ltr">
                      /c/CODE
                    </span>
                    <span>المركز البريطاني</span>
                  </div>
                </div>
                <div>
                  <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    تحقّق من أي شهادة
                  </h2>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    صفحة عامة يفتحها أي جهة من رابط واحد، وتعرض نفس الشهادة الرسمية وتؤكد صحتها.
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
                      <span className="ltr-inline type-micro font-semibold tabular-nums" dir="ltr" style={{ color: "var(--ok)" }}>
                        34 / 36
                      </span>
                    </div>
                    <div
                      className="flex items-center justify-between px-2.5 py-1"
                      style={{ backgroundColor: "var(--surface)", borderRadius: "14px", border: "1px solid var(--line)" }}
                    >
                      <span className="type-micro" style={{ color: "var(--ink)" }}>
                        رحمة أحمد
                      </span>
                      <span className="ltr-inline type-micro font-semibold tabular-nums" dir="ltr" style={{ color: "var(--ok)" }}>
                        31 / 36
                      </span>
                    </div>
                  </div>
                </div>
                <div>
                  <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    متابعة من الأكاديمية
                  </h2>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    لوحة واحدة للإدارة: المتقدمات، وبناء الامتحان، والنتائج، وإصدار الشهادات.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* إيه اللي بيميزنا */}
          <section className="mx-auto w-full max-w-[960px]">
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

          <div className="mx-auto flex w-full max-w-[460px] flex-col gap-3 sm:flex-row">
            <Button variant="gold" fullWidth href="/signup">
              إنشاء حساب
            </Button>
            <Button variant="secondary" fullWidth href="/certificate">
              معاينة الشهادة
            </Button>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
