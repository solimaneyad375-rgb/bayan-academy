"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Plus,
  Upload,
  MoreHorizontal,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  BookOpen,
  CheckCircle2,
  Save,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { formatArabicShortDate, QUESTION_TYPE_META } from "@/lib/format";

interface BuilderQuestion {
  id: string;
  orderIndex: number;
  type: "MCQ" | "TRUE_FALSE" | "ESSAY";
  prompt: string;
  options: { id: string; text: string }[];
  correctOption: string | null;
  points: number;
  category: string;
}

interface BankItem {
  id: string;
  type: "MCQ" | "TRUE_FALSE" | "ESSAY";
  prompt: string;
  options: { id: string; text: string }[];
  correctOption: string | null;
  points: number;
  category: string;
}

interface BuilderPayload {
  exam: {
    id: string;
    title: string;
    shortTitle: string;
    batchLabel: string;
    durationMinutes: number;
    passingScore: number;
    totalQuestionsLimit: number;
    openFrom: string | null;
    openUntil: string | null;
    shuffleQuestions: boolean;
    showResultImmediately: boolean;
    singleAttemptLocked: boolean;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    questions: BuilderQuestion[];
  };
  stats: {
    questionCount: number;
    totalPoints: number;
    mcqCount: number;
    tfCount: number;
    essayCount: number;
  };
  bankQuestions: BankItem[];
}

export default function ExamBuilderPage() {
  const params = useParams<{ id: string }>();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [data, setData] = useState<BuilderPayload | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(2);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Settings form state
  const [shortTitle, setShortTitle] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [passingScore, setPassingScore] = useState(60);
  const [totalQuestionsLimit, setTotalQuestionsLimit] = useState(40);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [showResultImmediately, setShowResultImmediately] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  // Add/Edit Question Modal
  const [qModalOpen, setQModalOpen] = useState(false);
  const [editingQ, setEditingQ] = useState<BuilderQuestion | null>(null);
  const [qType, setQType] = useState<"MCQ" | "TRUE_FALSE" | "ESSAY">("MCQ");
  const [qPrompt, setQPrompt] = useState("");
  const [qPoints, setQPoints] = useState(2.5);
  const [qCategory, setQCategory] = useState("طرق التدريس");
  const [qOptions, setQOptions] = useState([
    { id: "أ", text: "" },
    { id: "ب", text: "" },
    { id: "ج", text: "" },
    { id: "د", text: "" },
  ]);
  const [qCorrect, setQCorrect] = useState("أ");
  const [saveToBank, setSaveToBank] = useState(true);

  // Bank Picker Modal
  const [bankOpen, setBankOpen] = useState(false);

  const loadExam = useCallback(async () => {
    if (!params?.id) return;
    const res = await fetch(`/api/admin/exams/${params.id}`);
    if (res.ok) {
      const json: BuilderPayload = await res.json();
      setData(json);
      setShortTitle(json.exam.shortTitle);
      setDurationMinutes(json.exam.durationMinutes);
      setPassingScore(json.exam.passingScore);
      setTotalQuestionsLimit(json.exam.totalQuestionsLimit);
      setShuffleQuestions(json.exam.shuffleQuestions);
      setShowResultImmediately(json.exam.showResultImmediately);
    }
  }, [params]);

  useEffect(() => {
    loadExam();
  }, [loadExam]);

  const handleSaveSettings = async (patch?: Partial<BuilderPayload["exam"]>) => {
    if (!data) return;
    setSavingSettings(true);
    try {
      const res = await fetch(`/api/admin/exams/${data.exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          patch ?? {
            shortTitle,
            durationMinutes,
            passingScore,
            totalQuestionsLimit,
            shuffleQuestions,
            showResultImmediately,
          }
        ),
      });
      if (res.ok) {
        showToast("تم حفظ إعدادات الامتحان.");
        loadExam();
      } else {
        const json = await res.json();
        showToast(json.error || "تعذر حفظ الإعدادات.", "error");
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const handlePublish = async () => {
    if (!data) return;
    const nextStatus = data.exam.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";
    const res = await fetch(`/api/admin/exams/${data.exam.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const json = await res.json();
    if (res.ok) {
      showToast(
        nextStatus === "PUBLISHED"
          ? "تم نشر الامتحان وإتاحته للمتقدمات المقبولات."
          : "تم تحويل الامتحان إلى مسودة."
      );
      loadExam();
    } else {
      showToast(json.error || "تعذر نشر الامتحان.", "error");
    }
  };

  const openAddModal = () => {
    setEditingQ(null);
    setQType("MCQ");
    setQPrompt("");
    setQPoints(2.5);
    setQCategory("طرق التدريس");
    setQOptions([
      { id: "أ", text: "" },
      { id: "ب", text: "" },
      { id: "ج", text: "" },
      { id: "د", text: "" },
    ]);
    setQCorrect("أ");
    setQModalOpen(true);
  };

  const openEditModal = (q: BuilderQuestion) => {
    setOpenMenuId(null);
    setEditingQ(q);
    setQType(q.type);
    setQPrompt(q.prompt);
    setQPoints(q.points);
    setQCategory(q.category);
    if (q.type === "MCQ") {
      setQOptions(
        q.options.length > 0
          ? q.options
          : [
              { id: "أ", text: "" },
              { id: "ب", text: "" },
              { id: "ج", text: "" },
              { id: "د", text: "" },
            ]
      );
      setQCorrect(q.correctOption || "أ");
    } else if (q.type === "TRUE_FALSE") {
      setQCorrect(q.correctOption || "صح");
    }
    setQModalOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;

    const payload = {
      type: qType,
      prompt: qPrompt,
      points: qPoints,
      category: qCategory,
      options: qType === "MCQ" ? qOptions : undefined,
      correctOption: qType === "ESSAY" ? null : qCorrect,
      saveToBank,
    };

    const url = editingQ
      ? `/api/admin/exams/${data.exam.id}/questions/${editingQ.id}`
      : `/api/admin/exams/${data.exam.id}/questions`;

    const res = await fetch(url, {
      method: editingQ ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "تعذر حفظ السؤال.", "error");
      return;
    }

    showToast(editingQ ? "تم تعديل السؤال." : "تمت إضافة السؤال بنجاح.");
    setQModalOpen(false);
    loadExam();
  };

  const handleMoveQuestion = async (questionId: string, move: "UP" | "DOWN") => {
    if (!data) return;
    setOpenMenuId(null);
    await fetch(`/api/admin/exams/${data.exam.id}/questions/${questionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ move }),
    });
    loadExam();
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!data) return;
    setOpenMenuId(null);
    const res = await fetch(`/api/admin/exams/${data.exam.id}/questions/${questionId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("تم حذف السؤال.");
      loadExam();
    }
  };

  const handlePullFromBank = async (bankQuestionId: string) => {
    if (!data) return;
    const res = await fetch(`/api/admin/exams/${data.exam.id}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bankQuestionId }),
    });
    if (res.ok) {
      showToast("تم سحب السؤال من البنك وإضافته للامتحان.");
      setBankOpen(false);
      loadExam();
    }
  };

  const handleQuestionsExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !data) return;
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`/api/admin/exams/${data.exam.id}/questions/import`, {
      method: "POST",
      body: form,
    });
    const json = await res.json();
    e.target.value = "";
    if (res.ok) {
      showToast(json.message);
      loadExam();
    } else {
      showToast(json.error || "تعذر استيراد الأسئلة.", "error");
    }
  };

  const exam = data?.exam;
  const stats = data?.stats;

  const openPeriodText =
    exam?.openFrom && exam?.openUntil
      ? `${formatArabicShortDate(exam.openFrom)} – ${formatArabicShortDate(exam.openUntil)} 2026`
      : "21 ديسمبر – 24 ديسمبر 2026";

  return (
    <AdminShell
      breadcrumb={`الامتحانات / ${exam?.batchLabel || "الدفعة الرابعة"}`}
      title="بناء الامتحان"
      actions={
        <>
          {exam && (
            <Link
              href={`/exam/preview/${exam.id}`}
              className="bayan-btn-outline px-4 py-2 text-xs"
            >
              معاينة كمتقدمة
            </Link>
          )}
          <button
            type="button"
            onClick={handlePublish}
            className="bayan-btn-gold px-5 py-2 text-xs shadow-xs"
          >
            {exam?.status === "PUBLISHED" ? "منشور (إيقاف النشر)" : "نشر الامتحان"}
          </button>
        </>
      }
    >
      {!data || !exam || !stats ? (
        <div className="bayan-card p-10 text-center text-sm text-[#767268]">
          جاري تحميل بيانات بناء الامتحان...
        </div>
      ) : (
        <div className="space-y-5">
          {/* 3-Step Tabs matching Screenshot 7 */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              { id: 1 as const, label: "1 · الإعدادات" },
              { id: 2 as const, label: "2 · الأسئلة" },
              { id: 3 as const, label: "3 · المراجعة والنشر" },
            ].map((t) => {
              const active = step === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStep(t.id)}
                  className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${
                    active
                      ? "border-[#153149] bg-[#153149] text-white shadow-xs"
                      : "border-[#E6E0D2] bg-white text-[#5C574D] hover:bg-[#FAF7EE]"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {step === 3 ? (
            /* Step 3: Review & Publish View */
            <div className="bayan-card mx-auto max-w-2xl p-6 sm:p-8">
              <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#152E47]">
                    مراجعة جاهزية الامتحان قبل النشر
                  </h2>
                  <p className="mt-1 text-xs text-[#767268]">{exam.title}</p>
                </div>
                <StatusBadge
                  label={exam.status === "PUBLISHED" ? "منشور" : "جاهز للنشر"}
                  tone="success"
                  icon={<CheckCircle2 className="h-3.5 w-3.5" />}
                />
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#EFEAE0] bg-[#FCFCF4] p-4 text-center">
                  <div className="text-xl font-bold text-[#152E47] tabular-nums">
                    {stats.questionCount}
                  </div>
                  <div className="mt-1 text-xs text-[#767268]">إجمالي الأسئلة</div>
                </div>
                <div className="rounded-xl border border-[#EFEAE0] bg-[#FCFCF4] p-4 text-center">
                  <div className="text-xl font-bold text-[#152E47] tabular-nums">
                    {stats.totalPoints}
                  </div>
                  <div className="mt-1 text-xs text-[#767268]">إجمالي الدرجات</div>
                </div>
                <div className="rounded-xl border border-[#EFEAE0] bg-[#FCFCF4] p-4 text-center">
                  <div className="text-xl font-bold text-[#152E47] tabular-nums">
                    {exam.durationMinutes} د
                  </div>
                  <div className="mt-1 text-xs text-[#767268]">المدة</div>
                </div>
                <div className="rounded-xl border border-[#EFEAE0] bg-[#FCFCF4] p-4 text-center">
                  <div className="text-xl font-bold text-[#152E47] tabular-nums">
                    {exam.passingScore}%
                  </div>
                  <div className="mt-1 text-xs text-[#767268]">درجة النجاح</div>
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-[#E5DEC9] bg-[#FAF6EA] p-4 text-xs leading-relaxed text-[#5F5A50]">
                الامتحان جاهز للنشر. النشر يفتح الرابط للمتقدمات المقبولات فقط ويقفل
                التعديل على الإعدادات الأساسية أثناء الأداء.
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handlePublish}
                  className="bayan-btn-gold flex-1 py-3 text-sm"
                >
                  {exam.status === "PUBLISHED" ? "الامتحان منشور حاليًا" : "اعتماد ونشر الامتحان"}
                </button>
                <Link
                  href={`/exam/preview/${exam.id}`}
                  className="bayan-btn-outline px-5 py-3 text-sm"
                >
                  معاينة كمتقدمة
                </Link>
              </div>
            </div>
          ) : (
            /* Steps 1 & 2: Two-column Builder matching Screenshot 7! */
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              {/* Right Column in RTL: Exam Settings Panel */}
              <aside
                className={`xl:col-span-4 xl:sticky xl:top-24 xl:self-start ${
                  step === 1 ? "block" : "hidden xl:block"
                }`}
              >
                <div className="bayan-card space-y-4 p-5">
                  <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                    <h2 className="text-sm font-bold text-[#152E47]">إعدادات الامتحان</h2>
                    <button
                      type="button"
                      disabled={savingSettings}
                      onClick={() => handleSaveSettings()}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD0] bg-[#FCFCF4] px-2.5 py-1 text-[11px] font-semibold text-[#152E47] hover:bg-[#F5F1E5]"
                    >
                      <Save className="h-3 w-3" />
                      <span>{savingSettings ? "جاري الحفظ" : "حفظ"}</span>
                    </button>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                      اسم الامتحان
                    </label>
                    <input
                      type="text"
                      value={shortTitle}
                      onChange={(e) => setShortTitle(e.target.value)}
                      className="bayan-input text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                        المدة (دقيقة)
                      </label>
                      <input
                        type="number"
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(Number(e.target.value))}
                        className="bayan-input text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                        درجة النجاح
                      </label>
                      <input
                        type="number"
                        value={passingScore}
                        onChange={(e) => setPassingScore(Number(e.target.value))}
                        className="bayan-input text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                      عدد الأسئلة
                    </label>
                    <div className="flex items-center justify-between rounded-xl border border-[#E5DFD0] bg-[#FCFCF4] px-3.5 py-2.5">
                      <input
                        type="number"
                        value={totalQuestionsLimit}
                        onChange={(e) => setTotalQuestionsLimit(Number(e.target.value))}
                        className="w-20 bg-transparent text-sm font-semibold text-[#152E47] tabular-nums focus:outline-none"
                      />
                      <span className="text-[11px] text-[#8C867A]">من بنك الأسئلة</span>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                      فترة فتح الامتحان
                    </label>
                    <div className="rounded-xl border border-[#E5DFD0] bg-[#FCFCF4] px-3.5 py-2.5 text-xs font-medium text-[#152E47]">
                      {openPeriodText}
                    </div>
                  </div>

                  {/* Toggles matching Screenshot 7 */}
                  <div className="space-y-3.5 border-t border-[#EFEAE0] pt-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-[#152E47]">
                          ترتيب عشوائي للأسئلة
                        </div>
                        <div className="text-[11px] text-[#767268]">
                          كل متقدمة ترى ترتيبًا مختلفًا
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !shuffleQuestions;
                          setShuffleQuestions(next);
                          handleSaveSettings({ shuffleQuestions: next });
                        }}
                        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                          shuffleQuestions ? "bg-[#153149]" : "bg-[#DDD6C6]"
                        }`}
                        aria-label="تبديل الترتيب العشوائي"
                      >
                        <span
                          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${
                            shuffleQuestions ? "left-1" : "right-1"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-[#152E47]">
                          إظهار النتيجة فورًا
                        </div>
                        <div className="text-[11px] text-[#767268]">
                          بدون اعتماد يدوي
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !showResultImmediately;
                          setShowResultImmediately(next);
                          handleSaveSettings({ showResultImmediately: next });
                        }}
                        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                          showResultImmediately ? "bg-[#153149]" : "bg-[#DDD6C6]"
                        }`}
                        aria-label="تبديل إظهار النتيجة"
                      >
                        <span
                          className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${
                            showResultImmediately ? "left-1" : "right-1"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-[#EFEAE0] pt-3">
                      <div>
                        <div className="text-xs font-bold text-[#152E47]">
                          محاولة واحدة
                        </div>
                        <div className="text-[11px] text-[#767268]">
                          لا يمكن تغييرها بعد النشر
                        </div>
                      </div>
                      <span className="rounded-lg bg-[#F3EFE3] px-2.5 py-1 text-[11px] font-semibold text-[#6E695E]">
                        مقفلة
                      </span>
                    </div>
                  </div>
                </div>
              </aside>

              {/* Left Column in RTL: Questions List matching Screenshot 7 */}
              <section
                className={`space-y-3.5 xl:col-span-8 ${
                  step === 2 ? "block" : "hidden xl:block"
                }`}
              >
                {/* Questions Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm font-bold text-[#152E47] tabular-nums">
                    الأسئلة · {stats.questionCount} سؤالًا · {stats.totalPoints} درجة
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={handleQuestionsExcel}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="bayan-btn-outline flex items-center gap-1.5 px-3.5 py-2 text-xs"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>استيراد من Excel</span>
                    </button>
                    <button
                      type="button"
                      onClick={openAddModal}
                      className="bayan-btn-navy flex items-center gap-1.5 px-4 py-2 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>إضافة سؤال</span>
                    </button>
                  </div>
                </div>

                {/* Question Cards */}
                <div className="space-y-2.5">
                  {exam.questions.map((q) => {
                    const metaText =
                      q.type === "ESSAY"
                        ? "سؤال مقالي · يُصحح يدويًا"
                        : q.type === "TRUE_FALSE"
                          ? `صح / خطأ · الإجابة: ${q.correctOption || "صح"}`
                          : `${q.options.length} خيارات · الإجابة الصحيحة: ${q.correctOption || "أ"}`;

                    return (
                      <div
                        key={q.id}
                        className="bayan-card relative flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F3EFE3] text-xs font-bold text-[#152E47] tabular-nums">
                            {q.orderIndex}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold leading-snug text-[#152E47]">
                              {q.prompt}
                            </div>
                            <div className="mt-1 text-[11.5px] text-[#767268]">
                              {metaText}
                            </div>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <StatusBadge
                            label={QUESTION_TYPE_META[q.type].label}
                            tone={q.type === "ESSAY" ? "gold" : "neutral"}
                          />
                          <span className="w-7 text-center text-xs font-bold text-[#152E47] tabular-nums">
                            {q.points}
                          </span>
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenMenuId(openMenuId === q.id ? null : q.id)
                              }
                              className="rounded-lg p-1.5 text-[#767268] hover:bg-[#F3EFE3] hover:text-[#152E47]"
                              aria-label="إجراءات السؤال"
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </button>

                            {openMenuId === q.id && (
                              <div className="absolute left-0 top-9 z-30 w-44 rounded-xl border border-[#E5DEC9] bg-white p-1.5 text-right shadow-xl">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(q)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#152E47] hover:bg-[#F5F1E5]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  <span>تعديل السؤال</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveQuestion(q.id, "UP")}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#152E47] hover:bg-[#F5F1E5]"
                                >
                                  <ArrowUp className="h-3.5 w-3.5" />
                                  <span>تحريك للأعلى</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveQuestion(q.id, "DOWN")}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#152E47] hover:bg-[#F5F1E5]"
                                >
                                  <ArrowDown className="h-3.5 w-3.5" />
                                  <span>تحريك للأسفل</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteQuestion(q.id)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#A93838] hover:bg-[#FCECEC]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>حذف</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Dashed Add or Pull from Bank Bar matching Screenshot 7 */}
                <button
                  type="button"
                  onClick={() => setBankOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#D5CCBA] bg-[#FAF7EE]/80 py-3.5 text-xs font-semibold text-[#767268] transition hover:border-[#BA9352] hover:bg-[#FEF8EC] hover:text-[#152E47]"
                >
                  <BookOpen className="h-4 w-4 text-[#BA9352]" />
                  <span>+ إضافة سؤال جديد أو سحب سؤال من بنك الأسئلة</span>
                </button>

                {/* Bottom Ivory Summary Bar matching Screenshot 7 */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5DEC9] bg-[#FAF6EA] px-5 py-4">
                  <div className="flex flex-wrap items-center gap-5 sm:gap-7">
                    <div>
                      <div className="text-[11px] text-[#767268]">إجمالي الدرجات</div>
                      <div className="mt-0.5 text-lg font-bold text-[#152E47] tabular-nums">
                        {stats.totalPoints}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#767268]">اختيار متعدد</div>
                      <div className="mt-0.5 text-lg font-bold text-[#152E47] tabular-nums">
                        {stats.mcqCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#767268]">صح / خطأ</div>
                      <div className="mt-0.5 text-lg font-bold text-[#152E47] tabular-nums">
                        {stats.tfCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#767268]">مقالي</div>
                      <div className="mt-0.5 text-lg font-bold text-[#152E47] tabular-nums">
                        {stats.essayCount}
                      </div>
                    </div>
                  </div>

                  <p className="max-w-xs text-[11.5px] leading-relaxed text-[#6E695E]">
                    الامتحان جاهز للنشر. النشر يفتح الرابط للمتقدمات المقبولات فقط ويقفل
                    التعديل على الإعدادات الأساسية.
                  </p>
                </div>
              </section>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Question Modal */}
      <Modal
        open={qModalOpen}
        onClose={() => setQModalOpen(false)}
        title={editingQ ? "تعديل السؤال" : "إضافة سؤال جديد"}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSaveQuestion} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                نوع السؤال
              </label>
              <select
                value={qType}
                onChange={(e) => {
                  const next = e.target.value as "MCQ" | "TRUE_FALSE" | "ESSAY";
                  setQType(next);
                  if (next === "ESSAY") setQPoints(5);
                  else if (next === "TRUE_FALSE") {
                    setQPoints(1);
                    setQCorrect("صح");
                  } else {
                    setQPoints(2.5);
                    setQCorrect("أ");
                  }
                }}
                className="bayan-input text-xs"
              >
                <option value="MCQ">اختيار من متعدد</option>
                <option value="TRUE_FALSE">صح / خطأ</option>
                <option value="ESSAY">مقالي (تصحيح يدوي)</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                الدرجة
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={qPoints}
                onChange={(e) => setQPoints(Number(e.target.value))}
                className="bayan-input text-xs tabular-nums"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                التصنيف
              </label>
              <input
                type="text"
                value={qCategory}
                onChange={(e) => setQCategory(e.target.value)}
                className="bayan-input text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
              نص السؤال
            </label>
            <textarea
              rows={3}
              required
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder="اكتبي نص السؤال بوضوح..."
              className="bayan-input"
            />
          </div>

          {qType === "MCQ" && (
            <div className="space-y-2.5">
              <label className="block text-xs font-bold text-[#152E47]">
                الخيارات وتحديد الإجابة الصحيحة
              </label>
              {qOptions.map((opt, idx) => (
                <div key={opt.id} className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="correctOpt"
                    checked={qCorrect === opt.id}
                    onChange={() => setQCorrect(opt.id)}
                    className="h-4 w-4 accent-[#153149]"
                  />
                  <span className="w-6 text-center text-xs font-bold text-[#152E47]">
                    {opt.id}
                  </span>
                  <input
                    type="text"
                    required
                    value={opt.text}
                    onChange={(e) => {
                      const next = [...qOptions];
                      next[idx] = { ...opt, text: e.target.value };
                      setQOptions(next);
                    }}
                    placeholder={`نص الخيار ${opt.id}`}
                    className="bayan-input flex-1 py-2 text-xs"
                  />
                </div>
              ))}
            </div>
          )}

          {qType === "TRUE_FALSE" && (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                الإجابة الصحيحة
              </label>
              <div className="flex gap-3">
                {["صح", "خطأ"].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setQCorrect(val)}
                    className={`rounded-xl border px-5 py-2 text-xs font-bold ${
                      qCorrect === val
                        ? "border-[#153149] bg-[#153149] text-white"
                        : "border-[#E5DFD0] bg-[#FCFCF4] text-[#152E47]"
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!editingQ && (
            <label className="flex items-center gap-2 text-xs text-[#5C574D]">
              <input
                type="checkbox"
                checked={saveToBank}
                onChange={(e) => setSaveToBank(e.target.checked)}
                className="h-4 w-4 accent-[#153149]"
              />
              <span>حفظ نسخة من السؤال في بنك الأسئلة العام</span>
            </label>
          )}

          <div className="flex gap-2.5 pt-2">
            <button type="submit" className="bayan-btn-navy flex-1 py-3 text-sm">
              {editingQ ? "حفظ التعديلات" : "إضافة السؤال"}
            </button>
            <button
              type="button"
              onClick={() => setQModalOpen(false)}
              className="bayan-btn-outline px-5 py-3 text-sm"
            >
              إلغاء
            </button>
          </div>
        </form>
      </Modal>

      {/* Question Bank Picker Modal */}
      <Modal
        open={bankOpen}
        onClose={() => setBankOpen(false)}
        title="سحب سؤال من بنك الأسئلة أو إضافة جديد"
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => {
              setBankOpen(false);
              openAddModal();
            }}
            className="bayan-btn-navy flex w-full items-center justify-center gap-2 py-2.5 text-xs"
          >
            <Plus className="h-4 w-4" />
            <span>كتابة سؤال جديد كليًا</span>
          </button>

          <div className="max-h-96 space-y-2.5 overflow-y-auto pl-1">
            {data?.bankQuestions.map((bq) => (
              <div
                key={bq.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE4D6] bg-[#FCFCF4] p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[#152E47]">{bq.prompt}</div>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-[#767268]">
                    <span>{QUESTION_TYPE_META[bq.type].label}</span>
                    <span>·</span>
                    <span>{bq.category}</span>
                    <span>·</span>
                    <span className="tabular-nums">{bq.points} درجة</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handlePullFromBank(bq.id)}
                  className="bayan-btn-gold shrink-0 px-3 py-1.5 text-xs"
                >
                  سحب للامتحان
                </button>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </AdminShell>
  );
}
