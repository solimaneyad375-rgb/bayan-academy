import React from "react";
import { redirect } from "next/navigation";
import { AttemptStatus } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { closeExpiredAttempts, ensureCandidateProfile } from "@/lib/exam";
import {
  generateShuffledOptionOrder,
  getBankQuestionByIdServerOnly,
  isCountBasedExam,
  parseAttemptOrderPayload,
} from "@/lib/question-bank";
import { ExamRunnerClient, RunnerAnswerState, RunnerQuestion } from "./ExamRunnerClient";

export default async function ExamRunnerPage({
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
          questions: true,
        },
      },
      answers: true,
    },
  });

  if (!attempt || attempt.candidateId !== profile.id) {
    redirect("/exams");
  }

  if (attempt.status === AttemptStatus.NOT_STARTED) {
    redirect(`/exam/${attempt.id}/intro`);
  }

  if (
    attempt.status === AttemptStatus.GRADED ||
    attempt.status === AttemptStatus.PENDING_GRADING
  ) {
    redirect(`/exam/${attempt.id}/result`);
  }

  // Order questions & apply per-attempt shuffled option order from questionOrderJson
  const orderPayload = parseAttemptOrderPayload(attempt.questionOrderJson);
  const orderIds = orderPayload.order;
  const qMap = new Map(attempt.exam.questions.map((q) => [q.id, q]));
  const orderedQuestions =
    orderIds.length > 0
      ? orderIds.map((id) => qMap.get(id)).filter((q): q is NonNullable<typeof q> => Boolean(q))
      : [...attempt.exam.questions].sort((a, b) => a.orderIndex - b.orderIndex);

  const isBank = isCountBasedExam({
    examId: attempt.examId,
    totalQuestions: orderedQuestions.length,
    passingScore: attempt.exam.passingScore,
  });

  // Guarantee every question in this attempt has a persisted option permutation
  let optionOrdersUpdated = false;
  for (const q of orderedQuestions) {
    if (!orderPayload.optionOrders[q.id]) {
      orderPayload.optionOrders[q.id] = generateShuffledOptionOrder(4);
      optionOrdersUpdated = true;
    }
  }
  if (optionOrdersUpdated) {
    await db.examAttempt.update({
      where: { id: attempt.id },
      data: {
        questionOrderJson: JSON.stringify({
          order: orderedQuestions.map((q) => q.id),
          optionOrders: orderPayload.optionOrders,
        }),
      },
    });
  }

  // Security: Strip correctOption, correctOptionsJson, and correctIndex before sending to client!
  const safeQuestions: RunnerQuestion[] = orderedQuestions.map((q) => {
    const bankQ = isBank ? getBankQuestionByIdServerOnly(q.orderIndex) : undefined;
    let rawOptions: Array<{ id: string; text: string }> = [];

    if (bankQ) {
      rawOptions = bankQ.options.map((text, idx) => ({ id: String(idx), text }));
    } else {
      try {
        const parsed = JSON.parse(q.optionsJson);
        if (Array.isArray(parsed)) {
          rawOptions = parsed.map((o: { id?: string; text?: string }, idx: number) => ({
            id: String(o.id ?? idx),
            text: String(o.text ?? ""),
          }));
        }
      } catch {
        rawOptions = [];
      }
    }

    const perm = orderPayload.optionOrders[q.id];
    const shuffledOptions =
      perm && perm.length === rawOptions.length
        ? perm.map((origIdx, displayIdx) => ({
            id: bankQ ? String(displayIdx) : rawOptions[origIdx]!.id,
            text: rawOptions[origIdx]!.text,
          }))
        : rawOptions;

    return {
      id: q.id,
      orderIndex: q.orderIndex,
      type: q.type,
      prompt: bankQ ? bankQ.question : q.prompt,
      options: shuffledOptions,
      points: bankQ ? 1 : q.points,
    };
  });

  const initialAnswers: Record<string, RunnerAnswerState> = {};
  for (const ans of attempt.answers) {
    let selectedOptions: string[] = [];
    if (ans.selectedOptionsJson) {
      try {
        const parsed = JSON.parse(ans.selectedOptionsJson);
        if (Array.isArray(parsed)) selectedOptions = parsed.map(String);
      } catch {
        selectedOptions = [];
      }
    }
    initialAnswers[ans.questionId] = {
      selectedOption: ans.selectedOption,
      selectedOptions,
      essayText: ans.essayText || "",
    };
  }

  const now = new Date();
  const expiresAt =
    attempt.expiresAt ??
    new Date((attempt.startedAt ?? now).getTime() + attempt.exam.durationMinutes * 60 * 1000);

  return (
    <ExamRunnerClient
      attemptId={attempt.id}
      examTitle={attempt.exam.shortTitle || attempt.exam.title}
      expiresAtIso={expiresAt.toISOString()}
      serverNowIso={now.toISOString()}
      questions={safeQuestions}
      initialAnswers={initialAnswers}
    />
  );
}
