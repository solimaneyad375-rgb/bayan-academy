import { AttemptStatus, CandidateStatus, QuestionType } from "@prisma/client";
import { prisma } from "./prisma";

export async function gradeAndFinalizeAttempt(attemptId: string, approverUserId?: string) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: true,
      candidate: true,
      answers: {
        include: {
          question: true,
        },
      },
    },
  });

  if (!attempt) {
    throw new Error("المحاولة غير موجودة");
  }

  const allQuestions = await prisma.question.findMany({
    where: { examId: attempt.examId },
  });

  const maxPossibleScore =
    allQuestions.reduce((acc, q) => acc + (q.points || 0), 0) || 100;

  let autoScore = 0;
  let manualScore = 0;
  let correctCount = 0;
  let hasUngradedEssay = false;

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  for (const q of allQuestions) {
    const ans = answerMap.get(q.id);
    if (q.type === QuestionType.ESSAY) {
      if (!ans || ans.pointsAwarded === null || ans.pointsAwarded === undefined) {
        hasUngradedEssay = true;
      } else {
        manualScore += ans.pointsAwarded;
        if (ans.pointsAwarded >= q.points * 0.5) {
          correctCount++;
        }
      }
    } else {
      const isRight =
        Boolean(ans?.selectedOption) &&
        ans?.selectedOption?.trim() === q.correctOption?.trim();
      const awarded = isRight ? q.points : 0;
      autoScore += awarded;
      if (isRight) correctCount++;

      if (ans) {
        await prisma.attemptAnswer.update({
          where: { id: ans.id },
          data: {
            isCorrect: isRight,
            pointsAwarded: awarded,
            gradedAt: new Date(),
          },
        });
      }
    }
  }

  const rawTotal = autoScore + manualScore;
  const percentage = Math.round((rawTotal / maxPossibleScore) * 100);
  const now = new Date();
  const submittedAt = attempt.submittedAt ?? now;
  const elapsedMinutes =
    attempt.timeSpentMinutes ??
    Math.max(
      1,
      Math.min(
        attempt.exam.durationMinutes,
        Math.round((submittedAt.getTime() - attempt.startedAt.getTime()) / 60000)
      )
    );

  const attemptStatus = hasUngradedEssay
    ? AttemptStatus.PENDING_GRADING
    : AttemptStatus.GRADED;
  const passed = hasUngradedEssay ? null : percentage >= attempt.exam.passingScore;

  const candidateStatus = hasUngradedEssay
    ? CandidateStatus.COMPLETED_EXAM
    : passed
      ? CandidateStatus.PASSED
      : CandidateStatus.FAILED;

  const updatedAttempt = await prisma.$transaction(async (tx) => {
    const updated = await tx.examAttempt.update({
      where: { id: attempt.id },
      data: {
        status: attemptStatus,
        submittedAt,
        timeSpentMinutes: elapsedMinutes,
        autoScore,
        manualScore,
        totalScore: percentage,
        maxPossibleScore,
        correctCount,
        totalQuestions: allQuestions.length,
        passed,
        approvedById: !hasUngradedEssay && approverUserId ? approverUserId : attempt.approvedById,
        resultApprovedAt: !hasUngradedEssay ? attempt.resultApprovedAt ?? now : null,
      },
    });

    await tx.candidateProfile.update({
      where: { id: attempt.candidateId },
      data: {
        status: candidateStatus,
      },
    });

    return updated;
  });

  return updatedAttempt;
}

export async function generateNextFileNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.candidateProfile.count();
  const seq = 420 + count + 1;
  let candidateCode = `BYN-${year}-${String(seq).padStart(4, "0")}`;
  // Ensure uniqueness
  while (await prisma.candidateProfile.findUnique({ where: { fileNumber: candidateCode } })) {
    const randomBump = Math.floor(Math.random() * 900) + 100;
    candidateCode = `BYN-${year}-${randomBump}${count}`;
  }
  return candidateCode;
}
