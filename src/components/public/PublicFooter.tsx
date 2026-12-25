import React from "react";
import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/", label: "الرئيسية" },
  { href: "/about", label: "عن الأكاديمية" },
  { href: "/steps", label: "الخطوات" },
  { href: "/features", label: "المميزات" },
  { href: "/certificate", label: "الشهادة" },
  { href: "/faq", label: "الأسئلة" },
];

export function PublicFooter() {
  return (
    <footer
      className="pt-6 pb-8 text-center md:pb-6"
      style={{
        backgroundColor: "var(--bg)",
        borderTop: "1px solid var(--line)",
      }}
    >
      <div className="bayan-container flex flex-col gap-3">
        <nav
          aria-label="روابط التذييل"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2"
        >
          {FOOTER_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="type-micro no-underline hover:underline"
              style={{ color: "var(--ink-2)" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex flex-col gap-1">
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
          <p className="type-micro m-0" style={{ color: "var(--muted)" }}>
            أُنشئ الموقع بواسطة المهندس أحمد وليد والمهندس إسلام سعد
          </p>
        </div>
      </div>
    </footer>
  );
}
