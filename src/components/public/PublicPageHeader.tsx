import React from "react";
import Link from "next/link";

export function PublicPageHeader({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <section
      className="py-8 md:py-10"
      style={{
        backgroundColor: "var(--surface)",
        borderBottom: "1px solid var(--line)",
      }}
    >
      <div className="bayan-container">
        <div className="mx-auto max-w-[760px]">
          <Link
            href="/"
            className="type-label inline-block no-underline hover:underline"
            style={{ color: "var(--link)" }}
          >
            ← العودة للصفحة الرئيسية
          </Link>
          <div className="type-label mt-4 mb-1.5" style={{ color: "var(--accent-text)" }}>
            {eyebrow}
          </div>
          <h1 className="type-d2 m-0" style={{ color: "var(--ink)" }}>
            {title}
          </h1>
          <p className="type-body-s m-0 mt-2 max-w-[620px]" style={{ color: "var(--muted)" }}>
            {subtitle}
          </p>
        </div>
      </div>
    </section>
  );
}
