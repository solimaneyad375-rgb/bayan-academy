import { NextRequest, NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  activateAttemptClock,
  closeExpiredAttempts,
  createAttemptDraft,
  ensureCandidateProfile,
} from "@/lib/exam";

const startRequestSchema = z.union([
  z.object({
    examId: z.string().min(1),
  }),
  z.object({
    attemptId: z.string().min(1),
    acknowledgeRules: z.literal(true),
    tabId: z.string().optional(),
  }),
]);

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولًا." }, { status: 401 });
    }

    const profile = await ensureCandidateProfile(user.id);
    await closeExpiredAttempts({ candidateId: profile.id });

    const body = await request.json().catch(() => null);
    const parsed = startRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "طلب غير صالح." }, { status: 400 });
    }

    if ("attemptId" in parsed.data) {
      const attempt = await db.examAttempt.findUnique({
        where: { id: parsed.data.attemptId },
      });

      if (!attempt || attempt.candidateId !== profile.id) {
        return NextResponse.json({ error: "المحاولة غير موجودة." }, { status: 404 });
      }

      if (
        attempt.status === AttemptStatus.GRADED ||
        attempt.status === AttemptStatus.PENDING_GRADING
      ) {
        return NextResponse.json({
          ok: true,
          attemptId: attempt.id,
          redirectTo: `/exam/${attempt.id}/result`,
        });
      }

      const active = await activateAttemptClock(attempt.id, parsed.data.tabId);
      return NextResponse.json({
        ok: true,
        attemptId: active.id,
        redirectTo: `/exam/${active.id}`,
      });
    }

    const attempt = await createAttemptDraft(profile.id, parsed.data.examId);
    const redirectTo =
      attempt.status === AttemptStatus.IN_PROGRESS
        ? `/exam/${attempt.id}`
        : attempt.status === AttemptStatus.GRADED || attempt.status === AttemptStatus.PENDING_GRADING
          ? `/exam/${attempt.id}/result`
          : `/exam/${attempt.id}/intro`;

    return NextResponse.json({
      ok: true,
      attemptId: attempt.id,
      status: attempt.status,
      redirectTo,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "تعذر بدء الامتحان.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
