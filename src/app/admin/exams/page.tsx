"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, FilePenLine, Eye, Users, CheckCircle2 } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";

interface ExamListRow {
  id: string;
  title: string;
  shortTitle: string;
  batchLabel: string;
  durationMinutes: number;
  passingScore: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  questionCount: number;
  totalPoints: number;
  mcqCount: number;
  tfCount: number;
  essayCount: number;
  candidateCount: number;
  attemptCount: number;
}

export default function AdminExamsListPage() {
  const { showToast } = useToast();
  const [exams, setExams] = useState<ExamListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [shortTitle, setShortTitle] = useState("");
  const [batchLabel, setBatchLabel] = useState("");
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [passingScore, setPassingScore] = useState(60);
  const [saving, setSaving] = useState(false);

  const loadExams = async () => {
    const res = await fetch("/api/admin/exams");
    if (res.ok) {
      const json = await res.json();
      setExams(json.exams || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadExams();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          shortTitle: shortTitle || title,
          batchLabel,
          durationMinutes,
          passingScore,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "تعذر إنشاء الامتحان.", "error");
        return;
      }
      showToast("تم إنشاء مسودة الامتحان بنجاح.");
      setCreateOpen(false);
      setTitle("");
      setShortTitle("");
      setBatchLabel("");
      loadExams();
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      breadcrumb="أكاديمية بيان / إدارة الامتحانات"
      title="الامتحانات"
      actions={
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="bayan-btn-navy flex items-center gap-1.5 px-4 py-2 text-xs"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>إنشاء امتحان جديد</span>
        </button>
      }
    >
      {loading ? (
        <div className="bayan-card p-10 text-center text-sm text-[#767268]">
          جاري تحميل الامتحانات...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {exams.map((exam) => (
            <div key={exam.id} className="bayan-card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-[#8B6B32]">
                      {exam.batchLabel}
                    </span>
                    <h2 className="mt-1 text-base font-bold text-[#152E47] sm:text-lg">
                      {exam.title}
                    </h2>
                  </div>
                  <StatusBadge
                    label={
                      exam.status === "PUBLISHED"
                        ? "منشور"
                        : exam.status === "ARCHIVED"
                          ? "مؤرشف"
                          : "مسودة"
                    }
                    tone={
                      exam.status === "PUBLISHED"
                        ? "success"
                        : exam.status === "ARCHIVED"
                          ? "neutral"
                          : "warning"
                    }
                    icon={
                      exam.status === "PUBLISHED" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : undefined
                    }
                  />
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-xl border border-[#EFEAE0] bg-[#FCFCF4] p-3">
                    <div className="text-lg font-bold text-[#152E47] tabular-nums">
                      {exam.questionCount}
                    </div>
                    <div className="text-[11px] text-[#767268]">سؤالًا</div>
                  </div>
                  <div className="rounded-xl border border-[#EFEAE0] bg-[#FCFCF4] p-3">
                    <div className="text-lg font-bold text-[#152E47] tabular-nums">
                      {exam.totalPoints}
                    </div>
                    <div className="text-[11px] text-[#767268]">إجمالي الدرجات</div>
                  </div>
                  <div className="rounded-xl border border-[#EFEAE0] bg-[#FCFCF4] p-3">
                    <div className="text-lg font-bold text-[#152E47] tabular-nums">
                      {exam.durationMinutes} د
                    </div>
                    <div className="text-[11px] text-[#767268]">المدة</div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-[#767268] tabular-nums">
                  <span>اختيار متعدد: {exam.mcqCount}</span>
                  <span>·</span>
                  <span>صح / خطأ: {exam.tfCount}</span>
                  <span>·</span>
                  <span>مقالي: {exam.essayCount}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-[#152E47]">
                    <Users className="h-3.5 w-3.5" />
                    {exam.candidateCount} متقدمة
                  </span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5 border-t border-[#EFEAE0] pt-4">
                <Link
                  href={`/admin/exams/${exam.id}`}
                  className="bayan-btn-navy flex flex-1 items-center justify-center gap-1.5 py-2.5 text-xs"
                >
                  <FilePenLine className="h-3.5 w-3.5" />
                  <span>فتح بناء الامتحان</span>
                </Link>
                <Link
                  href={`/exam/preview/${exam.id}`}
                  className="bayan-btn-outline flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>معاينة</span>
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="إنشاء امتحان جديد"
        subtitle="إعداد دفعة امتحان جديدة ثم إضافة الأسئلة أو سحبها من البنك"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
              اسم الامتحان الكامل
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: امتحان تأهيل معلمات اللغة العربية — الدفعة الخامسة"
              className="bayan-input"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                الاسم المختصر
              </label>
              <input
                type="text"
                value={shortTitle}
                onChange={(e) => setShortTitle(e.target.value)}
                placeholder="امتحان الدفعة الخامسة"
                className="bayan-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                اسم الدفعة
              </label>
              <input
                type="text"
                required
                value={batchLabel}
                onChange={(e) => setBatchLabel(e.target.value)}
                placeholder="الدفعة الخامسة"
                className="bayan-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                المدة (دقيقة)
              </label>
              <input
                type="number"
                min={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="bayan-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                درجة النجاح
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={passingScore}
                onChange={(e) => setPassingScore(Number(e.target.value))}
                className="bayan-input"
              />
            </div>
          </div>
          <div className="flex gap-2.5 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="bayan-btn-navy flex-1 py-3 text-sm"
            >
              {saving ? "جاري الإنشاء..." : "إنشاء الامتحان"}
            </button>
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="bayan-btn-outline px-5 py-3 text-sm"
            >
              إلغاء
            </button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
