"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { DragHandleIcon, PlusIcon, TrashIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";

export interface BuilderQuestion {
  id: string;
  orderIndex: number;
  type: "MCQ" | "MULTIPLE_SELECT" | "TRUE_FALSE" | "ESSAY";
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOption: string | null;
  correctOptions: string[];
  points: number;
}

export function ExamBuilderClient({
  exam,
  initialQuestions,
}: {
  exam: {
    id: string;
    title: string;
    description: string;
    durationMinutes: number;
    passingScore: number;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  };
  initialQuestions: BuilderQuestion[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [title, setTitle] = useState(exam.title);
  const [description, setDescription] = useState(exam.description);
  const [durationMinutes, setDurationMinutes] = useState(String(exam.durationMinutes));
  const [passingScore, setPassingScore] = useState(String(exam.passingScore));
  const [status, setStatus] = useState(exam.status);
  const [questions, setQuestions] = useState<BuilderQuestion[]>(initialQuestions);
  const [savingSettings, setSavingSettings] = useState(false);

  // Drag-and-drop state
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  // Add/Edit Question Modal/Form
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [qType, setQType] = useState<"MCQ" | "MULTIPLE_SELECT" | "TRUE_FALSE" | "ESSAY">("MCQ");
  const [qPrompt, setQPrompt] = useState("");
  const [qPoints, setQPoints] = useState("2.5");
  const [qOptions, setQOptions] = useState<Array<{ id: string; text: string }>>([
    { id: "أ", text: "" },
    { id: "ب", text: "" },
    { id: "ج", text: "" },
    { id: "د", text: "" },
  ]);
  const [qCorrect, setQCorrect] = useState("أ");
  const [qCorrectMulti, setQCorrectMulti] = useState<string[]>(["أ"]);
  const [savingQ, setSavingQ] = useState(false);

  async function saveExamMeta(nextStatus?: "DRAFT" | "PUBLISHED") {
    setSavingSettings(true);
    try {
      const res = await fetch(`/api/admin/exams/${exam.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          durationMinutes: Number(durationMinutes) || 60,
          passingScore: Number(passingScore) || 60,
          ...(nextStatus ? { status: nextStatus } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "تعذر حفظ الإعدادات", "danger");
        return;
      }
      if (nextStatus) setStatus(nextStatus);
      toast(
        nextStatus === "PUBLISHED"
          ? "تم نشر الامتحان بنجاح"
          : nextStatus === "DRAFT"
            ? "تم حفظ الامتحان كمسودة"
            : "تم حفظ إعدادات الامتحان"
      );
      router.refresh();
    } finally {
      setSavingSettings(false);
    }
  }

  function openNewQuestion() {
    setEditingId(null);
    setQType("MCQ");
    setQPrompt("");
    setQPoints("2.5");
    setQOptions([
      { id: "أ", text: "" },
      { id: "ب", text: "" },
      { id: "ج", text: "" },
      { id: "د", text: "" },
    ]);
    setQCorrect("أ");
    setQCorrectMulti(["أ"]);
    setAdding(true);
  }

  function openEditQuestion(q: BuilderQuestion) {
    setEditingId(q.id);
    setQType(q.type);
    setQPrompt(q.prompt);
    setQPoints(String(q.points));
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
    setQCorrect(q.correctOption || (q.type === "TRUE_FALSE" ? "صح" : "أ"));
    setQCorrectMulti(q.correctOptions);
    setAdding(true);
  }

  async function saveQuestion(e: React.FormEvent) {
    e.preventDefault();
    setSavingQ(true);
    try {
      const res = await fetch(`/api/admin/exams/${exam.id}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingId ? { questionId: editingId } : {}),
          type: qType,
          prompt: qPrompt,
          points: Number(qPoints) || 2.5,
          options: qType === "MCQ" || qType === "MULTIPLE_SELECT" ? qOptions : undefined,
          correctOption: qType === "MCQ" || qType === "TRUE_FALSE" ? qCorrect : null,
          correctOptions: qType === "MULTIPLE_SELECT" ? qCorrectMulti : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "تعذر حفظ السؤال", "danger");
        return;
      }
      toast(editingId ? "تم تحديث السؤال" : "تمت إضافة السؤال");
      setAdding(false);
      router.refresh();
      // Sync local state immediately
      const savedQ = data.question;
      let parsedOpts: Array<{ id: string; text: string }> = [];
      try {
        parsedOpts = JSON.parse(savedQ.optionsJson);
      } catch {
        parsedOpts = [];
      }
      let parsedCorrectMulti: string[] = [];
      try {
        if (savedQ.correctOptionsJson) parsedCorrectMulti = JSON.parse(savedQ.correctOptionsJson);
      } catch {
        parsedCorrectMulti = [];
      }
      const mapped: BuilderQuestion = {
        id: savedQ.id,
        orderIndex: savedQ.orderIndex,
        type: savedQ.type,
        prompt: savedQ.prompt,
        options: parsedOpts,
        correctOption: savedQ.correctOption,
        correctOptions: parsedCorrectMulti,
        points: savedQ.points,
      };
      setQuestions((prev) =>
        editingId ? prev.map((item) => (item.id === editingId ? mapped : item)) : [...prev, mapped]
      );
    } finally {
      setSavingQ(false);
    }
  }

  async function deleteQuestion(questionId: string) {
    const res = await fetch(
      `/api/admin/exams/${exam.id}/questions?questionId=${encodeURIComponent(questionId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setQuestions((prev) => prev.filter((q) => q.id !== questionId));
      toast("تم حذف السؤال");
      router.refresh();
    }
  }

  async function persistReorder(reordered: BuilderQuestion[]) {
    setQuestions(reordered);
    await fetch(`/api/admin/exams/${exam.id}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((q) => q.id) }),
    });
    toast("تم حفظ ترتيب الأسئلة");
  }

  function handleDrop(dropIndex: number) {
    if (dragIndex === null || dragIndex === dropIndex) return;
    const copy = [...questions];
    const [moved] = copy.splice(dragIndex, 1);
    if (!moved) return;
    copy.splice(dropIndex, 0, moved);
    setDragIndex(null);
    persistReorder(copy);
  }

  const totalPoints = questions.reduce((sum, q) => sum + q.points, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="type-label" style={{ color: "var(--accent-text)" }}>
            بناء الامتحان
          </div>
          <h1 className="type-d2 m-0 mt-1" style={{ color: "var(--ink)" }}>
            {title}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone={status === "PUBLISHED" ? "ok" : "warn"}>
            {status === "PUBLISHED" ? "منشور" : "مسودة"}
          </Chip>
          <Button
            variant="secondary"
            disabled={savingSettings}
            onClick={() => saveExamMeta("DRAFT")}
          >
            حفظ كمسودة
          </Button>
          <Button
            variant="gold"
            disabled={savingSettings}
            onClick={() => saveExamMeta("PUBLISHED")}
          >
            نشر
          </Button>
        </div>
      </div>

      {/* Exam Settings */}
      <Card title="إعدادات الامتحان">
        <div className="mt-4 flex flex-col gap-3">
          <Field
            id="builderTitle"
            label="عنوان الامتحان"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="flex flex-col">
            <label htmlFor="builderDesc" className="type-label mb-[6px]" style={{ color: "var(--ink)" }}>
              الوصف
            </label>
            <textarea
              id="builderDesc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-3 font-body text-[14px]"
              style={{
                backgroundColor: "var(--surface)",
                color: "var(--ink)",
                border: "1px solid var(--line-strong)",
                borderRadius: "14px",
              }}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field
              id="builderDuration"
              type="number"
              label="المدة (بالدقائق)"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
            />
            <Field
              id="builderPass"
              type="number"
              label="درجة النجاح (%)"
              value={passingScore}
              onChange={(e) => setPassingScore(e.target.value)}
            />
            <Field
              id="builderAttempts"
              label="عدد المحاولات"
              value="محاولة واحدة (إلا بإعادة فتح من الإدارة)"
              disabled
            />
          </div>
          <div>
            <Button
              variant="primary"
              disabled={savingSettings}
              onClick={() => saveExamMeta()}
            >
              {savingSettings ? "جاري الحفظ..." : "حفظ الإعدادات"}
            </Button>
          </div>
        </div>
      </Card>

      {/* Questions Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="type-d3 m-0" style={{ color: "var(--ink)" }}>
            الأسئلة ({questions.length})
          </h2>
          <p className="type-micro m-0 mt-1 tabular-nums" style={{ color: "var(--muted)" }}>
            إجمالي الدرجات: {totalPoints} · اسحبي السؤال لإعادة الترتيب
          </p>
        </div>
        <Button variant="primary" onClick={openNewQuestion}>
          <PlusIcon size={18} />
          <span>إضافة سؤال</span>
        </Button>
      </div>

      {/* Add/Edit Question Panel */}
      {adding ? (
        <Card title={editingId ? "تعديل السؤال" : "إضافة سؤال جديد"}>
          <form onSubmit={saveQuestion} className="mt-4 flex flex-col gap-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col">
                <label htmlFor="qType" className="type-label mb-[6px]" style={{ color: "var(--ink)" }}>
                  نوع السؤال
                </label>
                <select
                  id="qType"
                  value={qType}
                  onChange={(e) => {
                    const next = e.target.value as BuilderQuestion["type"];
                    setQType(next);
                    if (next === "TRUE_FALSE") setQCorrect("صح");
                    if (next === "MCQ") setQCorrect("أ");
                  }}
                  className="bayan-field"
                >
                  <option value="MCQ">اختيار من متعدد</option>
                  <option value="MULTIPLE_SELECT">اختيار متعدد الإجابات</option>
                  <option value="TRUE_FALSE">صح أو خطأ</option>
                  <option value="ESSAY">مقالي</option>
                </select>
              </div>
              <Field
                id="qPoints"
                type="number"
                step="0.5"
                label="الدرجة"
                value={qPoints}
                onChange={(e) => setQPoints(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-col">
              <label htmlFor="qPrompt" className="type-label mb-[6px]" style={{ color: "var(--ink)" }}>
                نص السؤال
              </label>
              <textarea
                id="qPrompt"
                rows={3}
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                required
                className="w-full p-3 font-body text-[15px]"
                style={{
                  backgroundColor: "var(--surface)",
                  color: "var(--ink)",
                  border: "1px solid var(--line-strong)",
                  borderRadius: "14px",
                }}
              />
            </div>

            {qType === "TRUE_FALSE" ? (
              <div className="flex gap-3">
                {["صح", "خطأ"].map((val) => (
                  <label key={val} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="tfCorrect"
                      checked={qCorrect === val}
                      onChange={() => setQCorrect(val)}
                    />
                    <span className="type-body-s">{val}</span>
                  </label>
                ))}
              </div>
            ) : null}

            {qType === "MCQ" || qType === "MULTIPLE_SELECT" ? (
              <div className="flex flex-col gap-2.5">
                <div className="type-label" style={{ color: "var(--ink)" }}>
                  الخيارات والإجابة الصحيحة
                </div>
                {qOptions.map((opt, idx) => (
                  <div key={opt.id} className="flex items-center gap-2">
                    {qType === "MULTIPLE_SELECT" ? (
                      <input
                        type="checkbox"
                        checked={qCorrectMulti.includes(opt.id)}
                        onChange={(e) => {
                          setQCorrectMulti((prev) =>
                            e.target.checked
                              ? [...prev, opt.id]
                              : prev.filter((id) => id !== opt.id)
                          );
                        }}
                        aria-label={`الإجابة الصحيحة ${opt.id}`}
                      />
                    ) : (
                      <input
                        type="radio"
                        name="mcqCorrect"
                        checked={qCorrect === opt.id}
                        onChange={() => setQCorrect(opt.id)}
                        aria-label={`الإجابة الصحيحة ${opt.id}`}
                      />
                    )}
                    <input
                      type="text"
                      value={opt.text}
                      placeholder={`الخيار ${opt.id}`}
                      onChange={(e) => {
                        const next = [...qOptions];
                        next[idx] = { ...opt, text: e.target.value };
                        setQOptions(next);
                      }}
                      required
                      className="bayan-field"
                    />
                  </div>
                ))}
              </div>
            ) : null}

            <div className="flex gap-2">
              <Button type="submit" variant="primary" disabled={savingQ}>
                {savingQ ? "جاري الحفظ..." : "حفظ السؤال"}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setAdding(false)}>
                إلغاء
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {/* Draggable Question Cards */}
      <div className="flex flex-col gap-3">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            draggable
            onDragStart={() => setDragIndex(idx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(idx)}
            className="bayan-card flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <span
                className="mt-1 cursor-grab"
                style={{ color: "var(--muted)" }}
                title="اسحبي لإعادة الترتيب"
              >
                <DragHandleIcon size={20} />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="type-label tabular-nums" style={{ color: "var(--accent-text)" }}>
                    #{idx + 1}
                  </span>
                  <Chip tone="neutral">
                    {q.type === "MCQ"
                      ? "اختيار من متعدد"
                      : q.type === "MULTIPLE_SELECT"
                        ? "اختيار متعدد الإجابات"
                        : q.type === "TRUE_FALSE"
                          ? "صح أو خطأ"
                          : "مقالي"}
                  </Chip>
                  <span className="type-micro tabular-nums" style={{ color: "var(--muted)" }}>
                    {q.points} درجة
                  </span>
                </div>
                <div className="type-body-s mt-1.5 font-semibold" style={{ color: "var(--ink)" }}>
                  {q.prompt}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => openEditQuestion(q)}
                className="h-[38px] px-3 text-[12px]"
              >
                تعديل
              </Button>
              <button
                type="button"
                onClick={() => deleteQuestion(q.id)}
                aria-label="حذف السؤال"
                className="flex h-[38px] w-[38px] cursor-pointer items-center justify-center border-0"
                style={{
                  borderRadius: "14px",
                  backgroundColor: "var(--danger-bg)",
                  color: "var(--danger)",
                }}
              >
                <TrashIcon size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
