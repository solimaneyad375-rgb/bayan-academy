import React from "react";
import { redirect } from "next/navigation";
import { AttemptStatus, QuestionType } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureCandidateProfile } from "@/lib/exam";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { DownloadIcon, ImageIcon } from "@/components/ui/Icons";

export default async function ExamResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const { attemptId } = await params;
  const profile = await ensureCandidateProfile(user.id);

  const attempt = await db.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          questions: { orderBy: { orderIndex: "asc" } },
        },
      },
      answers: true,
      certificates: { orderBy: { revision: "desc" }, take: 1 },
    },
  });

  if (!attempt || attempt.candidateId !== profile.id) {
    redirect("/exams");
  }

  if (attempt.status === AttemptStatus.IN_PROGRESS || attempt.status === AttemptStatus.NOT_STARTED) {
    redirect(`/exam/${attempt.id}`);
  }

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const latestCert = attempt.certificates[0];
  const roundedScore = Math.round(attempt.totalScore);
  const isPending = attempt.status === AttemptStatus.PENDING_GRADING;

  return (
    <div className="min-h-screen pb-10" style={{ backgroundColor: "var(--bg)" }}>
      <TopBar title="نتيجة الامتحان" logoHref="/home" />

      <main className="bayan-container py-6">
        <div className="mx-auto flex max-w-[760px] flex-col gap-5">
          {/* Score Hero Card */}
          <Card className="text-center">
            <div className="type-label" style={{ color: "var(--accent-text)" }}>
              {attempt.exam.title}
            </div>
            <div
              className="type-d1 mt-2 tabular-nums"
              style={{ color: "var(--ink)", fontSize: "52px", lineHeight: "60px" }}
            >
              {isPending ? "—" : `${roundedScore}%`}
            </div>
            <div className="mt-3 flex justify-center">
              <Chip tone={isPending ? "warn" : attempt.passed ? "ok" : "danger"}>
                {isPending ? "قيد المراجعة" : attempt.passed ? "ناجحة" : "لم تجتز"}
              </Chip>
            </div>
            <p className="type-body-s mt-3 mb-0" style={{ color: "var(--muted)" }}>
              {isPending
                ? "تم تصحيح الأسئلة الاختيارية فورًا، وتراجع الأكاديمية الأسئلة المقالية خلال ٤٨ ساعة."
                : `أجبت إجابة صحيحة عن ${attempt.correctCount} من ${attempt.totalQuestions} سؤالًا · درجة النجاح ${Math.round(attempt.exam.passingScore)}%`}
            </p>

            {latestCert ? (
              <div
                className="mt-5 flex flex-wrap justify-center gap-3 pt-4"
                style={{ borderTop: "1px solid var(--line)" }}
              >
                <Button variant="gold" href={`/certificates/${latestCert.id}`}>
                  عرض الشهادة
                </Button>
                <Button variant="primary" href={`/api/certificates/${latestCert.id}/pdf`}>
                  <DownloadIcon size={18} />
                  <span>تنزيل PDF</span>
                </Button>
                <Button variant="secondary" href={`/api/certificates/${latestCert.id}/png`}>
                  <ImageIcon size={18} />
                  <span>حفظ صورة</span>
                </Button>
              </div>
            ) : null}
          </Card>

          {/* Breakdown by Question */}
          <section className="flex flex-col gap-3">
            <h2 className="type-d3 m-0" style={{ color: "var(--ink)" }}>
              تفاصيل الأسئلة
            </h2>

            {attempt.exam.questions.map((q, idx) => {
              const ans = answerMap.get(q.id);
              const isEssay = q.type === QuestionType.ESSAY;
              const essayPending = isEssay && (ans?.pointsAwarded === null || ans?.pointsAwarded === undefined);

              return (
                <Card key={q.id}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="type-label tabular-nums" style={{ color: "var(--muted)" }}>
                      سؤال {idx + 1} · {q.points} درجة
                    </span>
                    {essayPending ? (
                      <Chip tone="warn">قيد المراجعة</Chip>
                    ) : isEssay ? (
                      <Chip tone="ok">
                        {ans?.pointsAwarded ?? 0} / {q.points}
                      </Chip>
                    ) : ans?.isCorrect ? (
                      <Chip tone="ok">صحيحة</Chip>
                    ) : (
                      <Chip tone="danger">غير صحيحة</Chip>
                    )}
                  </div>
                  <div className="type-body-s font-semibold" style={{ color: "var(--ink)" }}>
                    {q.prompt}
                  </div>
                </Card>
              );
            })}
          </section>

          <Button variant="secondary" fullWidth href="/home">
            العودة للرئيسية
          </Button>
        </div>
      </main>
    </div>
  );
}
