import { NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canGradeResults, getSession } from "@/lib/auth";
import { gradeAndFinalizeAttempt } from "@/lib/scoring";

export async function GET(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { attemptId } = await context.params;

  let attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: true,
      candidate: {
        include: {
          user: { select: { fullName: true, email: true } },
        },
      },
      answers: true,
      certificate: true,
    },
  });

  if (!attempt) {
    return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
  }

  if (!canGradeResults(session.role) && attempt.candidateId !== session.candidateId) {
    return NextResponse.json({ error: "غير مصرح بعرض هذه المحاولة" }, { status: 403 });
  }

  // Auto-finalize if timer expired while still IN_PROGRESS
  if (attempt.status === AttemptStatus.IN_PROGRESS) {
    const deadlineMs =
      attempt.startedAt.getTime() + attempt.exam.durationMinutes * 60 * 1000;
    if (Date.now() > deadlineMs) {
      await gradeAndFinalizeAttempt(attempt.id);
      attempt = await prisma.examAttempt.findUnique({
        where: { id: attemptId },
        include: {
          exam: true,
          candidate: {
            include: {
              user: { select: { fullName: true, email: true } },
            },
          },
          answers: true,
          certificate: true,
        },
      });
      if (!attempt) {
        return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
      }
    }
  }

  const orderedIds: string[] = JSON.parse(attempt.questionOrderJson || "[]");
  const rawQuestions = await prisma.question.findMany({
    where: { examId: attempt.examId },
    orderBy: { orderIndex: "asc" },
  });

  const qMap = new Map(rawQuestions.map((q) => [q.id, q]));
  const orderedQuestions =
    orderedIds.length > 0
      ? orderedIds.map((id) => qMap.get(id)).filter((q): q is NonNullable<typeof q> => Boolean(q))
      : rawQuestions;

  const isFinished = attempt.status !== AttemptStatus.IN_PROGRESS;
  const remainingSeconds = isFinished
    ? 0
    : Math.max(
        0,
        Math.floor(
          (attempt.startedAt.getTime() +
            attempt.exam.durationMinutes * 60 * 1000 -
            Date.now()) /
            1000
        )
      );

  const sanitizedQuestions = orderedQuestions.map((q, idx) => ({
    id: q.id,
    displayNumber: idx + 1,
    type: q.type,
    prompt: q.prompt,
    options: JSON.parse(q.optionsJson || "[]") as { id: string; text: string }[],
    points: q.points,
    category: q.category,
    // NEVER expose correctOption during active attempt!
    ...(canGradeResults(session.role) ? { correctOption: q.correctOption } : {}),
  }));

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      status: attempt.status,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
      timeSpentMinutes: attempt.timeSpentMinutes,
      totalScore: attempt.totalScore,
      maxPossibleScore: attempt.maxPossibleScore,
      correctCount: attempt.correctCount,
      totalQuestions: attempt.totalQuestions,
      passed: attempt.passed,
      resultApprovedAt: attempt.resultApprovedAt,
      remainingSeconds,
      certificate: attempt.certificate,
    },
    exam: {
      id: attempt.exam.id,
      title: attempt.exam.title,
      shortTitle: attempt.exam.shortTitle,
      batchLabel: attempt.exam.batchLabel,
      durationMinutes: attempt.exam.durationMinutes,
      passingScore: attempt.exam.passingScore,
    },
    candidate: {
      fullName: attempt.candidate.user.fullName,
      fileNumber: attempt.candidate.fileNumber,
      batchName: attempt.candidate.batchName,
    },
    questions: sanitizedQuestions,
    answers: attempt.answers.map((a) => ({
      questionId: a.questionId,
      selectedOption: a.selectedOption,
      essayText: a.essayText,
      isFlagged: a.isFlagged,
    })),
  });
}
