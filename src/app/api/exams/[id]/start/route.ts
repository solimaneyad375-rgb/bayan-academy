import { NextResponse } from "next/server";
import { AttemptStatus, CandidateStatus, ExamStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { gradeAndFinalizeAttempt } from "@/lib/scoring";

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !session.candidateId) {
    return NextResponse.json({ error: "يجب تسجيل الدخول بحساب متقدمة" }, { status: 401 });
  }

  const { id: examId } = await context.params;

  const candidate = await prisma.candidateProfile.findUnique({
    where: { id: session.candidateId },
    include: { exam: true },
  });

  if (!candidate || candidate.examId !== examId) {
    return NextResponse.json({ error: "الامتحان غير مخصص لملفك" }, { status: 403 });
  }

  if (candidate.status === CandidateStatus.NEW) {
    return NextResponse.json(
      { error: "طلبك ما زال قيد المراجعة من إدارة الأكاديمية." },
      { status: 403 }
    );
  }

  if (candidate.status === CandidateStatus.REJECTED) {
    return NextResponse.json(
      { error: "عذرًا، تم رفض طلب الالتحاق بهذا الامتحان." },
      { status: 403 }
    );
  }

  const exam = candidate.exam;
  if (exam.status !== ExamStatus.PUBLISHED) {
    return NextResponse.json({ error: "الامتحان غير متاح حاليًا." }, { status: 400 });
  }

  // Check if there's already an attempt
  const existingAttempt = await prisma.examAttempt.findFirst({
    where: { candidateId: candidate.id, examId: exam.id },
    orderBy: { createdAt: "desc" },
  });

  if (existingAttempt) {
    if (existingAttempt.status === AttemptStatus.IN_PROGRESS) {
      const deadlineMs =
        existingAttempt.startedAt.getTime() + exam.durationMinutes * 60 * 1000;
      if (Date.now() > deadlineMs) {
        const finalized = await gradeAndFinalizeAttempt(existingAttempt.id);
        return NextResponse.json({
          attemptId: finalized.id,
          alreadySubmitted: true,
        });
      }
      return NextResponse.json({ attemptId: existingAttempt.id, resumed: true });
    }

    if (exam.singleAttemptLocked) {
      return NextResponse.json(
        {
          error: "لقد أدّيتِ هذا الامتحان بالفعل، والنظام يتيح محاولة واحدة فقط.",
          attemptId: existingAttempt.id,
          alreadySubmitted: true,
        },
        { status: 409 }
      );
    }
  }

  const allQuestions = await prisma.question.findMany({
    where: { examId: exam.id },
    orderBy: { orderIndex: "asc" },
  });

  if (allQuestions.length === 0) {
    return NextResponse.json(
      { error: "لا توجد أسئلة مضافة في هذا الامتحان بعد." },
      { status: 400 }
    );
  }

  const selectedQuestions = allQuestions.slice(
    0,
    Math.min(allQuestions.length, exam.totalQuestionsLimit)
  );
  const orderedIds = (
    exam.shuffleQuestions ? shuffleArray(selectedQuestions) : selectedQuestions
  ).map((q) => q.id);

  const attempt = await prisma.examAttempt.create({
    data: {
      candidateId: candidate.id,
      examId: exam.id,
      status: AttemptStatus.IN_PROGRESS,
      questionOrderJson: JSON.stringify(orderedIds),
      startedAt: new Date(),
      totalQuestions: orderedIds.length,
    },
  });

  return NextResponse.json({ attemptId: attempt.id, created: true }, { status: 201 });
}
