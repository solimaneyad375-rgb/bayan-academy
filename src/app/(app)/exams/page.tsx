import React from "react";
import { redirect } from "next/navigation";
import { AttemptStatus, ExamStatus } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { closeExpiredAttempts, ensureCandidateProfile } from "@/lib/exam";
import { formatExamScore } from "@/lib/score-format";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { Empty } from "@/components/ui/Empty";
import { ExamIcon } from "@/components/ui/Icons";
import { StartExamButton } from "@/components/app/StartExamButton";

export default async function ExamsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = await ensureCandidateProfile(user.id);
  await closeExpiredAttempts({ candidateId: profile.id });

  const [publishedExams, attempts] = await Promise.all([
    db.exam.findMany({
      where: { status: ExamStatus.PUBLISHED },
      include: { _count: { select: { questions: true } } },
      orderBy: { publishedAt: "desc" },
    }),
    db.examAttempt.findMany({
      where: { candidateId: profile.id },
      include: {
        exam: { include: { _count: { select: { questions: true } } } },
        certificates: { orderBy: { revision: "desc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const completedAttempts = attempts.filter(
    (a) => a.status === AttemptStatus.GRADED || a.status === AttemptStatus.PENDING_GRADING
  );
  const completedNonRetakeExamIds = new Set(
    completedAttempts.filter((a) => !a.retakeAllowed).map((a) => a.examId)
  );

  const availableExams = publishedExams.filter((ex) => !completedNonRetakeExamIds.has(ex.id));
  const activeAttemptByExam = new Map(
    attempts
      .filter((a) => a.status === AttemptStatus.IN_PROGRESS || a.status === AttemptStatus.NOT_STARTED)
      .map((a) => [a.examId, a])
  );

  return (
    <div className="pb-[88px]">
      <TopBar title="الامتحانات" logoHref="/home" />

      <main className="bayan-container py-6">
        <div className="mx-auto flex max-w-[760px] flex-col gap-7">
          {/* Group 1: المتاح */}
          <section>
            <h2 className="type-d3 m-0 mb-3" style={{ color: "var(--ink)" }}>
              المتاح
            </h2>
            {availableExams.length === 0 ? (
              <Empty
                icon={<ExamIcon size={28} />}
                title="لا توجد امتحانات متاحة حاليًا"
                description="عندما يتاح امتحان جديد أو يُفتح لك إعادة المحاولة سيظهر هنا."
                actionLabel="الرجوع للرئيسية"
                actionHref="/home"
              />
            ) : (
              <div className="flex flex-col gap-4">
                {availableExams.map((exam) => {
                  const activeAttempt = activeAttemptByExam.get(exam.id);
                  const isRunning = activeAttempt?.status === AttemptStatus.IN_PROGRESS;
                  return (
                    <Card
                      key={exam.id}
                      title={exam.title}
                      body={`${exam._count.questions} سؤالًا · ${exam.durationMinutes} دقيقة`}
                      footer={
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <Chip tone={isRunning ? "warn" : "ok"}>
                            {isRunning ? "قيد التنفيذ" : "متاح"}
                          </Chip>
                          {activeAttempt ? (
                            <Button
                              variant="primary"
                              href={
                                isRunning
                                  ? `/exam/${activeAttempt.id}`
                                  : `/exam/${activeAttempt.id}/intro`
                              }
                            >
                              {isRunning ? "متابعة الامتحان" : "ابدأ الامتحان"}
                            </Button>
                          ) : (
                            <StartExamButton examId={exam.id} label="ابدأ الامتحان" />
                          )}
                        </div>
                      }
                    />
                  );
                })}
              </div>
            )}
          </section>

          {/* Group 2: المكتمل */}
          <section>
            <h2 className="type-d3 m-0 mb-3" style={{ color: "var(--ink)" }}>
              المكتمل
            </h2>
            {completedAttempts.length === 0 ? (
              <Empty
                icon={<ExamIcon size={28} />}
                title="لم تُؤدَّ امتحانات بعد"
                description="بعد إتمام أول امتحان ستظهر درجتك وتفاصيل النتيجة هنا."
                actionLabel="استعراض المتاح"
                actionHref="/home"
              />
            ) : (
              <div className="flex flex-col gap-4">
                {completedAttempts.map((attempt) => {
                  const hasCert = attempt.certificates.length > 0;
                  const chipTone =
                    attempt.status === AttemptStatus.PENDING_GRADING
                      ? "warn"
                      : hasCert
                        ? "gold"
                        : attempt.passed
                          ? "ok"
                          : "danger";
                  const chipLabel =
                    attempt.status === AttemptStatus.PENDING_GRADING
                      ? "قيد المراجعة"
                      : hasCert
                        ? "صدرت الشهادة"
                        : attempt.passed
                          ? "ناجحة"
                          : "لم تجتز";

                  return (
                    <Card
                      key={attempt.id}
                      title={attempt.exam.title}
                      body={`${attempt.exam._count.questions} سؤالًا · ${attempt.exam.durationMinutes} دقيقة`}
                      footer={
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <Chip tone={chipTone}>{chipLabel}</Chip>
                            {attempt.status === AttemptStatus.GRADED ? (
                              <span
                                className="type-t2 tabular-nums"
                                style={{ color: "var(--ink)" }}
                              >
                                {formatExamScore({
                                  examId: attempt.examId,
                                  totalScore: attempt.totalScore,
                                  correctCount: attempt.correctCount,
                                  totalQuestions: attempt.totalQuestions,
                                  maxPossibleScore: attempt.maxPossibleScore,
                                  passingScore: attempt.exam.passingScore,
                                })}
                              </span>
                            ) : null}
                          </div>
                          <Button variant="secondary" href={`/exam/${attempt.id}/result`}>
                            النتيجة
                          </Button>
                        </div>
                      }
                    />
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
