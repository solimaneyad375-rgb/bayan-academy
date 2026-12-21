import { NextResponse } from "next/server";
import { ExamStatus, QuestionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageExams, getSession } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !canManageExams(session.role)) {
    return NextResponse.json({ error: "غير مصرح بالوصول إلى هذا الامتحان." }, { status: 403 });
  }

  const { id } = await context.params;
  const [exam, bankQuestions] = await Promise.all([
    prisma.exam.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { orderIndex: "asc" },
        },
      },
    }),
    prisma.bankQuestion.findMany({
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (!exam) {
    return NextResponse.json({ error: "الامتحان غير موجود" }, { status: 404 });
  }

  const totalPoints = Number(
    exam.questions.reduce((acc, q) => acc + q.points, 0).toFixed(1)
  );

  return NextResponse.json({
    exam: {
      ...exam,
      questions: exam.questions.map((q) => ({
        ...q,
        options: JSON.parse(q.optionsJson || "[]") as { id: string; text: string }[],
      })),
    },
    stats: {
      questionCount: exam.questions.length,
      totalPoints,
      mcqCount: exam.questions.filter((q) => q.type === QuestionType.MCQ).length,
      tfCount: exam.questions.filter((q) => q.type === QuestionType.TRUE_FALSE).length,
      essayCount: exam.questions.filter((q) => q.type === QuestionType.ESSAY).length,
    },
    bankQuestions: bankQuestions.map((b) => ({
      ...b,
      options: JSON.parse(b.optionsJson || "[]") as { id: string; text: string }[],
    })),
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !canManageExams(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();

  const existing = await prisma.exam.findUnique({
    where: { id },
    include: { _count: { select: { questions: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: "الامتحان غير موجود" }, { status: 404 });
  }

  if (body.status === ExamStatus.PUBLISHED && existing._count.questions === 0) {
    return NextResponse.json(
      { error: "لا يمكن نشر امتحان بدون أسئلة." },
      { status: 400 }
    );
  }

  const updated = await prisma.exam.update({
    where: { id },
    data: {
      ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
      ...(body.shortTitle !== undefined ? { shortTitle: String(body.shortTitle).trim() } : {}),
      ...(body.batchLabel !== undefined ? { batchLabel: String(body.batchLabel).trim() } : {}),
      ...(body.description !== undefined ? { description: String(body.description) } : {}),
      ...(body.durationMinutes !== undefined
        ? { durationMinutes: Math.max(5, Number(body.durationMinutes)) }
        : {}),
      ...(body.passingScore !== undefined
        ? { passingScore: Math.max(1, Math.min(100, Number(body.passingScore))) }
        : {}),
      ...(body.totalQuestionsLimit !== undefined
        ? { totalQuestionsLimit: Math.max(1, Number(body.totalQuestionsLimit)) }
        : {}),
      ...(body.openFrom !== undefined
        ? { openFrom: body.openFrom ? new Date(body.openFrom) : null }
        : {}),
      ...(body.openUntil !== undefined
        ? { openUntil: body.openUntil ? new Date(body.openUntil) : null }
        : {}),
      ...(body.shuffleQuestions !== undefined
        ? { shuffleQuestions: Boolean(body.shuffleQuestions) }
        : {}),
      ...(body.showResultImmediately !== undefined
        ? { showResultImmediately: Boolean(body.showResultImmediately) }
        : {}),
      ...(body.status !== undefined
        ? {
            status: body.status as ExamStatus,
            ...(body.status === ExamStatus.PUBLISHED && !existing.publishedAt
              ? { publishedAt: new Date() }
              : {}),
          }
        : {}),
    },
  });

  return NextResponse.json({ exam: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !canManageExams(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id } = await context.params;
  const count = await prisma.candidateProfile.count({ where: { examId: id } });
  if (count > 0) {
    return NextResponse.json(
      { error: "لا يمكن حذف امتحان مرتبط بمتقدمات حاليًا." },
      { status: 409 }
    );
  }

  await prisma.exam.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
