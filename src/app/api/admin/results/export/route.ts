import { NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatLocalEgyptPhone } from "@/lib/validation";
import { formatExamScore } from "@/lib/score-format";

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const attempts = await db.examAttempt.findMany({
    where: {
      status: { in: [AttemptStatus.PENDING_GRADING, AttemptStatus.GRADED] },
    },
    include: {
      candidate: {
        include: {
          user: { select: { fullName: true, phone: true } },
        },
      },
      exam: { select: { title: true } },
      certificates: { orderBy: { revision: "desc" }, take: 1 },
    },
    orderBy: { submittedAt: "desc" },
  });

  const headers = [
    "الاسم",
    "رقم الموبايل",
    "الامتحان",
    "الحالة",
    "النسبة المئوية",
    "تاريخ التسليم",
    "الرقم التسلسلي للشهادة",
  ];

  const rows = attempts.map((a) => {
    const statusLabel =
      a.status === AttemptStatus.PENDING_GRADING
        ? "قيد المراجعة"
        : a.passed
          ? "ناجحة"
          : "راسبة";
    const score =
      a.status === AttemptStatus.GRADED
        ? formatExamScore({
            examId: a.examId,
            totalScore: a.totalScore,
            correctCount: a.correctCount,
            totalQuestions: a.totalQuestions,
            maxPossibleScore: a.maxPossibleScore,
          })
        : "-";
    const submitted = a.submittedAt
      ? new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(a.submittedAt)
      : "-";
    const serial = a.certificates[0]?.serialNumber || "-";

    return [
      a.candidate.user.fullName,
      formatLocalEgyptPhone(a.candidate.user.phone),
      a.exam.title,
      statusLabel,
      score,
      submitted,
      serial,
    ]
      .map(escapeCsvCell)
      .join(",");
  });

  const csv = "\uFEFF" + [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="bayan-results.csv"',
    },
  });
}
