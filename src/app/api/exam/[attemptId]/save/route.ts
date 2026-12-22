import { NextRequest, NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { closeExpiredAttempts, ensureCandidateProfile } from "@/lib/exam";

const saveSchema = z.object({
  tabId: z.string().min(4).max(100),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedOption: z.string().nullable().optional(),
        selectedOptions: z.array(z.string()).nullable().optional(),
        essayText: z.string().max(10000).nullable().optional(),
      })
    )
    .max(200)
    .optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولًا." }, { status: 401 });
    }

    const { attemptId } = await context.params;
    const profile = await ensureCandidateProfile(user.id);
    await closeExpiredAttempts({ attemptId });

    const attempt = await db.examAttempt.findUnique({
      where: { id: attemptId },
    });

    if (!attempt || attempt.candidateId !== profile.id) {
      return NextResponse.json({ error: "المحاولة غير موجودة." }, { status: 404 });
    }

    if (
      attempt.status === AttemptStatus.GRADED ||
      attempt.status === AttemptStatus.PENDING_GRADING
    ) {
      return NextResponse.json(
        { locked: true, status: attempt.status, redirectTo: `/exam/${attempt.id}/result` },
        { status: 409 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = saveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "بيانات الحفظ غير صالحة." }, { status: 400 });
    }

    const { tabId, answers } = parsed.data;
    const now = new Date();

    // Enforce single-tab lock if another tab saved/pinged within last 30s
    if (
      attempt.activeTabId &&
      attempt.activeTabId !== tabId &&
      attempt.lastSavedAt &&
      now.getTime() - attempt.lastSavedAt.getTime() < 30_000
    ) {
      return NextResponse.json(
        {
          conflict: true,
          error: "هذا الامتحان مفتوح حاليًا في تبويب آخر. أكملي من التبويب الأصلي فقط.",
        },
        { status: 409 }
      );
    }

    // Verify expiration strictly against server clock
    if (attempt.expiresAt && attempt.expiresAt.getTime() <= now.getTime()) {
      await closeExpiredAttempts({ attemptId: attempt.id });
      return NextResponse.json(
        { expired: true, redirectTo: `/exam/${attempt.id}/result` },
        { status: 409 }
      );
    }

    await db.$transaction(async (tx) => {
      if (answers && answers.length > 0) {
        for (const ans of answers) {
          await tx.attemptAnswer.upsert({
            where: {
              attemptId_questionId: {
                attemptId: attempt.id,
                questionId: ans.questionId,
              },
            },
            update: {
              selectedOption: ans.selectedOption ?? undefined,
              selectedOptionsJson:
                ans.selectedOptions !== undefined
                  ? ans.selectedOptions
                    ? JSON.stringify(ans.selectedOptions)
                    : null
                  : undefined,
              essayText: ans.essayText ?? undefined,
            },
            create: {
              attemptId: attempt.id,
              questionId: ans.questionId,
              selectedOption: ans.selectedOption ?? null,
              selectedOptionsJson: ans.selectedOptions
                ? JSON.stringify(ans.selectedOptions)
                : null,
              essayText: ans.essayText ?? null,
            },
          });
        }
      }

      await tx.examAttempt.update({
        where: { id: attempt.id },
        data: {
          activeTabId: tabId,
          lastSavedAt: now,
        },
      });
    });

    const remainingSeconds = attempt.expiresAt
      ? Math.max(0, Math.floor((attempt.expiresAt.getTime() - now.getTime()) / 1000))
      : 0;

    return NextResponse.json({
      ok: true,
      serverNow: now.toISOString(),
      remainingSeconds,
    });
  } catch (error) {
    console.error("[EXAM SAVE ERROR]", error);
    return NextResponse.json({ error: "تعذر حفظ الإجابات." }, { status: 500 });
  }
}
