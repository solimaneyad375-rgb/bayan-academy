import React from "react";
import { redirect } from "next/navigation";
import { AttemptStatus } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { closeExpiredAttempts, ensureCandidateProfile } from "@/lib/exam";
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

  // Order questions by saved questionOrderJson
  let orderIds: string[] = [];
  try {
    const parsed = JSON.parse(attempt.questionOrderJson);
    if (Array.isArray(parsed)) orderIds = parsed.map(String);
  } catch {
    orderIds = [];
  }

  const qMap = new Map(attempt.exam.questions.map((q) => [q.id, q]));
  const orderedQuestions =
    orderIds.length > 0
      ? orderIds.map((id) => qMap.get(id)).filter((q): q is NonNullable<typeof q> => Boolean(q))
      : [...attempt.exam.questions].sort((a, b) => a.orderIndex - b.orderIndex);

  // Security: Strip correctOption and correctOptionsJson before sending to client!
  const safeQuestions: RunnerQuestion[] = orderedQuestions.map((q) => {
    let options: Array<{ id: string; text: string }> = [];
    try {
      const parsed = JSON.parse(q.optionsJson);
      if (Array.isArray(parsed)) {
        options = parsed.map((o: { id?: string; text?: string }) => ({
          id: String(o.id ?? ""),
          text: String(o.text ?? ""),
        }));
      }
    } catch {
      options = [];
    }
    return {
      id: q.id,
      orderIndex: q.orderIndex,
      type: q.type,
      prompt: q.prompt,
      options,
      points: q.points,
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
