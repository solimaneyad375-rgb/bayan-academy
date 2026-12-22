import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureCandidateProfile } from "@/lib/exam";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { Empty } from "@/components/ui/Empty";
import { AwardIcon, DownloadIcon, ImageIcon, UserIcon } from "@/components/ui/Icons";

export default async function CertificatesPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = await ensureCandidateProfile(user.id);
  const certificates = await db.certificate.findMany({
    where: { candidateId: profile.id, status: "ISSUED" },
    orderBy: { issuedAt: "desc" },
  });

  return (
    <div className="pb-[88px]">
      <TopBar
        title="الشهادات"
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
        <div className="mx-auto flex max-w-[760px] flex-col gap-4">
          {certificates.length === 0 ? (
            <Empty
              icon={<AwardIcon size={28} />}
              title="لا توجد شهادات صادرة بعد"
              description="تصدر شهادتك المعتمدة تلقائيًا عند اجتياز الامتحان."
              actionLabel="الانتقال إلى الامتحانات"
              actionHref="/exams"
            />
          ) : (
            certificates.map((cert) => {
              const dateStr = new Intl.DateTimeFormat("ar-EG", {
                day: "numeric",
                month: "long",
                year: "numeric",
              }).format(cert.issuedAt);

              return (
                <Card
                  key={cert.id}
                  leadingAccent
                  eyebrow={
                    <span className="ltr-inline tabular-nums" dir="ltr">
                      {cert.serialNumber}
                    </span>
                  }
                  title={cert.examTitle}
                  body={`تاريخ الإصدار: ${dateStr} · الدرجة: ${Math.round(cert.scorePercentage)}%`}
                  footer={
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2">
                        <Chip tone="gold">معتمدة</Chip>
                        <Link
                          href={`/certificates/${cert.id}`}
                          className="type-label underline"
                          style={{ color: "var(--link)" }}
                        >
                          معاينة الشهادة
                        </Link>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant="primary"
                          href={`/api/certificates/${cert.id}/pdf`}
                          className="h-[42px] px-4 text-[13px]"
                        >
                          <DownloadIcon size={16} />
                          <span>تنزيل PDF</span>
                        </Button>
                        <Button
                          variant="secondary"
                          href={`/api/certificates/${cert.id}/png`}
                          className="h-[42px] px-4 text-[13px]"
                        >
                          <ImageIcon size={16} />
                          <span>حفظ صورة</span>
                        </Button>
                      </div>
                    </div>
                  }
                />
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
