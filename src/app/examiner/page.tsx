"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FilePenLine,
  Clock,
  Award,
  BarChart3,
  CheckCircle2,
  Eye,
  ArrowLeft,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatArabicDate } from "@/lib/format";

interface ExaminerOverviewData {
  stats: {
    totalExams: number;
    publishedExams: number;
    pendingGradingCount: number;
    gradedCount: number;
    avgScore: number;
    passRate: number;
    issuedCertificatesCount: number;
    unissuedPassedCount: number;
  };
  exams: Array<{
    id: string;
    title: string;
    shortTitle: string;
    batchLabel: string;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    durationMinutes: number;
    questionCount: number;
    essayCount: number;
    attemptCount: number;
  }>;
  pendingAttempts: Array<{
    id: string;
    candidateName: string;
    fileNumber: string;
    examShortTitle: string;
    submittedAt: string | null;
    autoScore: number;
  }>;
}

export default function ExaminerDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<ExaminerOverviewData | null>(null);

  useEffect(() => {
    fetch("/api/examiner/overview")
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (res.status === 403) {
          router.replace("/login?unauthorized=1");
          return;
        }
        const json = await res.json();
        setData(json);
      })
      .catch(() => {});
  }, [router]);

  return (
    <AdminShell
      breadcrumb="أكاديمية بيان / لوحة المصححة"
      title="لوحة المصححة ومشرفة الامتحانات"
      actions={
        <div className="flex items-center gap-2.5">
          <Link href="/admin/results" className="bayan-btn-outline px-4 py-2 text-xs">
            النتائج والتصحيح
          </Link>
          <Link href="/admin/exams" className="bayan-btn-navy px-4 py-2 text-xs">
            إدارة الامتحانات
          </Link>
        </div>
      }
    >
      {!data ? (
        <div className="bayan-card p-10 text-center text-sm text-[#767268]">
          جاري تحميل بيانات الامتحانات والتصحيح...
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>بانتظار التصحيح المقالي</span>
                <Clock className="h-4 w-4 text-[#BA9352]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.pendingGradingCount}
              </div>
              <div className="mt-1 text-[11px] text-[#767268]">
                محاولة تتطلب مراجعة يدوية
              </div>
            </div>

            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>متوسط الدرجات المعتمد</span>
                <BarChart3 className="h-4 w-4 text-[#173551]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.avgScore}%
              </div>
              <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
                نسبة النجاح: {data.stats.passRate}%
              </div>
            </div>

            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>الامتحانات المنشورة</span>
                <FilePenLine className="h-4 w-4 text-[#173551]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.publishedExams}
              </div>
              <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
                من أصل {data.stats.totalExams} امتحانات
              </div>
            </div>

            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>شهادات بانتظار الإصدار</span>
                <Award className="h-4 w-4 text-[#236B48]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.unissuedPassedCount}
              </div>
              <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
                {data.stats.issuedCertificatesCount} شهادة صادرة
              </div>
            </div>
          </div>

          {/* Two-column Workspace */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Manual Essay Grading Queue */}
            <section className="bayan-card p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                <h2 className="text-sm font-bold text-[#152E47]">
                  إجابات مقالية بانتظار التصحيح
                </h2>
                <Link
                  href="/admin/results?filter=PENDING_GRADING"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#152E47] hover:underline"
                >
                  <span>كل النتائج</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>

              {data.pendingAttempts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <CheckCircle2 className="h-8 w-8 text-[#236B48]" />
                  <div className="mt-2 text-sm font-bold text-[#152E47]">
                    لا توجد إجابات مقالية معلقة
                  </div>
                  <p className="mt-1 text-xs text-[#767268]">
                    جميع المحاولات المسلمة تم تصحيحها واعتماد نتائجها.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#EFEAE0]">
                  {data.pendingAttempts.map((a) => (
                    <div
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                    >
                      <div>
                        <div className="text-sm font-bold text-[#152E47]">
                          {a.candidateName}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#767268] tabular-nums">
                          {a.fileNumber} · {a.examShortTitle} · الدرجة الموضوعية:{" "}
                          {a.autoScore} · {formatArabicDate(a.submittedAt)}
                        </div>
                      </div>
                      <Link
                        href={`/admin/results?grade=${a.id}`}
                        className="bayan-btn-gold px-4 py-2 text-xs"
                      >
                        تصحيح الآن
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Exams Management Summary */}
            <section className="bayan-card p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                <h2 className="text-sm font-bold text-[#152E47]">
                  الامتحانات وبنك الأسئلة
                </h2>
                <Link
                  href="/admin/exams"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#152E47] hover:underline"
                >
                  <span>عرض الكل</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="space-y-3">
                {data.exams.map((exam) => (
                  <div
                    key={exam.id}
                    className="rounded-2xl border border-[#EAE4D6] bg-[#FCFCF4] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs font-semibold text-[#8B6B32]">
                          {exam.batchLabel}
                        </div>
                        <div className="mt-0.5 text-sm font-bold text-[#152E47]">
                          {exam.shortTitle}
                        </div>
                        <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
                          {exam.questionCount} سؤالًا ({exam.essayCount} مقالي) ·{" "}
                          {exam.durationMinutes} دقيقة · {exam.attemptCount} محاولة
                        </div>
                      </div>
                      <StatusBadge
                        label={exam.status === "PUBLISHED" ? "منشور" : "مسودة"}
                        tone={exam.status === "PUBLISHED" ? "success" : "warning"}
                      />
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Link
                        href={`/admin/exams/${exam.id}`}
                        className="bayan-btn-navy px-3.5 py-1.5 text-xs"
                      >
                        بناء وتعديل الأسئلة
                      </Link>
                      <Link
                        href={`/exam/preview/${exam.id}`}
                        className="bayan-btn-outline inline-flex items-center gap-1 px-3 py-1.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>معاينة</span>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
