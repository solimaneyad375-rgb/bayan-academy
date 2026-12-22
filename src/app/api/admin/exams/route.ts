import { NextRequest, NextResponse } from "next/server";
import { ExamStatus } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const createExamSchema = z.object({
  title: z.string().trim().min(3, "عنوان الامتحان مطلوب"),
  description: z.string().trim().optional().default(""),
  durationMinutes: z.number().int().min(5).max(300).default(60),
  passingScore: z.number().min(1).max(100).default(60),
  duplicateFromId: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createExamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "بيانات غير صالحة" },
      { status: 400 }
    );
  }

  const { duplicateFromId } = parsed.data;

  if (duplicateFromId) {
    const source = await db.exam.findUnique({
      where: { id: duplicateFromId },
      include: { questions: { orderBy: { orderIndex: "asc" } } },
    });
    if (!source) {
      return NextResponse.json({ error: "الامتحان الأصلي غير موجود" }, { status: 404 });
    }

    const cloned = await db.exam.create({
      data: {
        title: `${source.title} (نسخة)`,
        shortTitle: `${source.shortTitle} (نسخة)`,
        batchLabel: source.batchLabel,
        description: source.description,
        durationMinutes: source.durationMinutes,
        passingScore: source.passingScore,
        totalQuestionsLimit: source.questions.length,
        shuffleQuestions: source.shuffleQuestions,
        showResultImmediately: true,
        singleAttemptLocked: source.singleAttemptLocked,
        status: ExamStatus.DRAFT,
        questions: {
          create: source.questions.map((q) => ({
            orderIndex: q.orderIndex,
            type: q.type,
            prompt: q.prompt,
            optionsJson: q.optionsJson,
            correctOption: q.correctOption,
            correctOptionsJson: q.correctOptionsJson,
            points: q.points,
            category: q.category,
          })),
        },
      },
    });

    return NextResponse.json({ ok: true, id: cloned.id });
  }

  const exam = await db.exam.create({
    data: {
      title: parsed.data.title,
      shortTitle: parsed.data.title.slice(0, 40),
      batchLabel: "الدفعة الحالية",
      description: parsed.data.description,
      durationMinutes: parsed.data.durationMinutes,
      passingScore: parsed.data.passingScore,
      showResultImmediately: true,
      singleAttemptLocked: true,
      status: ExamStatus.DRAFT,
    },
  });

  return NextResponse.json({ ok: true, id: exam.id });
}
