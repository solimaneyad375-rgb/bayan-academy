import React from "react";
import Link from "next/link";
import { AttemptStatus, CertificateStatus, UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { formatLocalEgyptPhone } from "@/lib/validation";
import { formatExamScore } from "@/lib/score-format";
import {
  formatArabicCandidateCount,
  resolveDateFilterRange,
} from "@/lib/cairo-date";
import { Chip } from "@/components/ui/Chip";
import { Empty } from "@/components/ui/Empty";
import { UsersIcon } from "@/components/ui/Icons";

type StateKey = "none" | "progress" | "pending" | "failed" | "passed_no_cert" | "certified";

function buildCandidatesHref(state: string, date: string, q: string): string {
  const params = new URLSearchParams();
  if (state !== "all") params.set("state", state);
  if (date !== "all") params.set("date", date);
  if (q) params.set("q", q);
  const qs = params.toString();
  return qs ? `/admin/candidates?${qs}` : "/admin/candidates";
}

export default async function AdminCandidatesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; state?: string; date?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const stateFilter = sp.state || "all";
  const { filterKey: dateFilter, range: dateRange } = resolveDateFilterRange(sp.date);

  const users = await db.user.findMany({
    where: {
      role: UserRole.CANDIDATE,
      ...(dateRange ? { createdAt: dateRange } : {}),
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
            where: { status: CertificateStatus.ISSUED },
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

      let stateLabel = "لم يمتحن";
      let stateKey: StateKey = "none";
      let stateTone: "neutral" | "warn" | "danger" | "ok" | "gold" = "neutral";

      if (cert) {
        stateLabel = "صدرت الشهادة";
        stateKey = "certified";
        stateTone = "gold";
      } else if (attempt?.status === AttemptStatus.GRADED && attempt.passed) {
        stateLabel = "ناجح بلا شهادة";
        stateKey = "passed_no_cert";
        stateTone = "ok";
      } else if (attempt?.status === AttemptStatus.GRADED) {
        stateLabel = "امتحن ولم ينجح";
        stateKey = "failed";
        stateTone = "danger";
      } else if (attempt?.status === AttemptStatus.PENDING_GRADING) {
        stateLabel = "قيد المراجعة";
        stateKey = "pending";
        stateTone = "warn";
      } else if (attempt?.status === AttemptStatus.IN_PROGRESS) {
        stateLabel = "قيد التنفيذ";
        stateKey = "progress";
        stateTone = "warn";
      }

      return {
        userId: u.id,
        profileId: u.candidateProfile?.id || u.id,
        fullName: u.fullName,
        phone: formatLocalEgyptPhone(u.phone),
        joinedAt: new Intl.DateTimeFormat("ar-EG", {
          timeZone: "Africa/Cairo",
          dateStyle: "medium",
        }).format(u.createdAt),
        stateLabel,
        stateKey,
        stateTone,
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
        certSerial: cert?.serialNumber || null,
      };
    })
    .filter((r) => stateFilter === "all" || r.stateKey === stateFilter);

  const stateChips = [
    { key: "all", label: "الكل" },
    { key: "none", label: "لم يمتحن" },
    { key: "failed", label: "امتحن ولم ينجح" },
    { key: "passed_no_cert", label: "ناجح بلا شهادة" },
    { key: "certified", label: "صدرت الشهادة" },
  ];

  const dateChips = [
    { key: "all", label: "كل الوقت" },
    { key: "today", label: "اليوم" },
    { key: "7d", label: "آخر ٧ أيام" },
    { key: "30d", label: "آخر ٣٠ يومًا" },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="type-d2 m-0" style={{ color: "var(--ink)" }}>
          المتقدمون
        </h1>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3">
        <form method="GET" className="flex w-full max-w-[460px] gap-2">
          {stateFilter !== "all" ? (
            <input type="hidden" name="state" value={stateFilter} />
          ) : null}
          {dateFilter !== "all" ? (
            <input type="hidden" name="date" value={dateFilter} />
          ) : null}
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

        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap gap-2">
            {stateChips.map((chip) => {
              const active = stateFilter === chip.key;
              return (
                <Link
                  key={chip.key}
                  href={buildCandidatesHref(chip.key, dateFilter, q)}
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

          <div className="flex flex-wrap gap-2">
            {dateChips.map((chip) => {
              const active = dateFilter === chip.key;
              return (
                <Link
                  key={chip.key}
                  href={buildCandidatesHref(stateFilter, chip.key, q)}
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
        </div>
      </div>

      <div className="type-body-s" style={{ color: "var(--muted)" }}>
        {formatArabicCandidateCount(rows.length)}
      </div>

      {rows.length === 0 ? (
        <Empty
          icon={<UsersIcon size={28} />}
          title="لا توجد نتائج مطابقة"
          description="جرّب تغيير كلمة البحث أو التصفية."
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
                  الحالة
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
                    <Chip tone={r.stateTone}>{r.stateLabel}</Chip>
                  </td>
                  <td className="type-body-s px-4 py-3 tabular-nums font-semibold" style={{ color: "var(--ink)" }}>
                    {r.score}
                  </td>
                  <td className="px-4 py-3">
                    {r.certSerial ? (
                      <span className="ltr-inline type-body-s tabular-nums" dir="ltr" style={{ color: "var(--ink-2)" }}>
                        {r.certSerial}
                      </span>
                    ) : (
                      <span className="type-body-s" style={{ color: "var(--muted)" }}>
                        —
                      </span>
                    )}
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
