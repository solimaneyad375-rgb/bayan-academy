import React from "react";
import Link from "next/link";
import { AttemptStatus, UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { formatLocalEgyptPhone } from "@/lib/validation";
import { formatExamScore } from "@/lib/score-format";
import { Chip } from "@/components/ui/Chip";
import { Empty } from "@/components/ui/Empty";
import { UsersIcon } from "@/components/ui/Icons";

export default async function AdminCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; state?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const stateFilter = sp.state || "all";

  const users = await db.user.findMany({
    where: {
      role: UserRole.CANDIDATE,
      ...(q
        ? {
            OR: [
              { fullName: { contains: q, mode: "insensitive" } },
              { phone: { contains: q } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      fullName: true,
      phone: true,
      createdAt: true,
      candidateProfile: {
        select: {
          id: true,
          attempts: {
            orderBy: { updatedAt: "desc" },
            take: 1,
            select: {
              examId: true,
              status: true,
              totalScore: true,
              correctCount: true,
              totalQuestions: true,
              maxPossibleScore: true,
              passed: true,
            },
          },
          certificates: {
            orderBy: { issuedAt: "desc" },
            take: 1,
            select: {
              id: true,
              serialNumber: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const rows = users
    .map((u) => {
      const attempt = u.candidateProfile?.attempts[0];
      const cert = u.candidateProfile?.certificates[0];

      let examState = "لم تُؤدَّ";
      let stateKey = "none";
      if (attempt?.status === AttemptStatus.IN_PROGRESS) {
        examState = "قيد التنفيذ";
        stateKey = "progress";
      } else if (attempt?.status === AttemptStatus.PENDING_GRADING) {
        examState = "قيد المراجعة";
        stateKey = "pending";
      } else if (attempt?.status === AttemptStatus.GRADED) {
        examState = attempt.passed ? "ناجحة" : "راسبة";
        stateKey = attempt.passed ? "passed" : "failed";
      }

      return {
        userId: u.id,
        profileId: u.candidateProfile?.id || u.id,
        fullName: u.fullName,
        phone: formatLocalEgyptPhone(u.phone),
        joinedAt: new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(u.createdAt),
        examState,
        stateKey,
        score:
          attempt?.status === AttemptStatus.GRADED
            ? formatExamScore({
                examId: attempt.examId,
                totalScore: attempt.totalScore,
                correctCount: attempt.correctCount,
                totalQuestions: attempt.totalQuestions,
                maxPossibleScore: attempt.maxPossibleScore,
              })
            : "—",
        certState: cert ? "صدرت الشهادة" : "—",
        hasCert: Boolean(cert),
      };
    })
    .filter((r) => stateFilter === "all" || r.stateKey === stateFilter);

  const filterChips = [
    { key: "all", label: "الكل" },
    { key: "passed", label: "ناجحة" },
    { key: "pending", label: "قيد المراجعة" },
    { key: "failed", label: "راسبة" },
    { key: "none", label: "لم تُؤدَّ" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="type-d2 m-0" style={{ color: "var(--ink)" }}>
          المتقدمون
        </h1>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <form method="GET" className="flex w-full max-w-[460px] gap-2">
          <input type="hidden" name="state" value={stateFilter} />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="بحث بالاسم أو رقم الموبايل"
            className="bayan-field"
          />
          <button type="submit" className="bayan-btn bayan-btn-primary shrink-0">
            بحث
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {filterChips.map((chip) => {
            const active = stateFilter === chip.key;
            return (
              <Link
                key={chip.key}
                href={`/admin/candidates?state=${chip.key}&q=${encodeURIComponent(q)}`}
                className="bayan-chip no-underline"
                style={{
                  backgroundColor: active ? "var(--brand)" : "var(--surface-2)",
                  color: active ? "var(--brand-ink)" : "var(--ink-2)",
                }}
              >
                {chip.label}
              </Link>
            );
          })}
        </div>
      </div>

      {rows.length === 0 ? (
        <Empty
          icon={<UsersIcon size={28} />}
          title="لا توجد نتائج مطابقة"
          description="جرّبي تغيير كلمة البحث أو حالة التصفية."
          actionLabel="إظهار الكل"
          actionHref="/admin/candidates"
        />
      ) : (
        <div
          className="bayan-card overflow-x-auto p-0"
          style={{ borderRadius: "14px" }}
        >
          <table className="w-full border-collapse text-start">
            <thead>
              <tr style={{ backgroundColor: "var(--surface-2)", borderBottom: "1px solid var(--line)" }}>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  الاسم
                </th>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  رقم الموبايل
                </th>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  تاريخ التسجيل
                </th>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  حالة الامتحان
                </th>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  الدرجة
                </th>
                <th className="type-label px-4 py-3 text-start" style={{ color: "var(--ink)" }}>
                  الشهادة
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.userId}
                  style={{ borderBottom: "1px solid var(--line)" }}
                  className="transition-colors hover:bg-[var(--surface-2)]"
                >
                  <td className="type-body-s px-4 py-3 font-semibold">
                    <Link
                      href={`/admin/candidates/${r.profileId}`}
                      className="no-underline hover:underline"
                      style={{ color: "var(--link)" }}
                    >
                      {r.fullName}
                    </Link>
                  </td>
                  <td className="type-body-s px-4 py-3" style={{ color: "var(--ink-2)" }}>
                    <span className="ltr-inline tabular-nums" dir="ltr">
                      {r.phone}
                    </span>
                  </td>
                  <td className="type-body-s px-4 py-3" style={{ color: "var(--muted)" }}>
                    {r.joinedAt}
                  </td>
                  <td className="px-4 py-3">
                    <Chip
                      tone={
                        r.stateKey === "passed"
                          ? "ok"
                          : r.stateKey === "pending" || r.stateKey === "progress"
                            ? "warn"
                            : r.stateKey === "failed"
                              ? "danger"
                              : "neutral"
                      }
                    >
                      {r.examState}
                    </Chip>
                  </td>
                  <td className="type-body-s px-4 py-3 tabular-nums font-semibold" style={{ color: "var(--ink)" }}>
                    {r.score}
                  </td>
                  <td className="px-4 py-3">
                    {r.hasCert ? <Chip tone="gold">صدرت الشهادة</Chip> : <span className="type-body-s" style={{ color: "var(--muted)" }}>—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
