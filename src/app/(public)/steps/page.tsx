import React from "react";
import { TopBar } from "@/components/ui/TopBar";
import { Button } from "@/components/ui/Button";
import { LandingMotion } from "@/components/landing/LandingMotion";
import { PublicFooter } from "@/components/public/PublicFooter";
import { PublicPageHeader } from "@/components/public/PublicPageHeader";

export default function StepsPage() {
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
        eyebrow="الخطوات"
        title="المنصة في ثلاث خطوات"
        subtitle="مسار واضح من إنشاء الحساب حتى الامتحان واستلام الشهادة المعتمدة."
      />

      <main className="bayan-container flex-1 py-[40px] md:py-[64px]">
        <div className="mx-auto flex w-full max-w-[760px] flex-col gap-[40px]">
          <section>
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
                  <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    التسجيل
                  </h2>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    الاسم ورقم الموبايل وكلمة السر، ويُنشأ الحساب فور الضغط على إنشاء حساب دون انتظار موافقة أو تفعيل يدوي.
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
                  <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    امتحان التأهيل
                  </h2>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    امتحان إلكتروني بمحاولة واحدة، والوقت يُحتسب تلقائيًا. وتظهر النتيجة بعد التسليم.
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
                  <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    الشهادة
                  </h2>
                  <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
                    شهادة صادرة عن الأكاديمية برقم تحقّق دائم، تُستخرج ملف{" "}
                    <span className="ltr-inline" dir="ltr">
                      PDF
                    </span>{" "}
                    للطباعة، وتُقدَّم إلى أي جهة تطلبها.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Button variant="gold" fullWidth href="/signup">
              إنشاء حساب
            </Button>
            <Button variant="secondary" fullWidth href="/features">
              مميزات المنصة
            </Button>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
