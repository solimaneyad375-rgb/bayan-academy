import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser, isAdminRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { CertificateSheet } from "@/components/certificate/CertificateSheet";
import { CertificateActions } from "./CertificateActions";

export default async function CertificateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const cert = await db.certificate.findUnique({
    where: { id },
    include: { candidate: true },
  });

  if (!cert || (!isAdminRole(user.role) && cert.candidate.userId !== user.id)) {
    redirect("/certificates");
  }

  const verificationCode = cert.verificationCode || cert.serialNumber;
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://bayan-academy-psi.vercel.app";
  const verificationUrl = `${origin}/c/${verificationCode}`;

  return (
    <div className="min-h-screen pb-10" style={{ backgroundColor: "var(--bg)" }}>
      <TopBar title="الشهادة" logoHref="/home" />

      <main className="bayan-container py-6">
        <div className="mx-auto flex max-w-[900px] flex-col gap-5">
          <CertificateSheet
            candidateName={cert.candidateName}
            examTitle={cert.examTitle}
            scorePercentage={cert.scorePercentage}
            issuedAt={cert.issuedAt}
            directorName={cert.issuedByName}
            directorTitle={cert.issuedByTitle}
            partnerName={cert.partnerName}
            serialNumber={cert.serialNumber}
            verificationCode={verificationCode}
          />

          <CertificateActions
            certificateId={cert.id}
            serialNumber={cert.serialNumber}
            verificationUrl={verificationUrl}
          />

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="type-label" style={{ color: "var(--muted)" }}>
                كود التحقق الدائم
              </span>
              <span className="ltr-inline type-t2 tabular-nums font-bold" dir="ltr" style={{ color: "var(--ink)" }}>
                {verificationCode}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="type-label" style={{ color: "var(--muted)" }}>
                رابط التحقق العام
              </span>
              <span className="ltr-inline type-body-s break-all" dir="ltr" style={{ color: "var(--link)" }}>
                {verificationUrl}
              </span>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
