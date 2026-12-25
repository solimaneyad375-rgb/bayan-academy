import React from "react";
import { redirect } from "next/navigation";
import { AttemptStatus } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { closeExpiredAttempts, ensureCandidateProfile } from "@/lib/exam";
import { formatPassMark } from "@/lib/score-format";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { IntroClient } from "./IntroClient";

export default async function ExamIntroPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const { attemptId } = await params;
  const profile = await ensureCandidateProfile(user.id);
  await closeExpiredAttempts({ attemptId });

  const attempt = await db.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          _count: { select: { questions: true } },
        },
      },
    },
  });

  if (!attempt || attempt.candidateId !== profile.id) {
    redirect("/exams");
  }

  if (attempt.status === AttemptStatus.IN_PROGRESS) {
    redirect(`/exam/${attempt.id}`);
  }
  if (
    attempt.status === AttemptStatus.GRADED ||
    attempt.status === AttemptStatus.PENDING_GRADING
  ) {
    redirect(`/exam/${attempt.id}/result`);
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--bg)" }}>
      <TopBar title="تعليمات الامتحان" logoHref="/home" />

      <main className="bayan-container py-6">
        <div className="mx-auto max-w-[460px]">
          <div className="mb-4">
            <div className="type-label" style={{ color: "var(--accent-text)" }}>
              قبل البدء
            </div>
            <h1 className="type-d3 m-0 mt-1" style={{ color: "var(--ink)" }}>
              {attempt.exam.title}
            </h1>
          </div>

          <Card title="قواعد الامتحان">
            <ul className="m-0 mt-3 flex list-none flex-col gap-3 p-0">
              <li className="type-body-s" style={{ color: "var(--ink-2)" }}>
                • المدة المحددة:{" "}
                <strong style={{ color: "var(--ink)" }} className="tabular-nums">
                  {attempt.exam.durationMinutes} دقيقة
                </strong>{" "}
                لـ{" "}
                <strong style={{ color: "var(--ink)" }} className="tabular-nums">
                  {attempt.exam._count.questions} سؤالًا
                </strong>
                .
              </li>
              <li className="type-body-s" style={{ color: "var(--ink-2)" }}>
                • الامتحان متاح بمحاولة واحدة فقط، ودرجة النجاح المطلوبة{" "}
                <strong style={{ color: "var(--ink)" }} className="tabular-nums">
                  {formatPassMark({
                    examId: attempt.examId,
                    passingScore: attempt.exam.passingScore,
                    totalQuestions: attempt.exam._count.questions,
                  })}
                </strong>
                .
              </li>
              <li className="type-body-s" style={{ color: "var(--ink-2)" }}>
                • يُحتسب الوقت من الخادم وتُسلَّم الإجابات تلقائيًا عند انتهاء المدة.
              </li>
              <li className="type-body-s" style={{ color: "var(--ink-2)" }}>
                • تُحفظ إجاباتك تلقائيًا أولًا بأول؛ وفي حال انقطاع الإنترنت تستمر الإجابات محفوظة على جهازك وتُرفع فور عودة الاتصال دون زيادة في الوقت.
              </li>
            </ul>
          </Card>

          <IntroClient attemptId={attempt.id} />
        </div>
      </main>
    </div>
  );
}
