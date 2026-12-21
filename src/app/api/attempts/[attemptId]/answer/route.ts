import { NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { gradeAndFinalizeAttempt } from "@/lib/scoring";

export async function PUT(
  req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const session = await getSession();
  if (!session || !session.candidateId) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { attemptId } = await context.params;
  const body = await req.json();
  const questionId = String(body.questionId || "");
  const selectedOption =
    body.selectedOption !== undefined ? (body.selectedOption as string | null) : undefined;
  const essayText =
    body.essayText !== undefined ? (body.essayText as string | null) : undefined;
  const isFlagged =
    body.isFlagged !== undefined ? Boolean(body.isFlagged) : undefined;

  if (!questionId) {
    return NextResponse.json({ error: "معرف السؤال مطلوب" }, { status: 400 });
  }

  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: { exam: true },
  });

  if (!attempt || attempt.candidateId !== session.candidateId) {
    return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
  }

  if (attempt.status !== AttemptStatus.IN_PROGRESS) {
    return NextResponse.json(
      { error: "تم تسليم الامتحان بالفعل", alreadySubmitted: true },
      { status: 409 }
    );
  }

  // 20s grace window on auto-save
  const deadlineMs =
    attempt.startedAt.getTime() + attempt.exam.durationMinutes * 60 * 1000 + 20000;
  if (Date.now() > deadlineMs) {
    await gradeAndFinalizeAttempt(attempt.id);
    return NextResponse.json(
      { error: "انتهى وقت الامتحان وتم تسليم إجاباتك تلقائيًا.", expired: true },
      { status: 409 }
    );
  }

  const saved = await prisma.attemptAnswer.upsert({
    where: {
      attemptId_questionId: {
        attemptId,
        questionId,
      },
    },
    update: {
      ...(selectedOption !== undefined ? { selectedOption } : {}),
      ...(essayText !== undefined ? { essayText } : {}),
      ...(isFlagged !== undefined ? { isFlagged } : {}),
    },
    create: {
      attemptId,
      questionId,
      selectedOption: selectedOption ?? null,
      essayText: essayText ?? null,
      isFlagged: isFlagged ?? false,
    },
  });

  return NextResponse.json({ ok: true, answer: saved });
}
