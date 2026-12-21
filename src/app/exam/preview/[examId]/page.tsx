"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, Clock, ChevronRight, ChevronLeft } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { QUESTION_TYPE_META } from "@/lib/format";

interface PreviewExam {
  id: string;
  shortTitle: string;
  durationMinutes: number;
  questions: Array<{
    id: string;
    orderIndex: number;
    type: "MCQ" | "TRUE_FALSE" | "ESSAY";
    prompt: string;
    options: { id: string; text: string }[];
    points: number;
  }>;
}

export default function ExamPreviewPage() {
  const params = useParams<{ examId: string }>();
  const router = useRouter();
  const [exam, setExam] = useState<PreviewExam | null>(null);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!params?.examId) return;
    fetch(`/api/admin/exams/${params.examId}`)
      .then(async (res) => {
        if (!res.ok) {
          router.replace("/login");
          return;
        }
        const json = await res.json();
        setExam(json.exam);
      })
      .catch(() => {});
  }, [params, router]);

  if (!exam) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F1E5] text-sm text-[#767268]">
        جاري تحميل المعاينة...
      </div>
    );
  }

  const q = exam.questions[idx];

  return (
    <div className="min-h-screen bg-[#F5F1E5] pb-12">
      <div className="bg-[#BA9352] px-4 py-2 text-center text-xs font-bold text-white">
        وضع المعاينة كمتقدمة — لا يتم حفظ إجابات فعلية
      </div>

      <header className="border-b border-[#E6E0D2] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size={38} />
            <div>
              <div className="text-sm font-bold text-[#152E47]">{exam.shortTitle}</div>
              <div className="text-[11px] text-[#767268]">معاينة واجهة الاختبار</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              dir="ltr"
              className="flex items-center gap-1.5 rounded-xl border border-[#D8E1EA] bg-[#F4F7FA] px-3 py-1.5 text-sm font-bold text-[#153149] tabular-nums"
            >
              <span>{exam.durationMinutes}:00</span>
              <Clock className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => router.push(`/admin/exams/${exam.id}`)}
              className="bayan-btn-outline flex items-center gap-1.5 px-3.5 py-2 text-xs"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              <span>العودة للبناء</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto mt-8 max-w-3xl px-4 sm:px-6">
        {!q ? (
          <div className="bayan-card p-8 text-center text-sm text-[#767268]">
            لا توجد أسئلة في هذا الامتحان بعد.
          </div>
        ) : (
          <div className="bayan-card p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE0] pb-4">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-[#173551] px-3 py-1 text-xs font-bold text-white tabular-nums">
                  السؤال {idx + 1} من {exam.questions.length}
                </span>
                <StatusBadge label={QUESTION_TYPE_META[q.type].label} tone="gold" />
              </div>
              <span className="text-xs font-bold text-[#767268] tabular-nums">
                {q.points} درجة
              </span>
            </div>

            <h2 className="mt-5 text-lg font-bold leading-relaxed text-[#152E47]">
              {q.prompt}
            </h2>

            <div className="mt-6 space-y-3">
              {q.type === "ESSAY" ? (
                <textarea
                  rows={5}
                  placeholder="حقل كتابة الإجابة المقالية للمتقدمة..."
                  className="bayan-input"
                />
              ) : (
                q.options.map((opt) => {
                  const active = selected[q.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelected((p) => ({ ...p, [q.id]: opt.id }))}
                      className={`flex w-full items-center gap-3 rounded-2xl border p-4 text-right transition ${
                        active
                          ? "border-[#173551] bg-[#EFF4F8]"
                          : "border-[#E5DFD0] bg-[#FCFCF4] hover:bg-white"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                          active
                            ? "bg-[#173551] text-white"
                            : "border border-[#DDD5C4] bg-white text-[#152E47]"
                        }`}
                      >
                        {opt.id}
                      </span>
                      <span className="text-sm font-medium text-[#152E47]">
                        {opt.text}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="mt-7 flex items-center justify-between border-t border-[#EFEAE0] pt-5">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                className="bayan-btn-outline flex items-center gap-1.5 px-4 py-2 text-sm disabled:opacity-45"
              >
                <ChevronRight className="h-4 w-4" />
                <span>السابق</span>
              </button>
              <button
                type="button"
                disabled={idx >= exam.questions.length - 1}
                onClick={() => setIdx((i) => Math.min(exam.questions.length - 1, i + 1))}
                className="bayan-btn-navy flex items-center gap-1.5 px-5 py-2 text-sm disabled:opacity-45"
              >
                <span>التالي</span>
                <ChevronLeft className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
