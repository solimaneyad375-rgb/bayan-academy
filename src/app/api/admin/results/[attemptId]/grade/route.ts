import { NextRequest, NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { gradeAndFinalizeAttempt } from "@/lib/exam";

const gradeEssaySchema = z.object({
  scores: z.array(
    z.object({
      questionId: z.string().min(1),
      pointsAwarded: z.number().min(0).max(100),
    })
  ),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 403 });

  const { attemptId } = await context.params;
  const attempt = await db.examAttempt.findUnique({ where: { id: attemptId } });

  if (!attempt) {
    return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
  }

  // Enforce Section 8 rule: Admins cannot view or edit answers while an attempt is live!
  if (
    attempt.status === AttemptStatus.IN_PROGRESS ||
    attempt.status === AttemptStatus.NOT_STARTED
  ) {
    return NextResponse.json(
      { error: "لا يمكن عرض أو تعديل إجابات المتقدمة أثناء انعقاد الامتحان." },
      { status: 409 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = gradeEssaySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "درجات التصحيح غير صالحة" }, { status: 400 });
  }

  const now = new Date();
  for (const s of parsed.data.scores) {
    await db.attemptAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId: attempt.id,
          questionId: s.questionId,
        },
      },
      update: {
        pointsAwarded: s.pointsAwarded,
        gradedAt: now,
      },
      create: {
        attemptId: attempt.id,
        questionId: s.questionId,
        pointsAwarded: s.pointsAwarded,
        gradedAt: now,
      },
    });
  }

  const finalized = await gradeAndFinalizeAttempt(attempt.id, admin.id);
  return NextResponse.json({ ok: true, attempt: finalized });
}
