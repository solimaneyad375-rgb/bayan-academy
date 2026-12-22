import React from "react";
import { headers } from "next/headers";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { AlertIcon, CheckCircleIcon } from "@/components/ui/Icons";
import { db } from "@/lib/db";
import { checkAndIncrementRateLimit } from "@/lib/rate-limit";
import { CertificateSheet } from "@/components/certificate/CertificateSheet";

export default async function PublicCertificateVerificationPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const cleanCode = decodeURIComponent(code).trim();

  const headerList = await headers();
  const ip =
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerList.get("x-real-ip") ||
    "unknown";

  const rate = await checkAndIncrementRateLimit(`public_verify:${ip}`, 60, 60);

  if (!rate.allowed) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: "var(--bg)" }}>
        <TopBar title="التحقق من الشهادة" logoHref="/" />
        <main className="bayan-container py-10">
          <div className="mx-auto max-w-[460px]">
            <Card title="طلبات متكررة" body="تم تجاوز الحد المسموح به للتحقق. يرجى الانتظار دقيقة ثم المحاولة مجددًا." />
          </div>
        </main>
      </div>
    );
  }

  // Only select verification-required fields (never expose user secrets or sensitive records)
  const cert = await db.certificate.findFirst({
    where: {
      OR: [
        { verificationCode: cleanCode },
        { serialNumber: cleanCode },
      ],
    },
    select: {
      serialNumber: true,
      verificationCode: true,
      revision: true,
      candidateName: true,
      examTitle: true,
      scorePercentage: true,
      issuedAt: true,
      issuedByName: true,
      issuedByTitle: true,
      partnerName: true,
      status: true,
    },
  });

  if (!cert) {
    return (
      <div className="min-h-screen" style={{ backgroundColor: "var(--bg)" }}>
        <TopBar
          title="التحقق من الشهادة"
          logoHref="/"
          action={
            <Button variant="secondary" href="/" className="h-[40px] px-4 text-[13px]">
              الرئيسية
            </Button>
          }
        />
        <main className="bayan-container py-10">
          <div className="mx-auto max-w-[460px]">
            <Card className="text-center">
              <div className="mb-3 flex justify-center" style={{ color: "var(--danger)" }}>
                <AlertIcon size={28} />
              </div>
              <h1 className="type-t1 m-0" style={{ color: "var(--ink)" }}>
                لم يتم العثور على شهادة مطابقة
              </h1>
              <p className="type-body-s mt-2 mb-0" style={{ color: "var(--muted)" }}>
                رمز التحقق{" "}
                <span className="ltr-inline tabular-nums font-semibold" dir="ltr">
                  {cleanCode}
                </span>{" "}
                غير مسجل لدينا أو تم إدخاله بشكل غير صحيح.
              </p>
              <div className="mt-5">
                <Button variant="secondary" href="/" fullWidth>
                  العودة للصفحة الرئيسية
                </Button>
              </div>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  const isRevoked = cert.status === "REVOKED";
  const issueDate = new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(cert.issuedAt);

  return (
    <div className="min-h-screen pb-10" style={{ backgroundColor: "var(--bg)" }}>
      <TopBar
        title="التحقق من الشهادة"
        logoHref="/"
        action={
          <Button variant="secondary" href="/" className="h-[40px] px-4 text-[13px]">
            أكاديمية بيان
          </Button>
        }
      />

      <main className="bayan-container py-6">
        <div className="mx-auto flex max-w-[820px] flex-col gap-5">
          {/* Verification Status Banner */}
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span style={{ color: isRevoked ? "var(--danger)" : "var(--ok)" }}>
                  {isRevoked ? <AlertIcon size={24} /> : <CheckCircleIcon size={24} />}
                </span>
                <div>
                  <h1 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                    {isRevoked ? "هذه الشهادة ملغاة" : "الشهادة صحيحة ومعتمدة"}
                  </h1>
                  <p className="type-body-s m-0" style={{ color: "var(--muted)" }}>
                    إصدار أكاديمية بيان بالتعاون مع {cert.partnerName}
                  </p>
                </div>
              </div>
              <Chip tone={isRevoked ? "danger" : "ok"}>
                {isRevoked ? "ملغاة" : `معتمدة · نسخة ${cert.revision}`}
              </Chip>
            </div>

            <div
              className="mt-4 grid grid-cols-1 gap-3 pt-4 sm:grid-cols-2"
              style={{ borderTop: "1px solid var(--line)" }}
            >
              <div>
                <div className="type-micro" style={{ color: "var(--muted)" }}>
                  اسم الحاملة للشهادة
                </div>
                <div className="type-t2" style={{ color: "var(--ink)" }}>
                  {cert.candidateName}
                </div>
              </div>
              <div>
                <div className="type-micro" style={{ color: "var(--muted)" }}>
                  الامتحان
                </div>
                <div className="type-body-s font-semibold" style={{ color: "var(--ink)" }}>
                  {cert.examTitle}
                </div>
              </div>
              <div>
                <div className="type-micro" style={{ color: "var(--muted)" }}>
                  التقدير
                </div>
                <div className="type-t2 tabular-nums" style={{ color: "var(--ink)" }}>
                  {Math.round(cert.scorePercentage)}%
                </div>
              </div>
              <div>
                <div className="type-micro" style={{ color: "var(--muted)" }}>
                  تاريخ الإصدار
                </div>
                <div className="type-body-s" style={{ color: "var(--ink)" }}>
                  {issueDate}
                </div>
              </div>
            </div>
          </Card>

          {/* Compact Certificate Preview */}
          <CertificateSheet
            compact
            candidateName={cert.candidateName}
            examTitle={cert.examTitle}
            scorePercentage={cert.scorePercentage}
            issuedAt={cert.issuedAt}
            directorName={cert.issuedByName}
            directorTitle={cert.issuedByTitle}
            partnerName={cert.partnerName}
            serialNumber={cert.serialNumber}
            verificationCode={cert.verificationCode || cert.serialNumber}
          />
        </div>
      </main>
    </div>
  );
}
