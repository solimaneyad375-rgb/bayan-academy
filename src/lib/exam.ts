import {
  AttemptStatus,
  CandidateStatus,
  ExamStatus,
  QuestionType,
} from "@prisma/client";
import { db } from "./db";
import { issueCertificateForAttempt } from "./certificate";

export async function generateNextFileNumber(): Promise<string> {
  const count = await db.candidateProfile.count();
  const base = 418 + count + 1;
  return `BYN-${String(base).padStart(4, "0")}`;
}

export async function ensureCandidateProfile(userId: string) {
  const existing = await db.candidateProfile.findUnique({
    where: { userId },
  });
  if (existing) return existing;

  const user = await db.user.findUnique({ where: { id: userId } });
  const fileNumber = await generateNextFileNumber();
  const settings = await db.academySettings.findUnique({ where: { id: "default" } });

  return db.candidateProfile.create({
    data: {
      userId,
      fileNumber,
      batchName: settings?.currentBatchName || "الدفعة الرابعة",
      whatsapp: user?.phone || "",
      status: CandidateStatus.APPROVED,
      pledgeAccepted: true,
      approvedAt: new Date(),
    },
  });
}

function parseOptionsArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((v) => String(v).trim()).filter(Boolean).sort();
    }
    return [];
  } catch {
    return [];
  }
}

function sameStringSets(a: string[], b: string[]): boolean {
  if (a.length === 0 || a.length !== b.length) return false;
  return a.every((val, idx) => val === b[idx]);
}

export async function gradeAndFinalizeAttempt(attemptId: string, approverUserId?: string) {
  const attempt = await db.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          questions: { orderBy: { orderIndex: "asc" } },
        },
      },
      answers: true,
      candidate: {
        include: {
          user: true,
        },
      },
      certificates: true,
    },
  });

  if (!attempt) {
    throw new Error("المحاولة غير موجودة.");
  }

  // Idempotent return if already finalized and not triggered by manual examiner grading
  if (attempt.status === AttemptStatus.GRADED && !approverUserId) {
    return attempt;
  }

  const answerMap = new Map(attempt.answers.map((a) => [a.questionId, a]));

  let autoScore = 0;
  let manualScore = 0;
  let maxPossibleScore = 0;
  let correctCount = 0;
  let hasUngradedEssay = false;

  const updates: Array<{
    questionId: string;
    isCorrect: boolean | null;
    pointsAwarded: number | null;
  }> = [];

  for (const question of attempt.exam.questions) {
    maxPossibleScore += question.points;
    const ans = answerMap.get(question.id);

    if (question.type === QuestionType.MCQ || question.type === QuestionType.TRUE_FALSE) {
      const isRight =
        Boolean(ans?.selectedOption) &&
        Boolean(question.correctOption) &&
        ans!.selectedOption!.trim() === question.correctOption!.trim();

      const pts = isRight ? question.points : 0;
      autoScore += pts;
      if (isRight) correctCount += 1;

      updates.push({
        questionId: question.id,
        isCorrect: isRight,
        pointsAwarded: pts,
      });
    } else if (question.type === QuestionType.MULTIPLE_SELECT) {
      const expected = parseOptionsArray(question.correctOptionsJson);
      const selected = parseOptionsArray(ans?.selectedOptionsJson);
      const isRight = sameStringSets(expected, selected);
      const pts = isRight ? question.points : 0;
      autoScore += pts;
      if (isRight) correctCount += 1;

      updates.push({
        questionId: question.id,
        isCorrect: isRight,
        pointsAwarded: pts,
      });
    } else {
      // ESSAY question
      if (ans && ans.pointsAwarded !== null && ans.pointsAwarded !== undefined) {
        manualScore += ans.pointsAwarded;
        if (ans.pointsAwarded >= question.points * 0.6) {
          correctCount += 1;
        }
      } else {
        hasUngradedEssay = true;
      }
    }
  }

  const rawTotal = autoScore + manualScore;
  const percentage =
    maxPossibleScore > 0 ? Math.round((rawTotal / maxPossibleScore) * 1000) / 10 : 0;

  const now = new Date();
  const submittedAt = attempt.submittedAt ?? now;
  const startedAt = attempt.startedAt ?? submittedAt;
  const diffMinutes = Math.max(
    1,
    Math.round((submittedAt.getTime() - startedAt.getTime()) / 60000)
  );
  const cappedMinutes = Math.min(attempt.exam.durationMinutes, diffMinutes);

  const nextStatus = hasUngradedEssay ? AttemptStatus.PENDING_GRADING : AttemptStatus.GRADED;
  const passed = hasUngradedEssay ? null : percentage >= attempt.exam.passingScore;

  const nextCandidateStatus =
    nextStatus === AttemptStatus.PENDING_GRADING
      ? CandidateStatus.COMPLETED_EXAM
      : passed
        ? CandidateStatus.PASSED
        : CandidateStatus.FAILED;

  const finalized = await db.$transaction(async (tx) => {
    for (const u of updates) {
      await tx.attemptAnswer.upsert({
        where: {
          attemptId_questionId: {
            attemptId: attempt.id,
            questionId: u.questionId,
          },
        },
        update: {
          isCorrect: u.isCorrect,
          pointsAwarded: u.pointsAwarded,
          gradedAt: now,
        },
        create: {
          attemptId: attempt.id,
          questionId: u.questionId,
          isCorrect: u.isCorrect,
          pointsAwarded: u.pointsAwarded,
          gradedAt: now,
        },
      });
    }

    const updatedAttempt = await tx.examAttempt.update({
      where: { id: attempt.id },
      data: {
        status: nextStatus,
        submittedAt,
        timeSpentMinutes: attempt.timeSpentMinutes ?? cappedMinutes,
        autoScore,
        manualScore,
        totalScore: percentage,
        maxPossibleScore,
        correctCount,
        totalQuestions: attempt.exam.questions.length,
        passed,
        approvedById: approverUserId ?? attempt.approvedById,
        resultApprovedAt: !hasUngradedEssay ? now : attempt.resultApprovedAt,
      },
      include: {
        exam: true,
        candidate: { include: { user: true } },
        certificates: { orderBy: { revision: "desc" } },
      },
    });

    await tx.candidateProfile.update({
      where: { id: attempt.candidateId },
      data: { status: nextCandidateStatus },
    });

    return updatedAttempt;
  });

  // Auto-issue certificate immediately on pass when no essay review is pending
  if (!hasUngradedEssay && passed === true) {
    await issueCertificateForAttempt(finalized.id);
  }

  return db.examAttempt.findUniqueOrThrow({
    where: { id: finalized.id },
    include: {
      exam: true,
      candidate: { include: { user: true } },
      certificates: { orderBy: { revision: "desc" } },
    },
  });
}

/**
 * Background / on-request sweeper: automatically closes & submits any attempt past expiresAt.
 */
export async function closeExpiredAttempts(filter?: { candidateId?: string; attemptId?: string }) {
  const now = new Date();
  const expired = await db.examAttempt.findMany({
    where: {
      status: AttemptStatus.IN_PROGRESS,
      expiresAt: { lte: now },
      ...(filter?.candidateId ? { candidateId: filter.candidateId } : {}),
      ...(filter?.attemptId ? { id: filter.attemptId } : {}),
    },
    select: { id: true },
    take: 25,
  });

  for (const row of expired) {
    await gradeAndFinalizeAttempt(row.id);
  }

  return expired.length;
}

export async function createAttemptDraft(candidateId: string, examId: string) {
  const exam = await db.exam.findUnique({
    where: { id: examId },
    include: { questions: { orderBy: { orderIndex: "asc" } } },
  });

  if (!exam || exam.status !== ExamStatus.PUBLISHED) {
    throw new Error("هذا الامتحان غير متاح حاليًا.");
  }

  const existing = await db.examAttempt.findFirst({
    where: { candidateId, examId },
    orderBy: { createdAt: "desc" },
  });

  if (existing && !existing.retakeAllowed) {
    return existing;
  }

  const ids = exam.questions.map((q) => q.id);
  if (exam.shuffleQuestions) {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  }

  return db.examAttempt.create({
    data: {
      candidateId,
      examId,
      status: AttemptStatus.NOT_STARTED,
      startedAt: null,
      expiresAt: null,
      questionOrderJson: JSON.stringify(ids),
      totalQuestions: ids.length,
      maxPossibleScore: exam.questions.reduce((acc, q) => acc + q.points, 0),
    },
  });
}

export async function activateAttemptClock(attemptId: string, tabId?: string) {
  const attempt = await db.examAttempt.findUnique({
    where: { id: attemptId },
    include: { exam: true },
  });

  if (!attempt) throw new Error("المحاولة غير موجودة.");
  if (attempt.status === AttemptStatus.GRADED || attempt.status === AttemptStatus.PENDING_GRADING) {
    return attempt;
  }
  if (attempt.status === AttemptStatus.IN_PROGRESS && attempt.expiresAt) {
    return attempt;
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + attempt.exam.durationMinutes * 60 * 1000);

  return db.examAttempt.update({
    where: { id: attempt.id },
    data: {
      status: AttemptStatus.IN_PROGRESS,
      acknowledgedRulesAt: attempt.acknowledgedRulesAt ?? now,
      startedAt: attempt.startedAt ?? now,
      expiresAt,
      activeTabId: tabId || attempt.activeTabId,
    },
  });
}
