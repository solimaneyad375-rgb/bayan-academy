"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Download,
  Plus,
  MoreHorizontal,
  Award,
  FileCheck2,
  Eye,
  ExternalLink,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { formatArabicShortDate, getInitials } from "@/lib/format";

interface ResultRow {
  attemptId: string;
  candidateId: string;
  fullName: string;
  email: string;
  whatsapp: string;
  fileNumber: string;
  status: "PENDING_GRADING" | "GRADED";
  totalScore: number;
  passed: boolean | null;
  timeSpentMinutes: number | null;
  submittedAt: string | null;
  certificateSerial: string | null;
  certificateStatus: string | null;
}

interface ResultsPayload {
  kpis: {
    avgScore: number;
    topScore: number;
    topCandidateName: string;
    passRate: number;
    passedCount: number;
    totalSubmitted: number;
    avgTimeMinutes: number;
    examDurationMinutes: number;
    pendingGradingCount: number;
    unissuedPassedCount: number;
  };
  counts: {
    ALL: number;
    PASSED: number;
    FAILED: number;
    PENDING_GRADING: number;
    CERT_ISSUED: number;
  };
  results: ResultRow[];
}

interface EssayReviewPayload {
  attempt: {
    id: string;
    candidateName: string;
    fileNumber: string;
    autoScore: number;
    manualScore: number;
    totalScore: number;
    passingScore: number;
  };
  essayItems: Array<{
    questionId: string;
    orderIndex: number;
    prompt: string;
    maxPoints: number;
    essayText: string;
    pointsAwarded: number | null;
    graderNote: string;
  }>;
}

export default function AdminResultsPage() {
  const { showToast } = useToast();

  const [data, setData] = useState<ResultsPayload | null>(null);
  const [filter, setFilter] = useState("ALL");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [issuing, setIssuing] = useState(false);

  // Essay Grading Modal
  const [gradeModalOpen, setGradeModalOpen] = useState(false);
  const [reviewData, setReviewData] = useState<EssayReviewPayload | null>(null);
  const [essayScores, setEssayScores] = useState<Record<string, number>>({});
  const [essayNotes, setEssayNotes] = useState<Record<string, string>>({});
  const [savingGrades, setSavingGrades] = useState(false);

  const loadResults = useCallback(async () => {
    const res = await fetch(`/api/admin/results?filter=${filter}`);
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
  }, [filter]);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const initialFilter = sp.get("filter");
    const gradeAttemptId = sp.get("grade");
    if (initialFilter) {
      setFilter(initialFilter);
    }
    if (gradeAttemptId) {
      openGradingModal(gradeAttemptId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    loadResults();
  }, [loadResults]);

  const openGradingModal = async (attemptId: string) => {
    setOpenMenuId(null);
    const res = await fetch(`/api/admin/results/${attemptId}`);
    if (!res.ok) {
      showToast("تعذر تحميل تفاصيل المحاولة.", "error");
      return;
    }
    const json: EssayReviewPayload = await res.json();
    setReviewData(json);
    const sMap: Record<string, number> = {};
    const nMap: Record<string, string> = {};
    for (const item of json.essayItems) {
      sMap[item.questionId] = item.pointsAwarded ?? item.maxPoints;
      nMap[item.questionId] = item.graderNote || "";
    }
    setEssayScores(sMap);
    setEssayNotes(nMap);
    setGradeModalOpen(true);
  };

  const handleSaveGrades = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewData) return;
    setSavingGrades(true);
    try {
      const grades = reviewData.essayItems.map((item) => ({
        questionId: item.questionId,
        pointsAwarded: essayScores[item.questionId] ?? 0,
        graderNote: essayNotes[item.questionId] ?? "",
      }));
      const res = await fetch(`/api/admin/results/${reviewData.attempt.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grades }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "تعذر حفظ الدرجات.", "error");
        return;
      }
      showToast(json.message);
      setGradeModalOpen(false);
      loadResults();
    } finally {
      setSavingGrades(false);
    }
  };

  const handleIssueSingle = async (attemptId: string) => {
    setOpenMenuId(null);
    setIssuing(true);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId }),
      });
      const json = await res.json();
      if (res.ok) {
        showToast(json.message);
        loadResults();
      } else {
        showToast(json.error || "تعذر إصدار الشهادة.", "error");
      }
    } finally {
      setIssuing(false);
    }
  };

  const handleBulkIssue = async () => {
    setIssuing(true);
    try {
      const res = await fetch("/api/admin/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bulk: true }),
      });
      const json = await res.json();
      if (res.ok) {
        showToast(json.message);
        loadResults();
      } else {
        showToast(json.error || "تعذر الإصدار الجماعي.", "error");
      }
    } finally {
      setIssuing(false);
    }
  };

  const tabs = [
    { key: "ALL", label: "كل النتائج", count: data?.counts.ALL ?? 0 },
    { key: "PASSED", label: "ناجحة", count: data?.counts.PASSED ?? 0 },
    { key: "FAILED", label: "راسبة", count: data?.counts.FAILED ?? 0 },
    { key: "PENDING_GRADING", label: "بانتظار التصحيح", count: data?.counts.PENDING_GRADING ?? 0 },
    { key: "CERT_ISSUED", label: "شهادات صادرة", count: data?.counts.CERT_ISSUED ?? 0 },
  ];

  return (
    <AdminShell
      breadcrumb="النتائج / الدفعة الرابعة"
      title="نتائج الامتحان"
      actions={
        <>
          <a
            href="/api/admin/results/export"
            className="bayan-btn-outline flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            <span>تصدير Excel</span>
          </a>
          <button
            type="button"
            disabled={issuing}
            onClick={handleBulkIssue}
            className="bayan-btn-navy flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>إصدار شهادات الناجحات ({data?.kpis.passedCount ?? 0})</span>
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* 5 KPI Cards matching Screenshot 8 */}
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-5">
          <div className="bayan-card px-5 py-4">
            <div className="text-xs text-[#767268]">متوسط الدرجات</div>
            <div className="mt-2 text-2xl font-bold text-[#152E47] tabular-nums">
              {data?.kpis.avgScore ?? 0}
            </div>
            <div className="mt-1 text-[11px] text-[#767268]">من 100</div>
          </div>

          <div className="bayan-card px-5 py-4">
            <div className="text-xs text-[#767268]">أعلى درجة</div>
            <div className="mt-2 text-2xl font-bold text-[#152E47] tabular-nums">
              {data?.kpis.topScore ?? 0}
            </div>
            <div className="mt-1 truncate text-[11px] text-[#767268]">
              {data?.kpis.topCandidateName ?? "—"}
            </div>
          </div>

          <div className="bayan-card px-5 py-4">
            <div className="text-xs text-[#767268]">نسبة النجاح</div>
            <div className="mt-2 text-2xl font-bold text-[#152E47] tabular-nums">
              {data?.kpis.passRate ?? 0}%
            </div>
            <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
              {data?.kpis.passedCount ?? 0} من {data?.kpis.totalSubmitted ?? 0}
            </div>
          </div>

          <div className="bayan-card px-5 py-4">
            <div className="text-xs text-[#767268]">متوسط الوقت</div>
            <div className="mt-2 text-2xl font-bold text-[#152E47] tabular-nums">
              {data?.kpis.avgTimeMinutes ?? 0} د
            </div>
            <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
              من {data?.kpis.examDurationMinutes ?? 60} دقيقة
            </div>
          </div>

          <div className="bayan-card col-span-2 px-5 py-4 md:col-span-1">
            <div className="text-xs text-[#767268]">بانتظار التصحيح</div>
            <div className="mt-2 text-2xl font-bold text-[#152E47] tabular-nums">
              {data?.kpis.pendingGradingCount ?? 0}
            </div>
            <div className="mt-1 text-[11px] text-[#767268]">أسئلة مقالية</div>
          </div>
        </div>

        {/* Filter Pills matching Screenshot 8 */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {tabs.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition tabular-nums ${
                  active
                    ? "border-[#153149] bg-[#153149] text-white shadow-xs"
                    : "border-[#E6E0D2] bg-white text-[#5C574D] hover:bg-[#FAF7EE]"
                }`}
              >
                {tab.label} · {tab.count}
              </button>
            );
          })}
        </div>

        {/* Results Table matching Screenshot 8 */}
        <div className="bayan-card overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-[#EFEAE0] bg-[#FAF8F2] text-xs font-semibold text-[#767268]">
                <tr>
                  <th className="px-5 py-3.5">الاسم</th>
                  <th className="px-4 py-3.5">الدرجة</th>
                  <th className="px-4 py-3.5">النسبة</th>
                  <th className="px-4 py-3.5">الحالة</th>
                  <th className="px-4 py-3.5">الوقت</th>
                  <th className="px-4 py-3.5">تاريخ الأداء</th>
                  <th className="px-4 py-3.5">الشهادة</th>
                  <th className="w-14 px-4 py-3.5 text-center"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {!data || data.results.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-sm text-[#767268]">
                      لا توجد نتائج مطابقة للتصفية الحالية.
                    </td>
                  </tr>
                ) : (
                  data.results.map((r) => {
                    const isPending = r.status === "PENDING_GRADING";
                    return (
                      <tr key={r.attemptId} className="transition hover:bg-[#FCFBF6]">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3EFE3] text-xs font-bold text-[#152E47]">
                              {getInitials(r.fullName)}
                            </span>
                            <span className="font-bold text-[#152E47]">{r.fullName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-[#152E47] tabular-nums">
                          {isPending ? "—" : r.totalScore}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#152E47] tabular-nums">
                          {isPending ? "—" : `${r.totalScore}%`}
                        </td>
                        <td className="px-4 py-3.5">
                          {isPending ? (
                            <StatusBadge label="بانتظار التصحيح" tone="warning" />
                          ) : r.passed ? (
                            <StatusBadge label="ناجحة" tone="success" />
                          ) : (
                            <StatusBadge label="راسبة" tone="danger" />
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#5C574D] tabular-nums">
                          {r.timeSpentMinutes ?? 0} د
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#5C574D]">
                          {formatArabicShortDate(r.submittedAt)}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          {r.certificateSerial ? (
                            <Link
                              href={`/certificate/${r.certificateSerial}`}
                              className="font-bold text-[#152E47] hover:underline"
                            >
                              صادرة
                            </Link>
                          ) : r.passed ? (
                            <span className="text-[#8C867A]">لم تُصدر</span>
                          ) : (
                            <span className="text-[#9A9386]">—</span>
                          )}
                        </td>
                        <td className="relative px-4 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId(openMenuId === r.attemptId ? null : r.attemptId)
                            }
                            className="rounded-lg p-1.5 text-[#767268] hover:bg-[#F3EFE3] hover:text-[#152E47]"
                            aria-label="خيارات"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {openMenuId === r.attemptId && (
                            <div className="absolute left-6 top-11 z-30 w-52 rounded-xl border border-[#E5DEC9] bg-white p-1.5 text-right shadow-xl">
                              <button
                                type="button"
                                onClick={() => openGradingModal(r.attemptId)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#152E47] hover:bg-[#F5F1E5]"
                              >
                                <FileCheck2 className="h-3.5 w-3.5 text-[#BA9352]" />
                                <span>مراجعة وتصحيح المقالي</span>
                              </button>
                              <Link
                                href={`/results/${r.attemptId}`}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#152E47] hover:bg-[#F5F1E5]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>عرض صفحة النتيجة</span>
                              </Link>
                              {r.passed && !r.certificateSerial && (
                                <button
                                  type="button"
                                  onClick={() => handleIssueSingle(r.attemptId)}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#236B48] hover:bg-[#EAF4EE]"
                                >
                                  <Award className="h-3.5 w-3.5" />
                                  <span>إصدار الشهادة الآن</span>
                                </button>
                              )}
                              {r.certificateSerial && (
                                <Link
                                  href={`/certificate/${r.certificateSerial}`}
                                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#236B48] hover:bg-[#EAF4EE]"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                  <span>عرض الشهادة</span>
                                </Link>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Cards */}
          <div className="divide-y divide-[#EFEAE0] md:hidden">
            {data?.results.map((r) => {
              const isPending = r.status === "PENDING_GRADING";
              return (
                <div key={r.attemptId} className="space-y-2.5 p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3EFE3] text-xs font-bold text-[#152E47]">
                        {getInitials(r.fullName)}
                      </span>
                      <div>
                        <div className="font-bold text-[#152E47]">{r.fullName}</div>
                        <div className="text-[11px] text-[#767268]">
                          {formatArabicShortDate(r.submittedAt)} · {r.timeSpentMinutes ?? 0} د
                        </div>
                      </div>
                    </div>
                    {isPending ? (
                      <StatusBadge label="بانتظار التصحيح" tone="warning" />
                    ) : r.passed ? (
                      <StatusBadge label={`${r.totalScore}% · ناجحة`} tone="success" />
                    ) : (
                      <StatusBadge label={`${r.totalScore}% · راسبة`} tone="danger" />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openGradingModal(r.attemptId)}
                      className="rounded-lg border border-[#E5DFD0] bg-[#FCFCF4] px-3 py-1.5 text-[11px] font-semibold text-[#152E47]"
                    >
                      تصحيح المقالي
                    </button>
                    {r.passed && !r.certificateSerial && (
                      <button
                        type="button"
                        onClick={() => handleIssueSingle(r.attemptId)}
                        className="rounded-lg border border-[#CBE3D5] bg-[#EAF4EE] px-3 py-1.5 text-[11px] font-semibold text-[#236B48]"
                      >
                        إصدار الشهادة
                      </button>
                    )}
                    {r.certificateSerial && (
                      <Link
                        href={`/certificate/${r.certificateSerial}`}
                        className="rounded-lg border border-[#E3D3B4] bg-[#FEF8EC] px-3 py-1.5 text-[11px] font-semibold text-[#8B6B32]"
                      >
                        عرض الشهادة
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Ivory Action Banner matching Screenshot 8 */}
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5DEC9] bg-[#FAF6EA] px-5 py-4">
            <p className="text-xs leading-relaxed text-[#5F5A50] sm:text-sm">
              {data.kpis.unissuedPassedCount > 0 ? (
                <>
                  <strong className="text-[#152E47] tabular-nums">
                    {data.kpis.unissuedPassedCount}
                  </strong>{" "}
                  متقدمة ناجحة لم تُصدر شهادتهن بعد. الإصدار الجماعي يولّد نسخة PDF
                  وصورة لكل واحدة ويرسلها على الواتساب.
                </>
              ) : (
                "تم إصدار شهادات جميع المتقدمات الناجحات المعتمدات."
              )}
            </p>
            <button
              type="button"
              disabled={issuing || data.kpis.unissuedPassedCount === 0}
              onClick={handleBulkIssue}
              className="bayan-btn-gold px-5 py-2.5 text-xs disabled:opacity-50 sm:text-sm"
            >
              {issuing ? "جاري الإصدار..." : "إصدار الشهادات المتبقية"}
            </button>
          </div>
        )}
      </div>

      {/* Essay Grading Modal */}
      <Modal
        open={gradeModalOpen}
        onClose={() => setGradeModalOpen(false)}
        title="مراجعة وتصحيح الأسئلة المقالية"
        subtitle={
          reviewData
            ? `${reviewData.attempt.candidateName} · الدرجة الموضوعية التلقائية: ${reviewData.attempt.autoScore}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {reviewData && (
          <form onSubmit={handleSaveGrades} className="space-y-4">
            {reviewData.essayItems.length === 0 ? (
              <p className="text-sm text-[#767268]">
                لا توجد أسئلة مقالية في هذا الامتحان.
              </p>
            ) : (
              reviewData.essayItems.map((item) => (
                <div
                  key={item.questionId}
                  className="space-y-3 rounded-2xl border border-[#EAE4D6] bg-[#FCFCF4] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-bold text-[#152E47]">
                      سؤال {item.orderIndex}: {item.prompt}
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#8B6B32] tabular-nums">
                      الدرجة العظمى: {item.maxPoints}
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#EFEAE0] bg-white p-3 text-xs leading-relaxed text-[#3B424C]">
                    {item.essayText?.trim() || "لم تكتب المتقدمة إجابة لهذا السؤال."}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold text-[#152E47]">
                        الدرجة المستحقة
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={item.maxPoints}
                        value={essayScores[item.questionId] ?? 0}
                        onChange={(e) =>
                          setEssayScores((prev) => ({
                            ...prev,
                            [item.questionId]: Number(e.target.value),
                          }))
                        }
                        className="bayan-input py-2 text-xs tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-bold text-[#152E47]">
                        ملاحظة المصححة (اختياري)
                      </label>
                      <input
                        type="text"
                        value={essayNotes[item.questionId] ?? ""}
                        onChange={(e) =>
                          setEssayNotes((prev) => ({
                            ...prev,
                            [item.questionId]: e.target.value,
                          }))
                        }
                        placeholder="ملاحظة تقييمية..."
                        className="bayan-input py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))
            )}

            <div className="flex gap-2.5 pt-2">
              <button
                type="submit"
                disabled={savingGrades}
                className="bayan-btn-navy flex-1 py-3 text-sm"
              >
                {savingGrades ? "جاري الحفظ..." : "حفظ التصحيح واعتماد النتيجة"}
              </button>
              <button
                type="button"
                onClick={() => setGradeModalOpen(false)}
                className="bayan-btn-outline px-5 py-3 text-sm"
              >
                إلغاء
              </button>
            </div>
          </form>
        )}
      </Modal>
    </AdminShell>
  );
}
