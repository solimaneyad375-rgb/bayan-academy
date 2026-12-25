import React from "react";
import Link from "next/link";
import { AttemptStatus, CertificateStatus, QuestionType, UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { formatExamScore } from "@/lib/score-format";
import { resolveDateFilterRange } from "@/lib/cairo-date";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { Empty } from "@/components/ui/Empty";
import { BarChartIcon, DownloadIcon } from "@/components/ui/Icons";
import { ResultsGradingClient } from "./ResultsGradingClient";

export default async function AdminResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const sp = await searchParams;
  const { filterKey: dateFilter, range: dateRange } = resolveDateFilterRange(sp.date);

  const [totalCandidates, attempts, issuedCerts] = await Promise.all([
    db.user.count({
      where: {
        role: UserRole.CANDIDATE,
        ...(dateRange ? { createdAt: dateRange } : {}),
      },
    }),
    db.examAttempt.findMany({
      where: {
        status: { in: [AttemptStatus.PENDING_GRADING, AttemptStatus.GRADED] },
        ...(dateRange ? { submittedAt: dateRange } : {}),
      },
      include: {
        candidate: {
          include: {
            user: { select: { fullName: true } },
          },
        },
        exam: {
          include: {
            questions: {
              where: { type: QuestionType.ESSAY },
              orderBy: { orderIndex: "asc" },
            },
          },
        },
        answers: true,
        certificates: { orderBy: { revision: "desc" }, take: 1 },
      },
      orderBy: { submittedAt: "desc" },
    }),
    db.certificate.count({
      where: {
        status: CertificateStatus.ISSUED,
        ...(dateRange ? { issuedAt: dateRange } : {}),
      },
    }),
  ]);

  const gradedAttempts = attempts.filter((a) => a.status === AttemptStatus.GRADED);
  const passedCount = gradedAttempts.filter((a) => a.passed === true).length;
  const passRate =
    gradedAttempts.length > 0 ? Math.round((passedCount / gradedAttempts.length) * 100) : 0;

  const dateChips = [
    { key: "all", label: "كل الوقت" },
    { key: "today", label: "اليوم" },
    { key: "7d", label: "آخر ٧ أيام" },
    { key: "30d", label: "آخر ٣٠ يومًا" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="type-d2 m-0" style={{ color: "var(--ink)" }}>
          النتائج
        </h1>
        <Button variant="secondary" href="/api/admin/results/export">
          <DownloadIcon size={18} />
          <span>تصدير CSV</span>
        </Button>
      </div>

      {/* Date Filter */}
      <div className="flex flex-wrap gap-2">
        {dateChips.map((chip) => {
          const active = dateFilter === chip.key;
          return (
            <Link
              key={chip.key}
              href={chip.key === "all" ? "/admin/results" : `/admin/results?date=${chip.key}`}
              className="bayan-chip no-underline"
              style={{
                backgroundColor: active ? "var(--accent)" : "var(--surface-2)",
                color: active ? "var(--accent-ink)" : "var(--ink-2)",
              }}
            >
              {chip.label}
            </Link>
          );
        })}
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card title={dateFilter === "today" ? "من سجلوا اليوم" : "المتقدمون"}>
          <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--ink)" }}>
            {totalCandidates}
          </div>
        </Card>
        <Card title={dateFilter === "today" ? "من امتحنوا اليوم" : "عدد المحاولات"}>
          <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--ink)" }}>
            {attempts.length}
          </div>
        </Card>
        <Card title={dateFilter === "today" ? "شهادات صدرت اليوم" : "الشهادات الصادرة"}>
          <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--ink)" }}>
            {issuedCerts}
          </div>
        </Card>
        <Card title="نسبة النجاح">
          <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--ok)" }}>
            {passRate}%
          </div>
        </Card>
      </div>

      {attempts.length === 0 ? (
        <Empty
          icon={<BarChartIcon size={28} />}
          title="لا توجد نتائج مسجلة بعد"
          description="ستظهر نتائج المتقدمات هنا فور تسليم أول امتحان."
        />
      ) : (
        <div className="bayan-card overflow-x-auto p-0">
          <table className="w-full border-collapse text-start">
            <thead>
              <tr style={{ backgroundColor: "var(--surface-2)", borderBottom: "1px solid var(--line)" }}>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  الاسم
                </th>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  الامتحان
                </th>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  الحالة
                </th>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  الدرجة
                </th>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  الإجراء
                </th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => {
                const isPending = a.status === AttemptStatus.PENDING_GRADING;
                const cert = a.certificates[0];
                const ansMap = new Map(a.answers.map((ans) => [ans.questionId, ans]));
                const essays = a.exam.questions.map((q) => ({
                  questionId: q.id,
                  prompt: q.prompt,
                  maxPoints: q.points,
                  essayText: ansMap.get(q.id)?.essayText || "",
                  pointsAwarded: ansMap.get(q.id)?.pointsAwarded ?? null,
                }));

                return (
                  <tr key={a.id} style={{ borderBottom: "1px solid var(--line)" }}>
                    <td className="type-body-s px-4 py-3 font-semibold">
                      <Link
                        href={`/admin/candidates/${a.candidateId}`}
                        className="no-underline hover:underline"
                        style={{ color: "var(--link)" }}
                      >
                        {a.candidate.user.fullName}
                      </Link>
                    </td>
                    <td className="type-body-s px-4 py-3" style={{ color: "var(--ink-2)" }}>
                      {a.exam.shortTitle}
                    </td>
                    <td className="px-4 py-3">
                      <Chip tone={isPending ? "warn" : a.passed ? "ok" : "danger"}>
                        {isPending ? "قيد المراجعة" : a.passed ? "ناجحة" : "راسبة"}
                      </Chip>
                    </td>
                    <td className="type-body-s px-4 py-3 tabular-nums font-bold" style={{ color: "var(--ink)" }}>
                      {isPending
                        ? "—"
                        : formatExamScore({
                            examId: a.examId,
                            totalScore: a.totalScore,
                            correctCount: a.correctCount,
                            totalQuestions: a.totalQuestions,
                            maxPossibleScore: a.maxPossibleScore,
                            passingScore: a.exam.passingScore,
                          })}
                    </td>
                    <td className="px-4 py-3">
                      {isPending && essays.length > 0 ? (
                        <ResultsGradingClient
                          attemptId={a.id}
                          candidateName={a.candidate.user.fullName}
                          essays={essays}
                        />
                      ) : cert ? (
                        <Link
                          href={`/certificate/${cert.id}`}
                          className="type-label underline"
                          style={{ color: "var(--link)" }}
                        >
                          عرض الشهادة ({cert.serialNumber})
                        </Link>
                      ) : (
                        <span className="type-body-s" style={{ color: "var(--muted)" }}>
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
