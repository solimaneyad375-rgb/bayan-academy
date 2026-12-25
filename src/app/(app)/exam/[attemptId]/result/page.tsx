import React from "react";
import { redirect } from "next/navigation";
import { AttemptStatus, QuestionType } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureCandidateProfile } from "@/lib/exam";
import {
  getBankQuestionByIdServerOnly,
  isCountBasedExam,
  parseAttemptOrderPayload,
} from "@/lib/question-bank";
import { formatExamScore, formatPassMark } from "@/lib/score-format";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { CheckIcon, XIcon } from "@/components/ui/Icons";

export default async function ExamResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const { attemptId } = await params;
  const profile = user.candidateProfile ?? (await ensureCandidateProfile(user.id));

  const attempt = await db.examAttempt.findUnique({
    where: { id: attemptId },
    select: {
      id: true,
      candidateId: true,
      examId: true,
      status: true,
      questionOrderJson: true,
      totalScore: true,
      correctCount: true,
      totalQuestions: true,
      maxPossibleScore: true,
      passed: true,
      exam: {
        select: {
          id: true,
          title: true,
          passingScore: true,
          questions: {
            orderBy: { orderIndex: "asc" },
            select: {
              id: true,
              orderIndex: true,
              type: true,
              prompt: true,
              optionsJson: true,
              correctOption: true,
              points: true,
            },
          },
        },
      },
      answers: {
        select: {
          questionId: true,
          selectedOption: true,
          isCorrect: true,
          pointsAwarded: true,
        },
      },
      certificates: {
        orderBy: { revision: "desc" },
        take: 1,
        select: { id: true },
      },
    },
  });

  if (!attempt || attempt.candidateId !== profile.id) {
    redirect("/exams");
  }

  if (attempt.status === AttemptStatus.IN_PROGRESS || attempt.status === AttemptStatus.NOT_STARTED) {
    redirect(`/exam/${attempt.id}`);
  }

  const orderPayload = parseAttemptOrderPayload(attempt.questionOrderJson);
  const qMap = new Map(attempt.exam.questions.map((q) => [q.id, q]));
  const orderedQuestions =
    orderPayload.order.length > 0
      ? orderPayload.order
          .map((id) => qMap.get(id))
          .filter((q): q is NonNullable<typeof q> => Boolean(q))
      : attempt.exam.questions;

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));
  const latestCert = attempt.certificates[0];
  const isPending = attempt.status === AttemptStatus.PENDING_GRADING;
  const countBased = isCountBasedExam({
    examId: attempt.examId,
    totalQuestions: attempt.totalQuestions,
    maxPossibleScore: attempt.maxPossibleScore,
    passingScore: attempt.exam.passingScore,
  });
  const scoreDisplay = formatExamScore({
    examId: attempt.examId,
    totalScore: attempt.totalScore,
    correctCount: attempt.correctCount,
    totalQuestions: attempt.totalQuestions,
    maxPossibleScore: attempt.maxPossibleScore,
    passingScore: attempt.exam.passingScore,
  });
  const passDisplay = formatPassMark({
    examId: attempt.examId,
    passingScore: attempt.exam.passingScore,
    totalQuestions: attempt.totalQuestions,
  });

  const wrongCount = orderedQuestions.filter((q) => {
    if (q.type === QuestionType.ESSAY) return false;
    return !answerMap.get(q.id)?.isCorrect;
  }).length;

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
              {isPending ? "—" : scoreDisplay}
            </div>
            <div className="mt-3 flex justify-center">
              <Chip tone={isPending ? "warn" : attempt.passed ? "ok" : "danger"}>
                {isPending ? "قيد المراجعة" : attempt.passed ? "ناجحة" : "لم تجتز"}
              </Chip>
            </div>
            <p className="type-body-s mt-3 mb-0" style={{ color: "var(--muted)" }}>
              {isPending
                ? "تم تصحيح الأسئلة الاختيارية فورًا، وتراجع الأكاديمية الأسئلة المقالية خلال ٤٨ ساعة."
                : countBased
                  ? `الدرجة: ${attempt.correctCount} من ${attempt.totalQuestions} · درجة النجاح ${passDisplay}`
                  : `أجبت إجابة صحيحة عن ${attempt.correctCount} من ${attempt.totalQuestions} سؤالًا · درجة النجاح ${passDisplay}`}
            </p>

            {latestCert ? (
              <div
                className="mt-5 flex flex-wrap justify-center gap-3 pt-4"
                style={{ borderTop: "1px solid var(--line)" }}
              >
                <Button variant="gold" href={`/certificate/${latestCert.id}`}>
                  عرض وطباعة الشهادة (PDF)
                </Button>
                <Button variant="secondary" href={`/certificates/${latestCert.id}`}>
                  تفاصيل الشهادة
                </Button>
              </div>
            ) : null}
          </Card>

          {/* Breakdown by Question */}
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="type-d3 m-0" style={{ color: "var(--ink)" }}>
                تفاصيل الأسئلة
              </h2>
              {!isPending ? (
                <p className="type-body-s m-0 tabular-nums" style={{ color: "var(--muted)" }}>
                  {wrongCount > 0
                    ? `عدد الأسئلة الخاطئة: ${wrongCount} من ${orderedQuestions.length}`
                    : `جميع الإجابات صحيحة (${orderedQuestions.length} من ${orderedQuestions.length})`}
                </p>
              ) : null}
            </div>

            {orderedQuestions.map((q, idx) => {
              const ans = answerMap.get(q.id);
              const isEssay = q.type === QuestionType.ESSAY;
              const essayPending =
                isEssay && (ans?.pointsAwarded === null || ans?.pointsAwarded === undefined);
              const isWrong = !isEssay && !ans?.isCorrect;

              let reviewOptions: Array<{
                key: string;
                text: string;
                isCorrectOption: boolean;
                isStudentChoice: boolean;
              }> = [];

              if (isWrong) {
                const bankQ = countBased ? getBankQuestionByIdServerOnly(q.orderIndex) : undefined;
                let rawOptions: Array<{ id: string; text: string }> = [];
                let correctOriginalIdOrIdx: string | number | null = q.correctOption;

                if (bankQ) {
                  rawOptions = bankQ.options.map((text, i) => ({ id: String(i), text }));
                  correctOriginalIdOrIdx = bankQ.correctIndex;
                } else {
                  try {
                    const parsed = JSON.parse(q.optionsJson);
                    if (Array.isArray(parsed)) {
                      rawOptions = parsed.map((o: { id?: string; text?: string }, i: number) => ({
                        id: String(o.id ?? i),
                        text: String(o.text ?? ""),
                      }));
                    }
                  } catch {
                    rawOptions = [];
                  }
                }

                const perm = orderPayload.optionOrders[q.id];
                const orderedRaw =
                  perm && perm.length === rawOptions.length
                    ? perm.map((origIdx, displayIdx) => ({
                        origIdx,
                        displayIdx,
                        opt: rawOptions[origIdx]!,
                      }))
                    : rawOptions.map((opt, displayIdx) => ({
                        origIdx: displayIdx,
                        displayIdx,
                        opt,
                      }));

                reviewOptions = orderedRaw.map(({ origIdx, displayIdx, opt }) => ({
                  key: `${q.id}-${displayIdx}`,
                  text: opt.text,
                  isCorrectOption: bankQ
                    ? origIdx === correctOriginalIdOrIdx
                    : opt.id === String(correctOriginalIdOrIdx ?? ""),
                  isStudentChoice: bankQ
                    ? ans?.selectedOption === String(displayIdx)
                    : ans?.selectedOption === opt.id,
                }));
              }

              return (
                <Card key={q.id}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="type-label tabular-nums" style={{ color: "var(--muted)" }}>
                      سؤال {idx + 1} · {countBased ? 1 : q.points} درجة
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
                      <Chip tone="danger">خطأ</Chip>
                    )}
                  </div>
                  <div className="type-body-s font-semibold" style={{ color: "var(--ink)" }}>
                    {q.prompt}
                  </div>

                  {isWrong && reviewOptions.length > 0 ? (
                    <div className="mt-4 flex flex-col gap-2">
                      {reviewOptions.map((opt) => {
                        if (opt.isCorrectOption) {
                          return (
                            <div
                              key={opt.key}
                              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                              style={{
                                borderRadius: "14px",
                                border: "1.5px solid var(--ok)",
                                backgroundColor: "var(--ok-bg)",
                                color: "var(--ink)",
                              }}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span style={{ color: "var(--ok)" }} className="shrink-0">
                                  <CheckIcon size={18} />
                                </span>
                                <span className="type-body-s font-bold" dir="auto">
                                  {opt.text}
                                </span>
                              </div>
                              <span
                                className="type-label shrink-0 font-bold"
                                style={{ color: "var(--ok)" }}
                              >
                                الإجابة الصحيحة
                              </span>
                            </div>
                          );
                        }

                        if (opt.isStudentChoice) {
                          return (
                            <div
                              key={opt.key}
                              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 opacity-80"
                              style={{
                                borderRadius: "14px",
                                border: "1px solid var(--danger)",
                                backgroundColor: "var(--danger-bg)",
                                color: "var(--ink)",
                              }}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span style={{ color: "var(--danger)" }} className="shrink-0">
                                  <XIcon size={18} />
                                </span>
                                <span className="type-body-s" dir="auto">
                                  {opt.text}
                                </span>
                              </div>
                              <span
                                className="type-label shrink-0 font-semibold"
                                style={{ color: "var(--danger)" }}
                              >
                                إجابتك
                              </span>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={opt.key}
                            className="px-3.5 py-2.5"
                            style={{
                              borderRadius: "14px",
                              border: "1px solid var(--line)",
                              backgroundColor: "var(--surface)",
                              color: "var(--ink-2)",
                            }}
                          >
                            <span className="type-body-s" dir="auto">
                              {opt.text}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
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
