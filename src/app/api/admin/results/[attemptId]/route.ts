import { NextResponse } from "next/server";
import { QuestionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canGradeResults, getSession } from "@/lib/auth";
import { gradeAndFinalizeAttempt } from "@/lib/scoring";

export async function GET(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const session = await getSession();
  if (!session || !canGradeResults(session.role)) {
    return NextResponse.json({ error: "غير مصرح بالوصول إلى تفاصيل التصحيح." }, { status: 403 });
  }

  const { attemptId } = await context.params;
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      candidate: {
        include: { user: { select: { fullName: true, email: true } } },
      },
      exam: true,
      answers: {
        include: { question: true },
        orderBy: { question: { orderIndex: "asc" } },
      },
      certificate: true,
    },
  });

  if (!attempt) {
    return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
  }

  const allQuestions = await prisma.question.findMany({
    where: { examId: attempt.examId },
    orderBy: { orderIndex: "asc" },
  });
  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  const essayItems = allQuestions
    .filter((q) => q.type === QuestionType.ESSAY)
    .map((q) => {
      const a = answerMap.get(q.id);
      return {
        questionId: q.id,
        orderIndex: q.orderIndex,
        prompt: q.prompt,
        maxPoints: q.points,
        essayText: a?.essayText ?? "",
        pointsAwarded: a?.pointsAwarded ?? null,
        graderNote: a?.graderNote ?? "",
      };
    });

  return NextResponse.json({
    attempt: {
      id: attempt.id,
      status: attempt.status,
      autoScore: attempt.autoScore,
      manualScore: attempt.manualScore,
      totalScore: attempt.totalScore,
      maxPossibleScore: attempt.maxPossibleScore,
      passed: attempt.passed,
      timeSpentMinutes: attempt.timeSpentMinutes,
      submittedAt: attempt.submittedAt,
      candidateName: attempt.candidate.user.fullName,
      fileNumber: attempt.candidate.fileNumber,
      examTitle: attempt.exam.title,
      passingScore: attempt.exam.passingScore,
    },
    essayItems,
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const session = await getSession();
  if (!session || !canGradeResults(session.role)) {
    return NextResponse.json({ error: "صلاحية التصحيح غير متوفرة لحسابك." }, { status: 403 });
  }

  const { attemptId } = await context.params;
  const body = await req.json();
  const grades = Array.isArray(body.grades)
    ? (body.grades as Array<{
        questionId: string;
        pointsAwarded: number;
        graderNote?: string;
      }>)
    : [];

  const attempt = await prisma.examAttempt.findUnique({ where: { id: attemptId } });
  if (!attempt) {
    return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
  }

  for (const g of grades) {
    const q = await prisma.question.findUnique({ where: { id: g.questionId } });
    if (!q) continue;
    const boundedPoints = Math.max(0, Math.min(q.points, Number(g.pointsAwarded || 0)));

    await prisma.attemptAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId,
          questionId: g.questionId,
        },
      },
      update: {
        pointsAwarded: boundedPoints,
        isCorrect: boundedPoints >= q.points * 0.5,
        graderNote: g.graderNote ?? null,
        gradedAt: new Date(),
      },
      create: {
        attemptId,
        questionId: g.questionId,
        essayText: "",
        pointsAwarded: boundedPoints,
        isCorrect: boundedPoints >= q.points * 0.5,
        graderNote: g.graderNote ?? null,
        gradedAt: new Date(),
      },
    });
  }

  const updated = await gradeAndFinalizeAttempt(attemptId, session.userId);
  return NextResponse.json({ attempt: updated, message: "تم اعتماد التصحيح وحساب النتيجة." });
}
