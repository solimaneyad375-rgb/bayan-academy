"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Check, Clock, X } from "lucide-react";
import { StudentHeader } from "@/components/layout/StudentHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatArabicDate, formatArabicDateTime, getFirstName } from "@/lib/format";

interface ResultPayload {
  attempt: {
    id: string;
    status: "IN_PROGRESS" | "PENDING_GRADING" | "GRADED";
    submittedAt: string | null;
    timeSpentMinutes: number | null;
    totalScore: number;
    maxPossibleScore: number;
    correctCount: number;
    totalQuestions: number;
    passed: boolean | null;
    resultApprovedAt: string | null;
    certificate: {
      serialNumber: string;
    } | null;
  };
  exam: {
    passingScore: number;
  };
  candidate: {
    fullName: string;
  };
}

export default function ResultsPage() {
  const params = useParams<{ attemptId: string }>();
  const router = useRouter();
  const [data, setData] = useState<ResultPayload | null>(null);

  useEffect(() => {
    if (!params?.attemptId) return;
    fetch(`/api/attempts/${params.attemptId}`)
      .then(async (res) => {
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        const json = await res.json();
        if (!res.ok) {
          router.replace("/dashboard");
          return;
        }
        setData(json);
      })
      .catch(() => {});
  }, [params, router]);

  if (!data) {
    return (
      <div className="min-h-screen bg-[#F5F1E5]">
        <StudentHeader rightLinkText="النتيجة" rightLinkHref="/dashboard" />
        <div className="py-16 text-center text-sm text-[#767268]">
          جاري تحميل تفاصيل النتيجة...
        </div>
      </div>
    );
  }

  const { attempt, exam, candidate } = data;
  const firstName = getFirstName(candidate.fullName);
  const isPending = attempt.status === "PENDING_GRADING";
  const isPassed = attempt.passed === true;

  // SVG Ring geometry (matching Screenshot 4!)
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const pct = isPending ? 0 : Math.max(0, Math.min(100, attempt.totalScore));
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  return (
    <div className="min-h-screen bg-[#F5F1E5] pb-12">
      <StudentHeader rightLinkText="النتيجة" rightLinkHref="/dashboard" />

      <main className="mx-auto max-w-xl px-4 pt-8 sm:px-6">
        {/* Circular Score Ring */}
        <div className="flex flex-col items-center text-center">
          <div className="relative flex h-36 w-36 items-center justify-center">
            <svg className="h-36 w-36 -rotate-90" viewBox="0 0 132 132">
              <circle
                cx="66"
                cy="66"
                r={radius}
                fill="none"
                stroke="#EAE4D6"
                strokeWidth="10"
              />
              {!isPending && (
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke={isPassed ? "#153149" : "#A93838"}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-[28px] font-bold leading-none text-[#152E47] tabular-nums">
                {isPending ? "—" : `${attempt.totalScore}%`}
              </div>
              <div className="mt-1 text-xs text-[#767268]">النتيجة</div>
            </div>
          </div>

          <div className="mt-4">
            {isPending ? (
              <StatusBadge
                label="بانتظار التصحيح"
                tone="warning"
                icon={<Clock className="h-3.5 w-3.5" />}
              />
            ) : isPassed ? (
              <StatusBadge
                label="ناجحة"
                tone="success"
                icon={<Check className="h-3.5 w-3.5" />}
              />
            ) : (
              <StatusBadge
                label="لم تجتز"
                tone="danger"
                icon={<X className="h-3.5 w-3.5" />}
              />
            )}
          </div>

          <h1 className="mt-4 text-2xl font-bold text-[#152E47]">
            {isPending
              ? `تم استلام إجاباتك يا ${firstName}`
              : isPassed
                ? `مبروك يا ${firstName}، عدّيتي الامتحان`
                : `نتيجة الامتحان يا ${firstName}`}
          </h1>

          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#767268]">
            {isPending
              ? "إجاباتك قيد المراجعة والتصحيح اليدوي للأسئلة المقالية من قِبل لجنة الأكاديمية."
              : isPassed
                ? attempt.certificate
                  ? "درجتك أعلى من درجة النجاح المطلوبة. شهادتك جاهزة للتحميل الآن."
                  : "درجتك أعلى من درجة النجاح المطلوبة. سيتم إتاحة تحميل شهادتك فور إصدارها."
                : "لم تصل الدرجة إلى حد النجاح المطلوب لهذه الدفعة. نشكرك على مشاركتك."}
          </p>
        </div>

        {/* Score Breakdown Card matching Screenshot 4 */}
        <section className="bayan-card mt-6 px-5 py-2 sm:px-6">
          <div className="divide-y divide-[#EFEAE0] text-sm">
            <div className="flex items-center justify-between py-3.5">
              <span className="text-[#767268]">الدرجة</span>
              <span className="font-bold text-[#152E47] tabular-nums">
                {isPending ? "قيد المراجعة" : `${attempt.totalScore} من 100`}
              </span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-[#767268]">الإجابات الصحيحة</span>
              <span className="font-bold text-[#152E47] tabular-nums">
                {attempt.correctCount} من {attempt.totalQuestions}
              </span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-[#767268]">درجة النجاح</span>
              <span className="font-bold text-[#152E47] tabular-nums">
                {exam.passingScore} من 100
              </span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-[#767268]">الوقت المستغرق</span>
              <span className="font-bold text-[#152E47] tabular-nums">
                {attempt.timeSpentMinutes ?? 0} دقيقة
              </span>
            </div>
            <div className="flex items-center justify-between py-3.5">
              <span className="text-[#767268]">تاريخ الأداء</span>
              <span className="font-bold text-[#152E47]">
                {formatArabicDate(attempt.submittedAt)}
              </span>
            </div>
          </div>
        </section>

        {/* Approval Timestamp Strip matching Screenshot 4 */}
        <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#E5DEC9] bg-[#FAF6EA] px-4 py-3.5 text-xs text-[#6E695E]">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFE4CC] text-[#152E47]">
            <Clock className="h-4 w-4" />
          </span>
          <span>
            {attempt.resultApprovedAt
              ? `اعتماد النتيجة تم من الأكاديمية في ${formatArabicDateTime(attempt.resultApprovedAt)}`
              : "ستظهر تفاصيل الاعتماد الرسمي فور إتمام المراجعة من لجنة الأكاديمية."}
          </span>
        </div>

        {/* Action Buttons matching Screenshot 4 */}
        <div className="mt-5 space-y-3">
          {attempt.certificate && (
            <Link
              href={`/certificate/${attempt.certificate.serialNumber}`}
              className="bayan-btn-navy flex w-full items-center justify-center py-3.5 text-sm"
            >
              تحميل الشهادة
            </Link>
          )}
          <Link
            href="/dashboard"
            className="bayan-btn-outline flex w-full items-center justify-center py-3.5 text-sm"
          >
            الرجوع للصفحة الرئيسية
          </Link>
        </div>
      </main>
    </div>
  );
}
