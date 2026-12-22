import { NextRequest, NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ensureCandidateProfile, gradeAndFinalizeAttempt } from "@/lib/exam";

const submitSchema = z
  .object({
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
  })
  .optional();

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

    const attempt = await db.examAttempt.findUnique({
      where: { id: attemptId },
    });

    if (!attempt || attempt.candidateId !== profile.id) {
      return NextResponse.json({ error: "المحاولة غير موجودة." }, { status: 404 });
    }

    // Idempotent return if already submitted
    if (
      attempt.status === AttemptStatus.GRADED ||
      attempt.status === AttemptStatus.PENDING_GRADING
    ) {
      return NextResponse.json({
        ok: true,
        alreadySubmitted: true,
        redirectTo: `/exam/${attempt.id}/result`,
      });
    }

    const rawBody = await request.json().catch(() => ({}));
    const parsed = submitSchema.safeParse(rawBody);
    const answers = parsed.success ? parsed.data?.answers : undefined;

    if (answers && answers.length > 0) {
      for (const ans of answers) {
        await db.attemptAnswer.upsert({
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

    await gradeAndFinalizeAttempt(attempt.id);

    return NextResponse.json({
      ok: true,
      redirectTo: `/exam/${attempt.id}/result`,
    });
  } catch (error) {
    console.error("[EXAM SUBMIT ERROR]", error);
    return NextResponse.json({ error: "تعذر تسليم الامتحان." }, { status: 500 });
  }
}
