import { NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { gradeAndFinalizeAttempt } from "@/lib/scoring";

export async function POST(
  _req: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const session = await getSession();
  if (!session || !session.candidateId) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const { attemptId } = await context.params;
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
  });

  if (!attempt || attempt.candidateId !== session.candidateId) {
    return NextResponse.json({ error: "المحاولة غير موجودة" }, { status: 404 });
  }

  if (attempt.status !== AttemptStatus.IN_PROGRESS) {
    return NextResponse.json({ attemptId: attempt.id, alreadySubmitted: true });
  }

  const finalized = await gradeAndFinalizeAttempt(attempt.id);
  return NextResponse.json({ ok: true, attempt: finalized });
}
