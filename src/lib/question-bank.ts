import crypto from "crypto";
import questionsBankJson from "@/data/questions.json";
import {
  QUESTION_BANK_EXAM_ID,
  QUESTION_BANK_PASS_COUNT,
  QUESTION_BANK_TOTAL,
  isCountBasedExam,
} from "./score-format";

export { QUESTION_BANK_EXAM_ID, QUESTION_BANK_PASS_COUNT, QUESTION_BANK_TOTAL, isCountBasedExam };

export interface BankQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  topic: string;
}

interface QuestionBankFile {
  questionCount: number;
  marksPerQuestion: number;
  correctIndexIsZeroBased: boolean;
  questions: BankQuestion[];
}

const QUESTION_BANK = questionsBankJson as QuestionBankFile;

if (
  !Array.isArray(QUESTION_BANK.questions) ||
  QUESTION_BANK.questions.length !== QUESTION_BANK_TOTAL
) {
  throw new Error(
    `Expected ${QUESTION_BANK_TOTAL} questions in src/data/questions.json, found ${QUESTION_BANK.questions?.length ?? 0}.`
  );
}

const BANK_BY_ID = new Map<number, BankQuestion>(
  QUESTION_BANK.questions.map((q) => [q.id, q])
);

export const BANK_MARKS_PER_QUESTION = QUESTION_BANK.marksPerQuestion || 1;
export const BANK_SIZE = QUESTION_BANK.questions.length;

export function getBankQuestionsServerOnly(): readonly BankQuestion[] {
  return QUESTION_BANK.questions;
}

export function getBankQuestionByIdServerOnly(id: number): BankQuestion | undefined {
  return BANK_BY_ID.get(id);
}

/**
 * Generates an unbiased Fisher-Yates permutation of [0, 1, 2, 3].
 * Entry `perm[displayIdx] = originalIdx` maps the displayed option back to questions.json.
 */
export function generateShuffledOptionOrder(length = 4): number[] {
  const perm = Array.from({ length }, (_, idx) => idx);
  for (let i = perm.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = perm[i]!;
    perm[i] = perm[j]!;
    perm[j] = tmp;
  }
  return perm;
}

export interface AttemptOrderPayload {
  order: string[];
  optionOrders: Record<string, number[]>;
}

export function buildAttemptOrderPayload(
  questions: Array<{ id: string; optionCount?: number }>,
  shuffleQuestions: boolean
): AttemptOrderPayload {
  const order = questions.map((q) => q.id);
  if (shuffleQuestions) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      const tmp = order[i]!;
      order[i] = order[j]!;
      order[j] = tmp;
    }
  }

  const optionOrders: Record<string, number[]> = {};
  for (const q of questions) {
    optionOrders[q.id] = generateShuffledOptionOrder(q.optionCount ?? 4);
  }

  return { order, optionOrders };
}

export function parseAttemptOrderPayload(raw: string): AttemptOrderPayload {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return {
        order: parsed.map(String),
        optionOrders: {},
      };
    }
    if (parsed && typeof parsed === "object") {
      const order = Array.isArray(parsed.order) ? parsed.order.map(String) : [];
      const optionOrders: Record<string, number[]> = {};
      if (parsed.optionOrders && typeof parsed.optionOrders === "object") {
        for (const [k, v] of Object.entries(parsed.optionOrders)) {
          if (Array.isArray(v) && v.every((n) => typeof n === "number" && Number.isInteger(n))) {
            optionOrders[k] = v;
          }
        }
      }
      return { order, optionOrders };
    }
  } catch {
    // Fallback below
  }
  return { order: [], optionOrders: {} };
}

/**
 * Remaps the student's selected option (display index "0".."3") back to the
 * original 0..3 index using this attempt's permutation, then scores strictly
 * against src/data/questions.json on the server.
 */
export function scoreBankQuestionAnswer(params: {
  bankQuestionId: number;
  selectedOption: string | null | undefined;
  optionPermutation?: number[];
}): {
  originalIndex: number | null;
  isCorrect: boolean;
  pointsAwarded: number;
} {
  const bankQ = BANK_BY_ID.get(params.bankQuestionId);
  if (!bankQ) {
    throw new Error(`Missing question id=${params.bankQuestionId} in src/data/questions.json`);
  }

  const rawSelected = params.selectedOption?.trim();
  if (!rawSelected) {
    return { originalIndex: null, isCorrect: false, pointsAwarded: 0 };
  }

  const parsedDisplayIdx = Number.parseInt(rawSelected, 10);
  if (!Number.isInteger(parsedDisplayIdx) || parsedDisplayIdx < 0 || parsedDisplayIdx >= 4) {
    return { originalIndex: null, isCorrect: false, pointsAwarded: 0 };
  }

  const perm =
    params.optionPermutation && params.optionPermutation.length === 4
      ? params.optionPermutation
      : [0, 1, 2, 3];

  const originalIndex = perm[parsedDisplayIdx] ?? null;
  const isCorrect = originalIndex !== null && originalIndex === bankQ.correctIndex;
  return {
    originalIndex,
    isCorrect,
    pointsAwarded: isCorrect ? BANK_MARKS_PER_QUESTION : 0,
  };
}
