import React from "react";
import Link from "next/link";
import { AttemptStatus, CertificateStatus, UserRole } from "@prisma/client";
import { db } from "@/lib/db";
import { getCairoDayRange } from "@/lib/cairo-date";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";

export default async function AdminDashboardPage() {
  const { start: todayStart, end: todayEnd, label: todayLabel } = getCairoDayRange();

  const [
    totalCandidates,
    attempts,
    certsCount,
    todayRegistered,
    todayExamined,
    todayCertificates,
  ] = await Promise.all([
    db.user.count({ where: { role: UserRole.CANDIDATE } }),
    db.examAttempt.findMany({
      where: { status: { in: [AttemptStatus.GRADED, AttemptStatus.PENDING_GRADING] } },
      select: { id: true, status: true, passed: true, totalScore: true },
    }),
    db.certificate.count({ where: { status: CertificateStatus.ISSUED } }),
    db.user.count({
      where: {
        role: UserRole.CANDIDATE,
        createdAt: { gte: todayStart, lt: todayEnd },
      },
    }),
    db.examAttempt.count({
      where: {
        submittedAt: { gte: todayStart, lt: todayEnd },
      },
    }),
    db.certificate.count({
      where: {
        status: CertificateStatus.ISSUED,
        issuedAt: { gte: todayStart, lt: todayEnd },
      },
    }),
  ]);

  const totalAttempts = attempts.length;
  const gradedAttempts = attempts.filter((a) => a.status === AttemptStatus.GRADED);
  const passedCount = gradedAttempts.filter((a) => a.passed === true).length;
  const passRate =
    gradedAttempts.length > 0 ? Math.round((passedCount / gradedAttempts.length) * 100) : 0;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <div className="type-label" style={{ color: "var(--accent-text)" }}>
          لوحة الإدارة
        </div>
        <h1 className="type-d2 m-0 mt-1" style={{ color: "var(--ink)" }}>
          أكاديمية بيان
        </h1>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card title="المتقدمون">
          <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--ink)" }}>
            {totalCandidates}
          </div>
        </Card>
        <Card title="عدد المحاولات">
          <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--ink)" }}>
            {totalAttempts}
          </div>
        </Card>
        <Card title="الشهادات الصادرة">
          <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--ink)" }}>
            {certsCount}
          </div>
        </Card>
        <Card title="نسبة النجاح">
          <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--ok)" }}>
            {passRate}%
          </div>
        </Card>
      </div>

      {/* Today's Stats (Cairo time) */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="type-t1 m-0" style={{ color: "var(--ink)" }}>
            اليوم — {todayLabel}
          </h2>
          <span className="type-micro" style={{ color: "var(--muted)" }}>
            بتوقيت القاهرة
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Link href="/admin/candidates?date=today" className="no-underline">
            <Card title="من سجلوا اليوم">
              <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--brand)" }}>
                {todayRegistered}
              </div>
            </Card>
          </Link>
          <Link href="/admin/results?date=today" className="no-underline">
            <Card title="من امتحنوا اليوم">
              <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--brand)" }}>
                {todayExamined}
              </div>
            </Card>
          </Link>
          <Link href="/admin/candidates?state=certified&date=today" className="no-underline">
            <Card title="شهادات صدرت اليوم">
              <div className="type-d1 mt-2 tabular-nums" style={{ color: "var(--accent-text)" }}>
                {todayCertificates}
              </div>
            </Card>
          </Link>
        </div>
      </div>

      {/* Quick Admin Sections */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card
          leadingAccent
          title="المتقدمون"
          body="عرض جدول المتقدمات وحالات الامتحان وإصدار أو إعادة إصدار الشهادات."
          footer={
            <Button variant="primary" fullWidth href="/admin/candidates">
              عرض المتقدمون
            </Button>
          }
        />
        <Card
          leadingAccent
          title="الامتحانات"
          body="بناء الامتحانات وإضافة الأسئلة وإعادة ترتيبها ونشرها أو نسخها."
          footer={
            <Button variant="primary" fullWidth href="/admin/exams">
              إدارة الامتحانات
            </Button>
          }
        />
        <Card
          leadingAccent
          title="النتائج"
          body="متابعة الدرجات وتصحيح الأسئلة المقالية وتصدير ملف CSV."
          footer={
            <div className="flex items-center justify-between gap-2">
              <Chip tone="neutral">تصدير CSV</Chip>
              <Button variant="secondary" href="/admin/results">
                فتح النتائج
              </Button>
            </div>
          }
        />
      </div>
    </div>
  );
}
