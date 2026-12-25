import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AttemptStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { formatLocalEgyptPhone } from "@/lib/validation";
import { formatExamScore } from "@/lib/score-format";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { Empty } from "@/components/ui/Empty";
import { ExamIcon } from "@/components/ui/Icons";
import { CandidateActionsClient } from "./CandidateActionsClient";

export default async function AdminCandidateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const profile = await db.candidateProfile.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
          status: true,
          createdAt: true,
        },
      },
      attempts: {
        include: {
          exam: true,
          certificates: { orderBy: { revision: "desc" } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!profile) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Link href="/admin/candidates" className="type-label no-underline" style={{ color: "var(--link)" }}>
            ← العودة لقائمة المتقدمين
          </Link>
          <h1 className="type-d2 m-0 mt-1" style={{ color: "var(--ink)" }}>
            {profile.user.fullName}
          </h1>
        </div>
      </div>

      <Card title="بيانات المتقدمة">
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <div className="type-micro" style={{ color: "var(--muted)" }}>
              رقم الموبايل
            </div>
            <div className="ltr-inline type-body-s tabular-nums font-semibold" dir="ltr" style={{ color: "var(--ink)" }}>
              {formatLocalEgyptPhone(profile.user.phone)}
            </div>
          </div>
          <div>
            <div className="type-micro" style={{ color: "var(--muted)" }}>
              رقم الملف
            </div>
            <div className="ltr-inline type-body-s tabular-nums font-semibold" dir="ltr" style={{ color: "var(--ink)" }}>
              {profile.fileNumber}
            </div>
          </div>
          <div>
            <div className="type-micro" style={{ color: "var(--muted)" }}>
              تاريخ الانضمام
            </div>
            <div className="type-body-s" style={{ color: "var(--ink)" }}>
              {new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(profile.user.createdAt)}
            </div>
          </div>
        </div>
      </Card>

      <h2 className="type-d3 m-0" style={{ color: "var(--ink)" }}>
        المحاولات والشهادات
      </h2>

      {profile.attempts.length === 0 ? (
        <Empty
          icon={<ExamIcon size={28} />}
          title="لا توجد محاولات مسجلة"
          description="لم تبدأ المتقدمة أي امتحان بعد."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {profile.attempts.map((attempt) => {
            const latestCert = attempt.certificates[0];
            const isLive = attempt.status === AttemptStatus.IN_PROGRESS;
            const scoreDisplay = formatExamScore({
              examId: attempt.examId,
              totalScore: attempt.totalScore,
              correctCount: attempt.correctCount,
              totalQuestions: attempt.totalQuestions,
              maxPossibleScore: attempt.maxPossibleScore,
              passingScore: attempt.exam.passingScore,
            });
            return (
              <Card
                key={attempt.id}
                title={attempt.exam.title}
                body={
                  isLive
                    ? "المحاولة قيد التنفيذ حاليًا — لا يمكن الاطلاع على الإجابات قبل التسليم."
                    : `الدرجة: ${scoreDisplay}${latestCert ? ` · رقم الشهادة: ${latestCert.serialNumber}` : ""}`
                }
                footer={
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Chip
                        tone={
                          attempt.status === AttemptStatus.PENDING_GRADING || isLive
                            ? "warn"
                            : attempt.passed
                              ? "ok"
                              : "danger"
                        }
                      >
                        {isLive
                          ? "قيد التنفيذ"
                          : attempt.status === AttemptStatus.PENDING_GRADING
                            ? "قيد المراجعة"
                            : attempt.passed
                              ? "ناجحة"
                              : "راسبة"}
                      </Chip>

                      {latestCert ? (
                        <Button
                          variant="primary"
                          href={`/certificate/${latestCert.id}`}
                          className="h-[36px] px-3 text-[12px]"
                        >
                          عرض الشهادة (طباعة / PDF)
                        </Button>
                      ) : null}

                      {latestCert?.verificationCode ? (
                        <Button
                          variant="quiet"
                          href={`/c/${latestCert.verificationCode}`}
                          className="h-[36px] px-3 text-[12px]"
                        >
                          التحقق (نسخة {latestCert.revision})
                        </Button>
                      ) : null}
                    </div>

                    {!isLive ? (
                      <CandidateActionsClient
                        candidateId={profile.id}
                        examId={attempt.examId}
                        attemptId={attempt.id}
                        passed={attempt.passed}
                        hasCertificate={Boolean(latestCert)}
                        retakeAllowed={attempt.retakeAllowed}
                      />
                    ) : null}
                  </div>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
