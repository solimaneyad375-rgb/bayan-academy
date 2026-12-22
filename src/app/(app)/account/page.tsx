import React from "react";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatLocalEgyptPhone } from "@/lib/validation";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { UserIcon } from "@/components/ui/Icons";
import { AccountControls } from "./AccountControls";

export default async function AccountPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const cookieStore = await cookies();
  const cookieTheme = cookieStore.get("bayan_theme")?.value;
  const initialTheme =
    cookieTheme === "light" || cookieTheme === "dark" || cookieTheme === "system"
      ? cookieTheme
      : user.themePreference === "LIGHT"
        ? "light"
        : user.themePreference === "DARK"
          ? "dark"
          : "system";

  const latestCert = user.candidateProfile
    ? await db.certificate.findFirst({
        where: { candidateId: user.candidateProfile.id, status: "ISSUED" },
        orderBy: { issuedAt: "desc" },
      })
    : null;

  const joinedDate = new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(user.createdAt);

  return (
    <div className="pb-[88px]">
      <TopBar
        title="حسابي"
        logoHref="/home"
        action={
          <Link
            href="/account"
            aria-label="حسابي"
            className="flex h-[38px] w-[38px] items-center justify-center no-underline"
            style={{
              backgroundColor: "var(--surface-2)",
              color: "var(--ink)",
              borderRadius: "14px",
            }}
          >
            <UserIcon size={20} />
          </Link>
        }
      />

      <main className="bayan-container py-6">
        <div className="mx-auto flex max-w-[460px] flex-col gap-5">
          <Card title="بيانات الحساب">
            <div className="mt-3 flex flex-col gap-3">
              <div className="flex items-center justify-between py-1" style={{ borderBottom: "1px solid var(--line)" }}>
                <span className="type-label" style={{ color: "var(--muted)" }}>
                  الاسم
                </span>
                <span className="type-body-s font-semibold" style={{ color: "var(--ink)" }}>
                  {user.fullName}
                </span>
              </div>
              <div className="flex items-center justify-between py-1" style={{ borderBottom: "1px solid var(--line)" }}>
                <span className="type-label" style={{ color: "var(--muted)" }}>
                  رقم الموبايل
                </span>
                <span className="ltr-inline type-body-s tabular-nums font-semibold" dir="ltr" style={{ color: "var(--ink)" }}>
                  {formatLocalEgyptPhone(user.phone) || user.email || "—"}
                </span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="type-label" style={{ color: "var(--muted)" }}>
                  تاريخ الانضمام
                </span>
                <span className="type-body-s" style={{ color: "var(--ink)" }}>
                  {joinedDate}
                </span>
              </div>
            </div>
          </Card>

          {latestCert?.verificationCode ? (
            <Card
              eyebrow="التحقّق العام"
              title="صفحة التحقّق من شهادتك"
              body={`الرقم التسلسلي: ${latestCert.serialNumber}`}
              footer={
                <Button variant="secondary" fullWidth href={`/c/${latestCert.verificationCode}`}>
                  فتح صفحة التحقّق العامة
                </Button>
              }
            />
          ) : null}

          <AccountControls initialTheme={initialTheme} />
        </div>
      </main>
    </div>
  );
}
