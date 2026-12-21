"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  CheckCircle2,
  Clock,
  Award,
  FilePenLine,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CANDIDATE_STATUS_META, formatArabicDate, getInitials } from "@/lib/format";

interface OverviewData {
  stats: {
    totalCandidates: number;
    newCandidates: number;
    approvedCandidates: number;
    passedCount: number;
    failedCount: number;
    pendingGradingCount: number;
    issuedCertificatesCount: number;
    unissuedPassedCount: number;
  };
  activeExam: {
    id: string;
    title: string;
    shortTitle: string;
    batchLabel: string;
    durationMinutes: number;
    passingScore: number;
    _count: { questions: number; attempts: number };
  } | null;
  recentCandidates: Array<{
    id: string;
    fileNumber: string;
    status: "NEW" | "APPROVED" | "COMPLETED_EXAM" | "PASSED" | "FAILED" | "REJECTED";
    createdAt: string;
    user: { fullName: string; email: string };
  }>;
  pendingAttempts: Array<{
    id: string;
    submittedAt: string | null;
    candidate: { fileNumber: string; user: { fullName: string } };
    exam: { shortTitle: string };
  }>;
}

export default function AdminOverviewPage() {
  const router = useRouter();
  const [data, setData] = useState<OverviewData | null>(null);
  const [me, setMe] = useState<{ fullName: string; role: string } | null>(null);

  useEffect(() => {
    Promise.all([fetch("/api/admin/overview"), fetch("/api/auth/me")])
      .then(async ([ovRes, meRes]) => {
        if (ovRes.status === 401 || ovRes.status === 403) {
          router.replace("/login");
          return;
        }
        const ov = await ovRes.json();
        const meJson = await meRes.json();
        setData(ov);
        setMe(meJson.user);
      })
      .catch(() => {});
  }, [router]);

  return (
    <AdminShell
      breadcrumb="أكاديمية بيان / نظرة عامة"
      title="لوحة التحكم"
      userName={me?.fullName || "منى الشريف"}
      actions={
        <div className="flex items-center gap-2.5">
          <Link href="/admin/candidates" className="bayan-btn-outline px-4 py-2 text-xs">
            إدارة المتقدمات
          </Link>
          {data?.activeExam && (
            <Link
              href={`/admin/exams/${data.activeExam.id}`}
              className="bayan-btn-navy px-4 py-2 text-xs"
            >
              بناء الامتحان الحالي
            </Link>
          )}
        </div>
      }
    >
      {!data ? (
        <div className="bayan-card p-10 text-center text-sm text-[#767268]">
          جاري تحميل إحصاءات الأكاديمية...
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>إجمالي المتقدمات</span>
                <Users className="h-4 w-4 text-[#173551]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.totalCandidates}
              </div>
              <div className="mt-1 text-[11px] text-[#767268]">
                {data.stats.newCandidates} طلبات جديدة للمراجعة
              </div>
            </div>

            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>بانتظار أداء الامتحان</span>
                <Clock className="h-4 w-4 text-[#BA9352]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.approvedCandidates}
              </div>
              <div className="mt-1 text-[11px] text-[#767268]">
                متقدمات مقبولات في الدفعة
              </div>
            </div>

            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>بانتظار التصحيح المقالي</span>
                <FilePenLine className="h-4 w-4 text-[#8B6721]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.pendingGradingCount}
              </div>
              <div className="mt-1 text-[11px] text-[#767268]">
                <Link href="/admin/results" className="font-semibold text-[#152E47] underline">
                  انتقال للتصحيح
                </Link>
              </div>
            </div>

            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>الشهادات الصادرة</span>
                <Award className="h-4 w-4 text-[#236B48]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.issuedCertificatesCount}
              </div>
              <div className="mt-1 text-[11px] text-[#767268]">
                {data.stats.unissuedPassedCount} جاهزة للإصدار للناجحات
              </div>
            </div>
          </div>

          {/* Active Exam Banner */}
          {data.activeExam && (
            <div className="rounded-[20px] bg-[#173551] p-6 text-white shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium">
                    <Sparkles className="h-3.5 w-3.5 text-[#E5C17B]" />
                    الامتحان المنشور حاليًا · {data.activeExam.batchLabel}
                  </span>
                  <h2 className="mt-3 text-lg font-bold sm:text-xl">
                    {data.activeExam.title}
                  </h2>
                  <p className="mt-1 text-xs text-white/75 tabular-nums">
                    {data.activeExam._count.questions} سؤالًا · {data.activeExam.durationMinutes} دقيقة ·
                    درجة النجاح {data.activeExam.passingScore}% · {data.activeExam._count.attempts} محاولة مسجلة
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <Link
                    href={`/exam/preview/${data.activeExam.id}`}
                    className="rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
                  >
                    معاينة كمتقدمة
                  </Link>
                  <Link
                    href={`/admin/exams/${data.activeExam.id}`}
                    className="bayan-btn-gold px-4 py-2.5 text-xs"
                  >
                    فتح بناء الامتحان
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Two-column queues */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Registrations */}
            <section className="bayan-card p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                <h3 className="text-sm font-bold text-[#152E47]">أحدث طلبات التسجيل</h3>
                <Link
                  href="/admin/candidates"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#152E47] hover:underline"
                >
                  <span>عرض الكل</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="divide-y divide-[#EFEAE0]">
                {data.recentCandidates.map((c) => {
                  const meta = CANDIDATE_STATUS_META[c.status];
                  return (
                    <div key={c.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3EFE3] text-xs font-bold text-[#152E47]">
                          {getInitials(c.user.fullName)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-[#152E47]">
                            {c.user.fullName}
                          </div>
                          <div className="truncate text-[11px] text-[#767268]">
                            {c.fileNumber} · {formatArabicDate(c.createdAt)}
                          </div>
                        </div>
                      </div>
                      <StatusBadge label={meta.label} tone={meta.tone} />
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Pending Grading Queue */}
            <section className="bayan-card p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                <h3 className="text-sm font-bold text-[#152E47]">
                  إجابات مقالية بانتظار التصحيح
                </h3>
                <Link
                  href="/admin/results?filter=PENDING_GRADING"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#152E47] hover:underline"
                >
                  <span>صفحة النتائج</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>

              {data.pendingAttempts.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <CheckCircle2 className="h-8 w-8 text-[#236B48]" />
                  <div className="mt-2 text-sm font-bold text-[#152E47]">
                    جميع الأسئلة المقالية مصححة
                  </div>
                  <p className="mt-1 text-xs text-[#767268]">
                    لا توجد محاولات معلقة للتصحيح اليدوي حاليًا.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#EFEAE0]">
                  {data.pendingAttempts.map((a) => (
                    <div key={a.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <div className="text-sm font-bold text-[#152E47]">
                          {a.candidate.user.fullName}
                        </div>
                        <div className="text-[11px] text-[#767268]">
                          {a.exam.shortTitle} · {a.candidate.fileNumber}
                        </div>
                      </div>
                      <Link
                        href={`/admin/results?grade=${a.id}`}
                        className="bayan-btn-gold px-3.5 py-1.5 text-xs"
                      >
                        تصحيح الآن
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
