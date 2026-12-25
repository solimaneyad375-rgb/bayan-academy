"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import {
  AlertIcon,
  CheckIcon,
  ChevronBackIcon,
  ChevronForwardIcon,
  ClockIcon,
  GridIcon,
  SpinnerIcon,
} from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";

export interface RunnerQuestion {
  id: string;
  orderIndex: number;
  type: "MCQ" | "MULTIPLE_SELECT" | "TRUE_FALSE" | "ESSAY";
  prompt: string;
  options: Array<{ id: string; text: string }>;
  points: number;
}

export interface RunnerAnswerState {
  selectedOption: string | null;
  selectedOptions: string[];
  essayText: string;
}

const DB_NAME = "bayan_exam_offline";
const STORE_NAME = "answers";

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "attemptId" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function persistOfflineAnswers(
  attemptId: string,
  answers: Record<string, RunnerAnswerState>
) {
  const db = await openOfflineDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put({ attemptId, answers, updatedAt: Date.now() });
  } catch {
    // Ignore IDB storage quota errors
  }
}

async function loadOfflineAnswers(
  attemptId: string
): Promise<Record<string, RunnerAnswerState> | null> {
  const db = await openOfflineDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(attemptId);
      req.onsuccess = () => resolve(req.result?.answers ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function clearOfflineAnswers(attemptId: string) {
  const db = await openOfflineDb();
  if (!db) return;
  try {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).delete(attemptId);
  } catch {
    // ignore
  }
}

export function ExamRunnerClient({
  attemptId,
  examTitle,
  expiresAtIso,
  serverNowIso,
  questions,
  initialAnswers,
}: {
  attemptId: string;
  examTitle: string;
  expiresAtIso: string;
  serverNowIso: string;
  questions: RunnerQuestion[];
  initialAnswers: Record<string, RunnerAnswerState>;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, RunnerAnswerState>>(initialAnswers);
  const [online, setOnline] = useState(true);
  const [tabConflict, setTabConflict] = useState(false);
  const [navSheetOpen, setNavSheetOpen] = useState(false);
  const [submitSheetOpen, setSubmitSheetOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Server-anchored clock offset initialized inside effect to keep render pure
  const serverSkewMsRef = useRef<number>(0);
  const expiresMs = useMemo(() => Date.parse(expiresAtIso), [expiresAtIso]);

  const computeRemaining = useCallback(() => {
    const approxServerNow = Date.now() + serverSkewMsRef.current;
    return Math.max(0, Math.floor((expiresMs - approxServerNow) / 1000));
  }, [expiresMs]);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    Math.max(0, Math.floor((Date.parse(expiresAtIso) - Date.parse(serverNowIso)) / 1000))
  );
  const dirtyIdsRef = useRef<Set<string>>(new Set());
  const tabIdRef = useRef<string>("");
  const answersRef = useRef(answers);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    serverSkewMsRef.current = Date.parse(serverNowIso) - Date.now();
  }, [serverNowIso]);

  const flushAnswers = useCallback(
    async (questionIds?: string[]) => {
      if (!tabIdRef.current || tabConflict) return;
      const idsToSave = questionIds ?? Array.from(dirtyIdsRef.current);
      const payloadAnswers = idsToSave.map((qid) => {
        const a = answersRef.current[qid];
        return {
          questionId: qid,
          selectedOption: a?.selectedOption ?? null,
          selectedOptions: a?.selectedOptions ?? null,
          essayText: a?.essayText ?? null,
        };
      });

      try {
        const res = await fetch(`/api/exam/${attemptId}/save`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tabId: tabIdRef.current,
            answers: payloadAnswers,
          }),
        });
        const data = await res.json().catch(() => ({}));

        if (res.status === 409) {
          if (data.conflict) {
            setTabConflict(true);
            return;
          }
          if (data.redirectTo) {
            await clearOfflineAnswers(attemptId);
            router.replace(data.redirectTo);
            return;
          }
        }

        if (res.ok) {
          setOnline(true);
          idsToSave.forEach((id) => dirtyIdsRef.current.delete(id));
          if (data.serverNow) {
            serverSkewMsRef.current = Date.parse(data.serverNow) - Date.now();
          }
        } else {
          setOnline(false);
        }
      } catch {
        setOnline(false);
      }
    },
    [attemptId, router, tabConflict]
  );

  // Initialize one-tab guard, IndexedDB recovery, and online/offline listeners
  useEffect(() => {
    const key = `bayan_tab_${attemptId}`;
    let tabId = window.sessionStorage.getItem(key);
    if (!tabId) {
      tabId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem(key, tabId);
    }
    tabIdRef.current = tabId;

    // BroadcastChannel detects duplicate tabs immediately
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(`bayan_exam_${attemptId}`);
      channel.postMessage({ type: "HELLO", tabId });
      channel.onmessage = (evt) => {
        if (evt.data?.type === "HELLO" && evt.data.tabId !== tabId) {
          channel?.postMessage({ type: "ACTIVE_TAB", tabId });
        } else if (evt.data?.type === "ACTIVE_TAB" && evt.data.tabId !== tabId) {
          setTabConflict(true);
        }
      };
    }

    // Hydrate offline IndexedDB answers if any newer local entries exist
    loadOfflineAnswers(attemptId).then((savedLocal) => {
      if (savedLocal) {
        setAnswers((prev) => {
          const merged = { ...prev, ...savedLocal };
          Object.keys(savedLocal).forEach((k) => dirtyIdsRef.current.add(k));
          return merged;
        });
      }
      flushAnswers(Object.keys(savedLocal ?? {}));
    });

    const onOnline = () => {
      setOnline(true);
      flushAnswers(Array.from(dirtyIdsRef.current));
    };
    const onOffline = () => setOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    const syncInitialOnline = window.requestAnimationFrame(() => {
      setOnline(navigator.onLine);
    });

    return () => {
      window.cancelAnimationFrame(syncInitialOnline);
      channel?.close();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [attemptId, flushAnswers]);

  // Auto-retry offline saves every 5 seconds & server clock countdown
  const handleAutoSubmit = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const allAnswers = Object.entries(answersRef.current).map(([questionId, a]) => ({
        questionId,
        selectedOption: a.selectedOption,
        selectedOptions: a.selectedOptions,
        essayText: a.essayText,
      }));
      const res = await fetch(`/api/exam/${attemptId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: allAnswers }),
      });
      const data = await res.json();
      await clearOfflineAnswers(attemptId);
      router.replace(data.redirectTo || `/exam/${attemptId}/result`);
    } catch {
      toast("انتهى الوقت — تعذر الاتصال بالخادم، جارٍ المحاولة...", "warn");
      setSubmitting(false);
    }
  }, [attemptId, router, submitting, toast]);

  useEffect(() => {
    const timer = setInterval(() => {
      const rem = computeRemaining();
      setRemainingSeconds(rem);
      if (rem <= 0) {
        handleAutoSubmit();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [computeRemaining, handleAutoSubmit]);

  useEffect(() => {
    const retryInterval = setInterval(() => {
      if (dirtyIdsRef.current.size > 0 || !online) {
        flushAnswers(Array.from(dirtyIdsRef.current));
      }
    }, 5000);
    return () => clearInterval(retryInterval);
  }, [flushAnswers, online]);

  // Debounced autosave (1s) on answer change
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  function scheduleSave(questionId: string, updatedAnswers: Record<string, RunnerAnswerState>) {
    dirtyIdsRef.current.add(questionId);
    persistOfflineAnswers(attemptId, updatedAnswers);
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      flushAnswers([questionId]);
    }, 1000);
  }

  const currentQuestion = questions[currentIndex]!;
  const currentAnswer = answers[currentQuestion.id] || {
    selectedOption: null,
    selectedOptions: [],
    essayText: "",
  };

  function handleSelectSingle(optionId: string) {
    const nextMap: Record<string, RunnerAnswerState> = {
      ...answers,
      [currentQuestion.id]: {
        ...currentAnswer,
        selectedOption: optionId,
      },
    };
    setAnswers(nextMap);
    scheduleSave(currentQuestion.id, nextMap);
  }

  function handleToggleMulti(optionId: string) {
    const exists = currentAnswer.selectedOptions.includes(optionId);
    const nextOpts = exists
      ? currentAnswer.selectedOptions.filter((id) => id !== optionId)
      : [...currentAnswer.selectedOptions, optionId];
    const nextMap: Record<string, RunnerAnswerState> = {
      ...answers,
      [currentQuestion.id]: {
        ...currentAnswer,
        selectedOptions: nextOpts,
      },
    };
    setAnswers(nextMap);
    scheduleSave(currentQuestion.id, nextMap);
  }

  function handleEssayChange(text: string) {
    const nextMap: Record<string, RunnerAnswerState> = {
      ...answers,
      [currentQuestion.id]: {
        ...currentAnswer,
        essayText: text,
      },
    };
    setAnswers(nextMap);
    scheduleSave(currentQuestion.id, nextMap);
  }

  function isQuestionAnswered(q: RunnerQuestion): boolean {
    const a = answers[q.id];
    if (!a) return false;
    if (q.type === "ESSAY") return a.essayText.trim().length > 0;
    if (q.type === "MULTIPLE_SELECT") return a.selectedOptions.length > 0;
    return Boolean(a.selectedOption);
  }

  const answeredCount = questions.filter(isQuestionAnswered).length;
  const unansweredCount = questions.length - answeredCount;
  const currentAnswered = isQuestionAnswered(currentQuestion);
  const firstUnansweredIndex = questions.findIndex((q) => !isQuestionAnswered(q));
  const maxReachableIndex =
    firstUnansweredIndex === -1 ? questions.length - 1 : firstUnansweredIndex;
  const allAnswered = firstUnansweredIndex === -1;

  function goToQuestion(nextIdx: number) {
    if (nextIdx < 0 || nextIdx >= questions.length) return;
    if (nextIdx > currentIndex && nextIdx > maxReachableIndex) return;
    if (dirtyIdsRef.current.size > 0) {
      flushAnswers(Array.from(dirtyIdsRef.current));
    }
    setCurrentIndex(nextIdx);
    setNavSheetOpen(false);
  }

  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  const timerStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const isLowTime = remainingSeconds <= 300;

  if (tabConflict) {
    return (
      <div className="bayan-container py-12">
        <div className="bayan-card mx-auto max-w-[460px] text-center">
          <div className="mb-3 flex justify-center" style={{ color: "var(--warn)" }}>
            <AlertIcon size={28} />
          </div>
          <h1 className="type-t1 m-0" style={{ color: "var(--ink)" }}>
            الامتحان مفتوح في تبويب آخر
          </h1>
          <p className="type-body-s mt-2 mb-0" style={{ color: "var(--muted)" }}>
            لا يمكن فتح نفس الامتحان في أكثر من تبويب في وقت واحد لضمان سلامة إجاباتك. يرجى إغلاق هذا التبويب والمتابعة من التبويب الأصلي.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col" style={{ backgroundColor: "var(--bg)" }}>
      {/* Sticky Top Bar */}
      <header
        className="sticky top-0 z-30"
        style={{
          backgroundColor: "var(--surface)",
          borderBottom: "1px solid var(--line)",
        }}
      >
        <div className="bayan-container flex h-[56px] items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setNavSheetOpen(true)}
              aria-label="خريطة الأسئلة"
              className="flex h-[38px] w-[38px] cursor-pointer items-center justify-center border-0"
              style={{
                backgroundColor: "var(--surface-2)",
                color: "var(--ink)",
                borderRadius: "14px",
              }}
            >
              <GridIcon size={20} />
            </button>
            <div className="type-body-s font-semibold tabular-nums" style={{ color: "var(--ink)" }}>
              {currentIndex + 1} من {questions.length}
            </div>
          </div>

          <div className="type-micro hidden truncate sm:block" style={{ color: "var(--muted)" }}>
            {examTitle}
          </div>

          <div
            className="flex items-center gap-1.5 px-3 py-1.5"
            style={{
              backgroundColor: isLowTime ? "var(--danger-bg)" : "var(--surface-2)",
              color: isLowTime ? "var(--danger)" : "var(--ink)",
              borderRadius: "999px",
            }}
          >
            <ClockIcon size={16} />
            <span className="ltr-inline type-label tabular-nums" dir="ltr">
              {timerStr}
            </span>
          </div>
        </div>
        <ProgressBar value={answeredCount} max={questions.length} />
      </header>

      {/* Quiet Offline Bar */}
      {!online ? (
        <div
          className="px-5 py-2 text-center"
          style={{
            backgroundColor: "var(--warn-bg)",
            color: "var(--warn)",
            borderBottom: "1px solid var(--line)",
          }}
        >
          <span className="type-label">لا يوجد اتصال — يتم الحفظ عند العودة</span>
        </div>
      ) : null}

      {/* Question Card */}
      <main className="bayan-container flex-1 py-6 pb-[110px]">
        <div className="mx-auto max-w-[760px]">
          <div className="bayan-card">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="type-label" style={{ color: "var(--accent-text)" }}>
                سؤال {currentIndex + 1}
              </span>
              <span className="type-micro tabular-nums" style={{ color: "var(--muted)" }}>
                {currentQuestion.type === "MULTIPLE_SELECT"
                  ? "يمكن اختيار أكثر من إجابة"
                  : currentQuestion.type === "ESSAY"
                    ? "سؤال مقالي"
                    : `${currentQuestion.points} درجة`}
              </span>
            </div>

            <h1 className="type-t1 m-0 mb-6" style={{ color: "var(--ink)" }}>
              {currentQuestion.prompt}
            </h1>

            {currentQuestion.type === "ESSAY" ? (
              <textarea
                rows={6}
                value={currentAnswer.essayText}
                onChange={(e) => handleEssayChange(e.target.value)}
                placeholder="اكتبي إجابتك هنا..."
                className="w-full p-4 font-body text-[15px] leading-[24px]"
                style={{
                  backgroundColor: "var(--surface)",
                  color: "var(--ink)",
                  border: "1px solid var(--line-strong)",
                  borderRadius: "14px",
                  resize: "vertical",
                }}
              />
            ) : currentQuestion.type === "MULTIPLE_SELECT" ? (
              <div className="flex flex-col gap-3" role="group" aria-label="خيارات متعددة">
                {currentQuestion.options.map((opt) => {
                  const selected = currentAnswer.selectedOptions.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="checkbox"
                      aria-checked={selected}
                      onClick={() => handleToggleMulti(opt.id)}
                      className="flex min-h-[52px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-start transition-colors"
                      style={{
                        borderRadius: "14px",
                        border: selected
                          ? "1px solid var(--brand)"
                          : "1px solid var(--line-strong)",
                        backgroundColor: selected ? "var(--brand)" : "var(--surface)",
                        color: selected ? "var(--brand-ink)" : "var(--ink)",
                      }}
                    >
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center border"
                        style={{
                          borderRadius: "4px",
                          borderColor: selected ? "var(--brand-ink)" : "var(--line-strong)",
                          backgroundColor: selected ? "var(--brand-ink)" : "transparent",
                          color: "var(--brand)",
                        }}
                      >
                        {selected ? <CheckIcon size={14} /> : null}
                      </span>
                      <span className="type-body-s font-medium">{opt.text}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col gap-3" role="radiogroup" aria-label="خيارات الإجابة">
                {currentQuestion.options.map((opt) => {
                  const selected = currentAnswer.selectedOption === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectSingle(opt.id)}
                      className="flex min-h-[52px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-start transition-colors"
                      style={{
                        borderRadius: "14px",
                        border: selected
                          ? "1px solid var(--brand)"
                          : "1px solid var(--line-strong)",
                        backgroundColor: selected ? "var(--brand)" : "var(--surface)",
                        color: selected ? "var(--brand-ink)" : "var(--ink)",
                      }}
                    >
                      <span
                        className="flex h-5 w-5 shrink-0 items-center justify-center border"
                        style={{
                          borderRadius: "999px",
                          borderColor: selected ? "var(--brand-ink)" : "var(--line-strong)",
                          backgroundColor: selected ? "var(--brand-ink)" : "transparent",
                          color: "var(--brand)",
                        }}
                      >
                        {selected ? <CheckIcon size={14} /> : null}
                      </span>
                      <span className="type-body-s font-medium">{opt.text}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Sticky Footer */}
      <footer
        className="fixed inset-x-0 bottom-0 z-30"
        style={{
          backgroundColor: "var(--surface)",
          borderTop: "1px solid var(--line)",
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
      >
        <div className="bayan-container flex h-[76px] items-center justify-between gap-3">
          <Button
            variant="secondary"
            onClick={() => goToQuestion(currentIndex - 1)}
            disabled={currentIndex === 0}
          >
            <ChevronForwardIcon size={18} />
            <span>السابق</span>
          </Button>

          {currentIndex === questions.length - 1 ? (
            <Button
              variant="gold"
              disabled={!allAnswered}
              onClick={() => setSubmitSheetOpen(true)}
            >
              تسليم الامتحان
            </Button>
          ) : (
            <Button
              variant="primary"
              disabled={!currentAnswered}
              onClick={() => goToQuestion(currentIndex + 1)}
            >
              <span>التالي</span>
              <ChevronBackIcon size={18} />
            </Button>
          )}
        </div>
      </footer>

      {/* Question Navigator Sheet */}
      {navSheetOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          style={{ backgroundColor: "var(--scrim)" }}
          onClick={() => setNavSheetOpen(false)}
        >
          <div
            className="w-full max-w-[540px] p-5"
            style={{
              backgroundColor: "var(--surface)",
              borderRadius: "14px",
              boxShadow: "var(--shadow-2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="type-t2 m-0" style={{ color: "var(--ink)" }}>
                الأسئلة ({answeredCount}/{questions.length})
              </h2>
              <Button variant="quiet" onClick={() => setNavSheetOpen(false)} className="h-[38px] px-3">
                إغلاق
              </Button>
            </div>

            <div className="grid max-h-[55vh] grid-cols-5 gap-2.5 overflow-y-auto sm:grid-cols-8">
              {questions.map((q, idx) => {
                const answered = isQuestionAnswered(q);
                const isCurrent = idx === currentIndex;
                const locked = idx > maxReachableIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    disabled={locked}
                    onClick={() => goToQuestion(idx)}
                    className="flex h-[44px] cursor-pointer items-center justify-center font-display text-[15px] font-semibold tabular-nums disabled:cursor-not-allowed disabled:opacity-40"
                    style={{
                      borderRadius: "14px",
                      border: isCurrent
                        ? "2px solid var(--accent)"
                        : "1px solid var(--line-strong)",
                      backgroundColor: answered ? "var(--brand)" : "var(--surface-2)",
                      color: answered ? "var(--brand-ink)" : "var(--ink)",
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="mt-5">
              <Button
                variant="gold"
                fullWidth
                disabled={!allAnswered}
                onClick={() => {
                  setNavSheetOpen(false);
                  setSubmitSheetOpen(true);
                }}
              >
                تسليم الامتحان الآن
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Submit Confirmation Sheet */}
      {submitSheetOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center"
          style={{ backgroundColor: "var(--scrim)" }}
          onClick={() => !submitting && setSubmitSheetOpen(false)}
        >
          <div
            className="w-full max-w-[460px] p-5"
            style={{
              backgroundColor: "var(--surface)",
              borderRadius: "14px",
              boxShadow: "var(--shadow-2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="type-t1 m-0" style={{ color: "var(--ink)" }}>
              تأكيد تسليم الامتحان
            </h2>
            <p className="type-body-s mt-2 mb-5" style={{ color: "var(--muted)" }}>
              {unansweredCount > 0
                ? `يوجد ${unansweredCount} أسئلة لم تُجب عنها بعد. هل تريدين تسليم الامتحان الآن؟`
                : "أجبت عن جميع الأسئلة. بعد التسليم لا يمكن تعديل الإجابات."}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                variant="gold"
                fullWidth
                disabled={submitting}
                onClick={handleAutoSubmit}
              >
                {submitting ? (
                  <>
                    <SpinnerIcon size={18} />
                    <span>جاري التصحيح...</span>
                  </>
                ) : (
                  "نعم، تسليم الامتحان"
                )}
              </Button>
              <Button
                variant="secondary"
                fullWidth
                disabled={submitting}
                onClick={() => setSubmitSheetOpen(false)}
              >
                مراجعة الأسئلة
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
