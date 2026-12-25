export const QUESTION_BANK_EXAM_ID = "exam-batch-5";
export const QUESTION_BANK_TOTAL = 36;
export const QUESTION_BANK_PASS_COUNT = 25;

export function isCountBasedExam(params: {
  examId?: string | null;
  totalQuestions?: number | null;
  maxPossibleScore?: number | null;
  passingScore?: number | null;
}): boolean {
  if (params.examId === QUESTION_BANK_EXAM_ID) return true;
  if (
    params.totalQuestions === QUESTION_BANK_TOTAL &&
    (params.maxPossibleScore === undefined ||
      params.maxPossibleScore === null ||
      params.maxPossibleScore === QUESTION_BANK_TOTAL)
  ) {
    return true;
  }
  if (
    params.totalQuestions &&
    params.totalQuestions > 0 &&
    params.maxPossibleScore &&
    params.maxPossibleScore === params.totalQuestions &&
    params.passingScore !== undefined &&
    params.passingScore !== null &&
    params.passingScore <= params.totalQuestions
  ) {
    return true;
  }
  return false;
}

export function formatExamScore(params: {
  examId?: string | null;
  totalScore: number;
  correctCount?: number | null;
  totalQuestions?: number | null;
  maxPossibleScore?: number | null;
  passingScore?: number | null;
}): string {
  if (isCountBasedExam(params)) {
    const score =
      params.correctCount !== undefined && params.correctCount !== null
        ? Math.round(params.correctCount)
        : Math.round(params.totalScore);
    const total = params.totalQuestions || QUESTION_BANK_TOTAL;
    return `${score} / ${total}`;
  }
  return `${Math.round(params.totalScore)}%`;
}

export function formatCertificateScore(params: {
  scorePercentage: number;
  serialNumber?: string | null;
  attempt?: {
    examId?: string | null;
    correctCount?: number | null;
    totalQuestions?: number | null;
    maxPossibleScore?: number | null;
  } | null;
}): string {
  if (
    params.attempt &&
    isCountBasedExam({
      examId: params.attempt.examId,
      totalQuestions: params.attempt.totalQuestions,
      maxPossibleScore: params.attempt.maxPossibleScore,
    })
  ) {
    const score =
      params.attempt.correctCount !== undefined && params.attempt.correctCount !== null
        ? params.attempt.correctCount
        : Math.round(params.scorePercentage);
    const total = params.attempt.totalQuestions || QUESTION_BANK_TOTAL;
    return `${score} / ${total}`;
  }
  if (params.serialNumber?.startsWith("BC-")) {
    return `${Math.round(params.scorePercentage)} / ${QUESTION_BANK_TOTAL}`;
  }
  return `${Math.round(params.scorePercentage)}%`;
}

export function formatPassMark(params: {
  examId?: string | null;
  passingScore: number;
  totalQuestions?: number | null;
}): string {
  const total = params.totalQuestions || QUESTION_BANK_TOTAL;
  if (
    params.examId === QUESTION_BANK_EXAM_ID ||
    total === QUESTION_BANK_TOTAL ||
    params.passingScore <= total
  ) {
    return `${Math.round(params.passingScore)} من ${total}`;
  }
  return `${Math.round(params.passingScore)}%`;
}
