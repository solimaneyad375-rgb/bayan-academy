import { NextResponse } from "next/server";
import { QuestionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageExams, getSession } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; questionId: string }> }
) {
  const session = await getSession();
  if (!session || !canManageExams(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id: examId, questionId } = await context.params;
  const body = await req.json();

  const existing = await prisma.question.findFirst({
    where: { id: questionId, examId },
  });
  if (!existing) {
    return NextResponse.json({ error: "السؤال غير موجود" }, { status: 404 });
  }

  // Handle reorder move up/down
  if (body.move === "UP" || body.move === "DOWN") {
    const all = await prisma.question.findMany({
      where: { examId },
      orderBy: { orderIndex: "asc" },
    });
    const idx = all.findIndex((q) => q.id === questionId);
    const swapIdx = body.move === "UP" ? idx - 1 : idx + 1;
    if (swapIdx >= 0 && swapIdx < all.length) {
      const target = all[swapIdx];
      await prisma.$transaction([
        prisma.question.update({
          where: { id: existing.id },
          data: { orderIndex: target.orderIndex },
        }),
        prisma.question.update({
          where: { id: target.id },
          data: { orderIndex: existing.orderIndex },
        }),
      ]);
    }
    return NextResponse.json({ ok: true });
  }

  const type = (body.type as QuestionType) || existing.type;
  const optionsJson =
    body.options !== undefined
      ? JSON.stringify(body.options)
      : type === QuestionType.TRUE_FALSE
        ? JSON.stringify([
            { id: "صح", text: "صح" },
            { id: "خطأ", text: "خطأ" },
          ])
        : existing.optionsJson;

  const updated = await prisma.question.update({
    where: { id: questionId },
    data: {
      ...(body.prompt !== undefined ? { prompt: String(body.prompt).trim() } : {}),
      ...(body.type !== undefined ? { type } : {}),
      ...(body.points !== undefined ? { points: Math.max(0.5, Number(body.points)) } : {}),
      ...(body.category !== undefined ? { category: String(body.category).trim() } : {}),
      ...(body.correctOption !== undefined ? { correctOption: body.correctOption } : {}),
      optionsJson,
    },
  });

  return NextResponse.json({ question: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string; questionId: string }> }
) {
  const session = await getSession();
  if (!session || !canManageExams(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id: examId, questionId } = await context.params;
  await prisma.question.deleteMany({
    where: { id: questionId, examId },
  });

  // Re-index remaining questions cleanly
  const remaining = await prisma.question.findMany({
    where: { examId },
    orderBy: { orderIndex: "asc" },
  });
  await prisma.$transaction(
    remaining.map((q, idx) =>
      prisma.question.update({
        where: { id: q.id },
        data: { orderIndex: idx + 1 },
      })
    )
  );

  return NextResponse.json({ ok: true });
}
