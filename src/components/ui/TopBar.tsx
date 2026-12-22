import React from "react";
import Link from "next/link";

export function TopBar({
  title,
  subtitle,
  action,
  logoHref = "/",
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  logoHref?: string;
}) {
  return (
    <header
      className="sticky top-0 z-30 h-[56px] w-full"
      style={{
        backgroundColor: "var(--bg)",
        borderBottom: "1px solid var(--line)",
      }}
    >
      <div className="bayan-container flex h-full items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={logoHref} className="flex shrink-0 items-center gap-2.5 no-underline">
            <img
              src="/logo.png"
              alt="شعار أكاديمية بيان"
              width={34}
              height={34}
              className="h-[34px] w-[34px] shrink-0 object-contain"
              style={{ borderRadius: "14px" }}
            />
            <div className="min-w-0">
              <div className="type-t2 truncate" style={{ color: "var(--ink)" }}>
                {title}
              </div>
              {subtitle ? (
                <div className="type-micro truncate" style={{ color: "var(--muted)" }}>
                  {subtitle}
                </div>
              ) : null}
            </div>
          </Link>
        </div>

        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </header>
  );
}
