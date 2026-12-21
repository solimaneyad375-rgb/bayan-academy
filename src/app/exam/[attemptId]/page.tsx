"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Clock,
  Bookmark,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  AlertTriangle,
  LayoutGrid,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { QUESTION_TYPE_META } from "@/lib/format";

interface ExamQuestion {
  id: string;
  displayNumber: number;
  type: "MCQ" | "TRUE_FALSE" | "ESSAY";
  prompt: string;
  options: { id: string; text: string }[];
  points: number;
  category: string;
}

interface AnswerState {
  selectedOption?: string | null;
  essayText?: string | null;
  isFlagged?: boolean;
}

interface AttemptPayload {
  attempt: {
    id: string;
    status: "IN_PROGRESS" | "PENDING_GRADING" | "GRADED";
    remainingSeconds: number;
  };
  exam: {
    id: string;
    title: string;
    shortTitle: string;
    durationMinutes: number;
  };
  candidate: {
    fullName: string;
    fileNumber: string;
  };
  questions: ExamQuestion[];
  answers: Array<{
    questionId: string;
    selectedOption: string | null;
    essayText: string | null;
    isFlagged: boolean;
  }>;
}

export default function ExamRunnerPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const { showToast } = useToast();

  const [payload, setPayload] = useState<AttemptPayload | null>(null);
  const [answersMap, setAnswersMap] = useState<Record<string, AnswerState>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(3600);
  const [savingText, setSavingText] = useState<string>("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const essayDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const autoSubmittedRef = useRef(false);

  useEffect(() => {
    const attemptId = params?.attemptId;
    if (!attemptId) return;

    fetch(`/api/attempts/${attemptId}`)
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        const data: AttemptPayload = await res.json();
        if (!res.ok) {
          showToast("تعذر تحميل الامتحان.", "error");
          router.replace("/dashboard");
          return;
        }
        if (data.attempt.status !== "IN_PROGRESS") {
          router.replace(`/results/${data.attempt.id}`);
          return;
        }
        setPayload(data);
        setRemainingSeconds(data.attempt.remainingSeconds);
        const map: Record<string, AnswerState> = {};
        for (const a of data.answers) {
          map[a.questionId] = {
            selectedOption: a.selectedOption,
            essayText: a.essayText,
            isFlagged: a.isFlagged,
          };
        }
        setAnswersMap(map);
      })
      .catch(() => {
        showToast("خطأ في الاتصال بالخادم.", "error");
      });
  }, [params, router, showToast]);

  const handleFinalSubmit = useCallback(async () => {
    if (!payload || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/attempts/${payload.attempt.id}/submit`, {
        method: "POST",
      });
      if (res.ok) {
        showToast("تم تسليم الامتحان بنجاح.");
        router.replace(`/results/${payload.attempt.id}`);
      } else {
        const json = await res.json();
        showToast(json.error || "تعذر تسليم الامتحان.", "error");
      }
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  }, [payload, router, showToast, submitting]);

  // Countdown timer synced from server remainingSeconds
  useEffect(() => {
    if (!payload) return;
    const interval = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            handleFinalSubmit();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [payload, handleFinalSubmit]);

  const persistAnswer = useCallback(
    async (questionId: string, patch: AnswerState) => {
      if (!payload) return;
      setSavingText("جاري الحفظ...");
      try {
        const res = await fetch(`/api/attempts/${payload.attempt.id}/answer`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questionId, ...patch }),
        });
        const data = await res.json();
        if (res.status === 409 && (data.expired || data.alreadySubmitted)) {
          router.replace(`/results/${payload.attempt.id}`);
          return;
        }
        setSavingText("تم الحفظ تلقائيًا");
      } catch {
        setSavingText("تعذر الحفظ — أعيدي المحاولة");
      }
    },
    [payload, router]
  );

  const questions = payload?.questions ?? [];
  const currentQ = questions[currentIdx];

  const stats = useMemo(() => {
    let answered = 0;
    let flagged = 0;
    for (const q of questions) {
      const a = answersMap[q.id];
      const hasVal =
        q.type === "ESSAY"
          ? Boolean(a?.essayText && a.essayText.trim().length > 0)
          : Boolean(a?.selectedOption);
      if (hasVal) answered++;
      if (a?.isFlagged) flagged++;
    }
    return {
      total: questions.length,
      answered,
      unanswered: Math.max(0, questions.length - answered),
      flagged,
      percent: questions.length > 0 ? Math.round((answered / questions.length) * 100) : 0,
    };
  }, [questions, answersMap]);

  if (!payload || !currentQ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F1E5] p-6">
        <div className="bayan-card px-8 py-6 text-center text-sm text-[#767268]">
          جاري تجهيز قاعة الامتحان...
        </div>
      </div>
    );
  }

  const currentAns = answersMap[currentQ.id] || {};
  const mins = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const secs = String(remainingSeconds % 60).padStart(2, "0");
  const isCriticalTime = remainingSeconds <= 180;
  const isWarningTime = remainingSeconds <= 600 && !isCriticalTime;

  const selectOption = (optId: string) => {
    setAnswersMap((prev) => ({
      ...prev,
      [currentQ.id]: { ...prev[currentQ.id], selectedOption: optId },
    }));
    persistAnswer(currentQ.id, { selectedOption: optId });
  };

  const handleEssayChange = (text: string) => {
    setAnswersMap((prev) => ({
      ...prev,
      [currentQ.id]: { ...prev[currentQ.id], essayText: text },
    }));
    if (essayDebounceRef.current) clearTimeout(essayDebounceRef.current);
    essayDebounceRef.current = setTimeout(() => {
      persistAnswer(currentQ.id, { essayText: text });
    }, 550);
  };

  const toggleFlag = () => {
    const next = !currentAns.isFlagged;
    setAnswersMap((prev) => ({
      ...prev,
      [currentQ.id]: { ...prev[currentQ.id], isFlagged: next },
    }));
    persistAnswer(currentQ.id, { isFlagged: next });
  };

  const renderPaletteGrid = () => (
    <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 lg:grid-cols-5">
      {questions.map((q, idx) => {
        const a = answersMap[q.id];
        const isCurrent = idx === currentIdx;
        const isAnswered =
          q.type === "ESSAY"
            ? Boolean(a?.essayText && a.essayText.trim().length > 0)
            : Boolean(a?.selectedOption);
        const isFlagged = Boolean(a?.isFlagged);

        let cls = "border-[#E3DDD0] bg-white text-[#152E47] hover:bg-[#FAF7EE]";
        if (isFlagged) {
          cls = "border-[#BA9352] bg-[#FBF4E4] text-[#8B6721]";
        } else if (isAnswered) {
          cls = "border-[#153149] bg-[#153149] text-white";
        }
        if (isCurrent) {
          cls += " ring-2 ring-[#BA9352] ring-offset-2";
        }

        return (
          <button
            key={q.id}
            type="button"
            onClick={() => {
              setCurrentIdx(idx);
              setMobilePaletteOpen(false);
            }}
            className={`relative flex h-9 items-center justify-center rounded-xl border text-xs font-bold tabular-nums transition ${cls}`}
          >
            {q.displayNumber}
            {isFlagged && (
              <span className="absolute -top-1 -left-1 h-2.5 w-2.5 rounded-full border border-white bg-[#BA9352]" />
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F1E5] pb-10">
      {/* Top Sticky Exam Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6E0D2] bg-white shadow-2xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size={38} />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[#152E47] sm:text-base">
                {payload.exam.shortTitle}
              </div>
              <div className="truncate text-[11px] text-[#767268]">
                {payload.candidate.fullName} ·{" "}
                <span dir="ltr" className="tabular-nums">
                  {payload.candidate.fileNumber}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Timer Pill */}
            <div
              dir="ltr"
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold tabular-nums ${
                isCriticalTime
                  ? "border-[#F2CECE] bg-[#FCECEC] text-[#A93838]"
                  : isWarningTime
                    ? "border-[#EADAB4] bg-[#FBF4E4] text-[#8B6721]"
                    : "border-[#D8E1EA] bg-[#F4F7FA] text-[#153149]"
              }`}
            >
              <span>
                {mins}:{secs}
              </span>
              <Clock className="h-4 w-4" />
            </div>

            {/* Mobile Question Map Trigger */}
            <button
              type="button"
              onClick={() => setMobilePaletteOpen(true)}
              className="bayan-btn-outline flex items-center gap-1.5 px-3 py-2 text-xs lg:hidden"
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="tabular-nums">
                {currentIdx + 1}/{stats.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="bayan-btn-navy px-4 py-2 text-xs sm:text-sm"
            >
              تسليم الامتحان
            </button>
          </div>
        </div>

        {/* Slim Progress Indicator */}
        <div className="h-1 w-full bg-[#ECE6D8]">
          <div
            className="h-full bg-[#173551] transition-all duration-300"
            style={{ width: `${stats.percent}%` }}
          />
        </div>
      </header>

      {/* Main Workspace */}
      <main className="mx-auto mt-6 grid max-w-6xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-12">
        {/* Right Column (Question Card) */}
        <section className="lg:col-span-8">
          <div className="bayan-card p-5 sm:p-7">
            {/* Question Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFEAE0] pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[#173551] px-3 py-1 text-xs font-bold text-white tabular-nums">
                  السؤال {currentQ.displayNumber} من {stats.total}
                </span>
                <StatusBadge
                  label={QUESTION_TYPE_META[currentQ.type].label}
                  tone="gold"
                />
                <span className="rounded-full bg-[#F5F1E5] px-3 py-1 text-xs font-semibold text-[#5C574D] tabular-nums">
                  {currentQ.points} درجة
                </span>
              </div>

              <button
                type="button"
                onClick={toggleFlag}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  currentAns.isFlagged
                    ? "border-[#BA9352] bg-[#FBF4E4] text-[#8B6721]"
                    : "border-[#E3DDD0] bg-[#FCFCF4] text-[#767268] hover:text-[#152E47]"
                }`}
              >
                <Bookmark
                  className="h-3.5 w-3.5"
                  fill={currentAns.isFlagged ? "currentColor" : "none"}
                />
                <span>{currentAns.isFlagged ? "مُعلَّم للمراجعة" : "تأجيل للمراجعة"}</span>
              </button>
            </div>

            {/* Question Prompt */}
            <h2 className="mt-5 text-lg font-bold leading-relaxed text-[#152E47] sm:text-xl">
              {currentQ.prompt}
            </h2>

            {/* Answer Controls */}
            <div className="mt-6">
              {currentQ.type === "ESSAY" ? (
                <div>
                  <textarea
                    rows={7}
                    value={currentAns.essayText ?? ""}
                    onChange={(e) => handleEssayChange(e.target.value)}
                    placeholder="اكتبي إجابتك التربوية الوافية هنا..."
                    className="bayan-input min-h-[190px] leading-relaxed"
                  />
                  <div className="mt-2 flex items-center justify-between text-xs text-[#767268]">
                    <span>هذا السؤال يُصحَّح يدويًا من لجنة الأكاديمية.</span>
                    <span className="tabular-nums">
                      {(currentAns.essayText ?? "").trim().length} حرف
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {currentQ.options.map((opt) => {
                    const selected = currentAns.selectedOption === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => selectOption(opt.id)}
                        className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-right transition ${
                          selected
                            ? "border-[#173551] bg-[#EFF4F8] shadow-xs"
                            : "border-[#E5DFD0] bg-[#FCFCF4] hover:border-[#C8BFA8] hover:bg-white"
                        }`}
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold transition ${
                            selected
                              ? "bg-[#173551] text-white"
                              : "border border-[#DDD5C4] bg-white text-[#152E47]"
                          }`}
                        >
                          {opt.id}
                        </span>
                        <span className="flex-1 text-sm font-medium leading-relaxed text-[#152E47] sm:text-[15px]">
                          {opt.text}
                        </span>
                        {selected && (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#173551]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom Navigation */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-5">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="bayan-btn-outline flex items-center gap-1.5 px-4 py-2.5 text-sm disabled:opacity-45"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span>السابق</span>
                </button>

                {currentIdx < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                    className="bayan-btn-navy flex items-center gap-1.5 px-5 py-2.5 text-sm"
                  >
                    <span>التالي</span>
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmOpen(true)}
                    className="bayan-btn-gold flex items-center gap-1.5 px-5 py-2.5 text-sm"
                  >
                    <span>مراجعة وتسليم الامتحان</span>
                  </button>
                )}
              </div>

              <span className="text-xs text-[#767268]">
                {savingText || "يُحفظ كل اختيار تلقائيًا"}
              </span>
            </div>
          </div>
        </section>

        {/* Left Column (Desktop Navigator) */}
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="bayan-card sticky top-24 p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#EFEAE0] pb-3">
              <h3 className="text-sm font-bold text-[#152E47]">خريطة الأسئلة</h3>
              <span className="text-xs font-semibold text-[#767268] tabular-nums">
                {stats.answered} / {stats.total} مُجاب
              </span>
            </div>

            {renderPaletteGrid()}

            <div className="mt-5 space-y-2 border-t border-[#EFEAE0] pt-4 text-xs text-[#5C574D]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded bg-[#153149]" />
                  تمت الإجابة
                </span>
                <span className="font-bold tabular-nums">{stats.answered}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded border border-[#BA9352] bg-[#FBF4E4]" />
                  مؤجل للمراجعة
                </span>
                <span className="font-bold tabular-nums">{stats.flagged}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded border border-[#E3DDD0] bg-white" />
                  بدون إجابة
                </span>
                <span className="font-bold tabular-nums">{stats.unanswered}</span>
              </div>
            </div>
          </div>
        </aside>
      </main>

      {/* Mobile Question Grid Modal */}
      <Modal
        open={mobilePaletteOpen}
        onClose={() => setMobilePaletteOpen(false)}
        title="خريطة الأسئلة"
        subtitle={`تمت الإجابة على ${stats.answered} من ${stats.total} سؤالًا`}
      >
        {renderPaletteGrid()}
      </Modal>

      {/* Confirm Submission Modal */}
      <Modal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="تأكيد تسليم الامتحان"
        subtitle="تنبيه: الامتحان متاح بمحاولة واحدة فقط ولا يمكن التعديل بعد التسليم"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-xl border border-[#EAE4D6] bg-[#FCFCF4] p-3">
              <div className="text-lg font-bold text-[#152E47] tabular-nums">
                {stats.answered}
              </div>
              <div className="text-[11px] text-[#767268]">مُجاب</div>
            </div>
            <div className="rounded-xl border border-[#EAE4D6] bg-[#FCFCF4] p-3">
              <div className="text-lg font-bold text-[#8B6721] tabular-nums">
                {stats.flagged}
              </div>
              <div className="text-[11px] text-[#767268]">للمراجعة</div>
            </div>
            <div className="rounded-xl border border-[#EAE4D6] bg-[#FCFCF4] p-3">
              <div className="text-lg font-bold text-[#A93838] tabular-nums">
                {stats.unanswered}
              </div>
              <div className="text-[11px] text-[#767268]">غير مُجاب</div>
            </div>
          </div>

          {stats.unanswered > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#EADAB4] bg-[#FBF4E4] p-3.5 text-xs text-[#8B6721]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                يوجد {stats.unanswered} سؤالًا بدون إجابة حتى الآن. يمكنك العودة
                لاستكمالها أو تسليم الامتحان مباشرة.
              </span>
            </div>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              disabled={submitting}
              onClick={handleFinalSubmit}
              className="bayan-btn-navy flex-1 py-3 text-sm"
            >
              {submitting ? "جاري اعتماد التسليم..." : "تأكيد التسليم النهائي"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(false)}
              className="bayan-btn-outline px-5 py-3 text-sm"
            >
              العودة للأسئلة
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
