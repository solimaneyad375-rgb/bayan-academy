import { NextRequest, NextResponse } from "next/server";
import { ExamStatus } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const updateExamSchema = z.object({
  title: z.string().trim().min(3).optional(),
  description: z.string().trim().optional(),
  durationMinutes: z.number().int().min(5).max(300).optional(),
  passingScore: z.number().min(1).max(100).optional(),
  shuffleQuestions: z.boolean().optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = updateExamSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات الامتحان غير صالحة" }, { status: 400 });
  }

  const exam = await db.exam.findUnique({
    where: { id },
    include: { _count: { select: { questions: true } } },
  });
  if (!exam) {
    return NextResponse.json({ error: "الامتحان غير موجود" }, { status: 404 });
  }

  if (parsed.data.status === "PUBLISHED" && exam._count.questions === 0) {
    return NextResponse.json(
      { error: "أضيفي سؤالًا واحدًا على الأقل قبل نشر الامتحان." },
      { status: 400 }
    );
  }

  const updated = await db.exam.update({
    where: { id },
    data: {
      ...(parsed.data.title !== undefined
        ? { title: parsed.data.title, shortTitle: parsed.data.title.slice(0, 40) }
        : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.durationMinutes !== undefined
        ? { durationMinutes: parsed.data.durationMinutes }
        : {}),
      ...(parsed.data.passingScore !== undefined ? { passingScore: parsed.data.passingScore } : {}),
      ...(parsed.data.shuffleQuestions !== undefined
        ? { shuffleQuestions: parsed.data.shuffleQuestions }
        : {}),
      ...(parsed.data.status !== undefined
        ? {
            status: parsed.data.status === "PUBLISHED" ? ExamStatus.PUBLISHED : ExamStatus.DRAFT,
            publishedAt: parsed.data.status === "PUBLISHED" ? exam.publishedAt ?? new Date() : null,
          }
        : {}),
    },
  });

  return NextResponse.json({ ok: true, exam: updated });
}
