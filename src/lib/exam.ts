import {
  AttemptStatus,
  CandidateStatus,
  ExamStatus,
  QuestionType,
} from "@prisma/client";
import { db } from "./db";
import { issueCertificateForAttempt } from "./certificate";
import {
  BANK_SIZE,
  buildAttemptOrderPayload,
  isCountBasedExam,
  parseAttemptOrderPayload,
  scoreBankQuestionAnswer,
} from "./question-bank";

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

export interface IncomingAnswerInput {
  questionId: string;
  selectedOption?: string | null;
  selectedOptions?: string[] | null;
  essayText?: string | null;
}

export async function gradeAndFinalizeAttempt(
  attemptId: string,
  approverUserId?: string,
  incomingAnswers?: IncomingAnswerInput[]
) {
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
          user: { select: { fullName: true } },
        },
      },
      certificates: { orderBy: { revision: "desc" }, take: 1 },
    },
  });

  if (!attempt) {
    throw new Error("المحاولة غير موجودة.");
  }

  if (attempt.status === AttemptStatus.GRADED && !approverUserId) {
    return attempt;
  }

  const answerMap = new Map(
    attempt.answers.map((a) => [
      a.questionId,
      {
        selectedOption: a.selectedOption,
        selectedOptionsJson: a.selectedOptionsJson,
        essayText: a.essayText,
        graderNote: a.graderNote,
        pointsAwarded: a.pointsAwarded,
      },
    ])
  );

  if (incomingAnswers && incomingAnswers.length > 0) {
    for (const ans of incomingAnswers) {
      const prev = answerMap.get(ans.questionId);
      answerMap.set(ans.questionId, {
        selectedOption:
          ans.selectedOption !== undefined ? ans.selectedOption : (prev?.selectedOption ?? null),
        selectedOptionsJson:
          ans.selectedOptions !== undefined
            ? ans.selectedOptions
              ? JSON.stringify(ans.selectedOptions)
              : null
            : (prev?.selectedOptionsJson ?? null),
        essayText: ans.essayText !== undefined ? ans.essayText : (prev?.essayText ?? null),
        graderNote: prev?.graderNote ?? null,
        pointsAwarded: prev?.pointsAwarded ?? null,
      });
    }
  }

  const orderPayload = parseAttemptOrderPayload(attempt.questionOrderJson);
  const useBankScoring = isCountBasedExam({
    examId: attempt.exam.id,
    totalQuestions: attempt.exam.questions.length,
    passingScore: attempt.exam.passingScore,
  });

  let autoScore = 0;
  let manualScore = 0;
  let maxPossibleScore = 0;
  let correctCount = 0;
  let hasUngradedEssay = false;
  const now = new Date();

  const gradedRows: Array<{
    attemptId: string;
    questionId: string;
    selectedOption: string | null;
    selectedOptionsJson: string | null;
    essayText: string | null;
    graderNote: string | null;
    isCorrect: boolean | null;
    pointsAwarded: number | null;
    gradedAt: Date;
  }> = [];

  if (useBankScoring) {
    maxPossibleScore = BANK_SIZE;
    for (const question of attempt.exam.questions) {
      const ans = answerMap.get(question.id);
      const result = scoreBankQuestionAnswer({
        bankQuestionId: question.orderIndex,
        selectedOption: ans?.selectedOption,
        optionPermutation: orderPayload.optionOrders[question.id],
      });
      autoScore += result.pointsAwarded;
      if (result.isCorrect) correctCount += 1;
      gradedRows.push({
        attemptId: attempt.id,
        questionId: question.id,
        selectedOption: ans?.selectedOption ?? null,
        selectedOptionsJson: ans?.selectedOptionsJson ?? null,
        essayText: ans?.essayText ?? null,
        graderNote: ans?.graderNote ?? null,
        isCorrect: result.isCorrect,
        pointsAwarded: result.pointsAwarded,
        gradedAt: now,
      });
    }
  } else {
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

        gradedRows.push({
          attemptId: attempt.id,
          questionId: question.id,
          selectedOption: ans?.selectedOption ?? null,
          selectedOptionsJson: ans?.selectedOptionsJson ?? null,
          essayText: ans?.essayText ?? null,
          graderNote: ans?.graderNote ?? null,
          isCorrect: isRight,
          pointsAwarded: pts,
          gradedAt: now,
        });
      } else if (question.type === QuestionType.MULTIPLE_SELECT) {
        const expected = parseOptionsArray(question.correctOptionsJson);
        const selected = parseOptionsArray(ans?.selectedOptionsJson);
        const isRight = sameStringSets(expected, selected);
        const pts = isRight ? question.points : 0;
        autoScore += pts;
        if (isRight) correctCount += 1;

        gradedRows.push({
          attemptId: attempt.id,
          questionId: question.id,
          selectedOption: ans?.selectedOption ?? null,
          selectedOptionsJson: ans?.selectedOptionsJson ?? null,
          essayText: ans?.essayText ?? null,
          graderNote: ans?.graderNote ?? null,
          isCorrect: isRight,
          pointsAwarded: pts,
          gradedAt: now,
        });
      } else {
        if (ans && ans.pointsAwarded !== null && ans.pointsAwarded !== undefined) {
          manualScore += ans.pointsAwarded;
          if (ans.pointsAwarded >= question.points * 0.6) {
            correctCount += 1;
          }
          gradedRows.push({
            attemptId: attempt.id,
            questionId: question.id,
            selectedOption: null,
            selectedOptionsJson: null,
            essayText: ans.essayText ?? null,
            graderNote: ans.graderNote ?? null,
            isCorrect: ans.pointsAwarded >= question.points * 0.6,
            pointsAwarded: ans.pointsAwarded,
            gradedAt: now,
          });
        } else {
          hasUngradedEssay = true;
          gradedRows.push({
            attemptId: attempt.id,
            questionId: question.id,
            selectedOption: null,
            selectedOptionsJson: null,
            essayText: ans?.essayText ?? null,
            graderNote: ans?.graderNote ?? null,
            isCorrect: null,
            pointsAwarded: null,
            gradedAt: now,
          });
        }
      }
    }
  }

  const rawTotal = autoScore + manualScore;
  const percentage =
    maxPossibleScore > 0 ? Math.round((rawTotal / maxPossibleScore) * 1000) / 10 : 0;
  const storedScore = useBankScoring ? correctCount : percentage;

  const submittedAt = attempt.submittedAt ?? now;
  const startedAt = attempt.startedAt ?? submittedAt;
  const diffMinutes = Math.max(
    1,
    Math.round((submittedAt.getTime() - startedAt.getTime()) / 60000)
  );
  const cappedMinutes = Math.min(attempt.exam.durationMinutes, diffMinutes);

  const nextStatus = hasUngradedEssay ? AttemptStatus.PENDING_GRADING : AttemptStatus.GRADED;
  const passed = hasUngradedEssay
    ? null
    : (useBankScoring ? correctCount : percentage) >= attempt.exam.passingScore;

  const nextCandidateStatus =
    nextStatus === AttemptStatus.PENDING_GRADING
      ? CandidateStatus.COMPLETED_EXAM
      : passed
        ? CandidateStatus.PASSED
        : CandidateStatus.FAILED;

  const finalized = await db.$transaction(async (tx) => {
    await tx.attemptAnswer.deleteMany({
      where: { attemptId: attempt.id },
    });

    if (gradedRows.length > 0) {
      await tx.attemptAnswer.createMany({
        data: gradedRows,
      });
    }

    const [updatedAttempt] = await Promise.all([
      tx.examAttempt.update({
        where: { id: attempt.id },
        data: {
          status: nextStatus,
          submittedAt,
          timeSpentMinutes: attempt.timeSpentMinutes ?? cappedMinutes,
          autoScore,
          manualScore,
          totalScore: storedScore,
          maxPossibleScore,
          correctCount,
          totalQuestions: useBankScoring ? BANK_SIZE : attempt.exam.questions.length,
          passed,
          approvedById: approverUserId ?? attempt.approvedById,
          resultApprovedAt: !hasUngradedEssay ? now : attempt.resultApprovedAt,
        },
        include: {
          exam: true,
          candidate: { include: { user: { select: { fullName: true } } } },
          certificates: { orderBy: { revision: "desc" }, take: 1 },
        },
      }),
      tx.candidateProfile.update({
        where: { id: attempt.candidateId },
        data: { status: nextCandidateStatus },
      }),
    ]);

    return updatedAttempt;
  });

  if (!hasUngradedEssay && passed === true) {
    await issueCertificateForAttempt(finalized.id, { generateFiles: false });
  }

  return finalized;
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

  const orderPayload = buildAttemptOrderPayload(
    exam.questions.map((q) => {
      let optionCount = 4;
      try {
        const parsed = JSON.parse(q.optionsJson);
        if (Array.isArray(parsed) && parsed.length > 0) {
          optionCount = parsed.length;
        }
      } catch {
        optionCount = 4;
      }
      return { id: q.id, optionCount };
    }),
    exam.shuffleQuestions
  );

  return db.examAttempt.create({
    data: {
      candidateId,
      examId,
      status: AttemptStatus.NOT_STARTED,
      startedAt: null,
      expiresAt: null,
      questionOrderJson: JSON.stringify(orderPayload),
      totalQuestions: exam.questions.length,
      maxPossibleScore: exam.questions.reduce((acc, q) => acc + q.points, 0),
    },
  });
}

export async function activateAttemptClock(attemptId: string, tabId?: string) {
  const attempt = await db.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: { questions: { orderBy: { orderIndex: "asc" } } },
      },
    },
  });

  if (!attempt) throw new Error("المحاولة غير موجودة.");
  if (attempt.status === AttemptStatus.GRADED || attempt.status === AttemptStatus.PENDING_GRADING) {
    return attempt;
  }
  if (attempt.status === AttemptStatus.IN_PROGRESS && attempt.expiresAt) {
    return attempt;
  }

  const parsedPayload = parseAttemptOrderPayload(attempt.questionOrderJson);
  let nextQuestionOrderJson = attempt.questionOrderJson;
  if (Object.keys(parsedPayload.optionOrders).length === 0 && attempt.exam.questions.length > 0) {
    const regenerated = buildAttemptOrderPayload(
      attempt.exam.questions.map((q) => ({ id: q.id, optionCount: 4 })),
      attempt.exam.shuffleQuestions
    );
    if (parsedPayload.order.length > 0) {
      regenerated.order = parsedPayload.order;
    }
    nextQuestionOrderJson = JSON.stringify(regenerated);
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
      questionOrderJson: nextQuestionOrderJson,
      activeTabId: tabId || attempt.activeTabId,
    },
  });
}
