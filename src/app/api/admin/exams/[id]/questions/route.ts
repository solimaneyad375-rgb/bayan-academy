import { NextRequest, NextResponse } from "next/server";
import { QuestionType } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const questionPayloadSchema = z.object({
  questionId: z.string().optional(),
  type: z.enum(["MCQ", "MULTIPLE_SELECT", "TRUE_FALSE", "ESSAY"]),
  prompt: z.string().trim().min(3, "نص السؤال مطلوب"),
  points: z.number().min(0.5).max(100),
  options: z.array(z.object({ id: z.string(), text: z.string().trim().min(1) })).optional(),
  correctOption: z.string().nullable().optional(),
  correctOptions: z.array(z.string()).optional(),
});

const reorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });

  const { id } = await context.params;
  const body = await request.json().catch(() => null);

  // Handle drag-and-drop reorder action if orderedIds is sent
  if (body && Array.isArray(body.orderedIds)) {
    const parsedOrder = reorderSchema.safeParse(body);
    if (!parsedOrder.success) {
      return NextResponse.json({ error: "ترتيب غير صالح" }, { status: 400 });
    }
    await db.$transaction(
      parsedOrder.data.orderedIds.map((qid, idx) =>
        db.question.updateMany({
          where: { id: qid, examId: id },
          data: { orderIndex: idx + 1 },
        })
      )
    );
    return NextResponse.json({ ok: true });
  }

  const parsed = questionPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات السؤال غير صالحة" },
      { status: 400 }
    );
  }

  const { questionId, type, prompt, points, options, correctOption, correctOptions } = parsed.data;

  const optionsJson =
    type === "TRUE_FALSE"
      ? JSON.stringify([
          { id: "صح", text: "صح" },
          { id: "خطأ", text: "خطأ" },
        ])
      : type === "ESSAY"
        ? "[]"
        : JSON.stringify(options || []);

  const correctOpt =
    type === "ESSAY" || type === "MULTIPLE_SELECT" ? null : correctOption ?? null;
  const correctOptsJson =
    type === "MULTIPLE_SELECT" && correctOptions ? JSON.stringify(correctOptions) : null;

  if (questionId) {
    const updated = await db.question.update({
      where: { id: questionId },
      data: {
        type: type as QuestionType,
        prompt,
        points,
        optionsJson,
        correctOption: correctOpt,
        correctOptionsJson: correctOptsJson,
      },
    });
    return NextResponse.json({ ok: true, question: updated });
  }

  const maxOrder = await db.question.aggregate({
    where: { examId: id },
    _max: { orderIndex: true },
  });

  const created = await db.question.create({
    data: {
      examId: id,
      orderIndex: (maxOrder._max.orderIndex ?? 0) + 1,
      type: type as QuestionType,
      prompt,
      points,
      optionsJson,
      correctOption: correctOpt,
      correctOptionsJson: correctOptsJson,
    },
  });

  await db.exam.update({
    where: { id },
    data: {
      totalQuestionsLimit: (maxOrder._max.orderIndex ?? 0) + 1,
    },
  });

  return NextResponse.json({ ok: true, question: created });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const questionId = searchParams.get("questionId");
  if (!questionId) {
    return NextResponse.json({ error: "معرف السؤال مطلوب" }, { status: 400 });
  }

  await db.question.deleteMany({
    where: { id: questionId, examId: id },
  });

  return NextResponse.json({ ok: true });
}
