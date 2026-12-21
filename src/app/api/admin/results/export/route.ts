import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { AttemptStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canGradeResults, getSession } from "@/lib/auth";
import { formatArabicDate } from "@/lib/format";

export async function GET() {
  const session = await getSession();
  if (!session || !canGradeResults(session.role)) {
    return NextResponse.json({ error: "غير مصرح بتصدير النتائج." }, { status: 403 });
  }

  const attempts = await prisma.examAttempt.findMany({
    where: { status: { not: AttemptStatus.IN_PROGRESS } },
    orderBy: { totalScore: "desc" },
    include: {
      candidate: {
        include: { user: { select: { fullName: true, email: true } } },
      },
      exam: { select: { shortTitle: true } },
      certificate: { select: { serialNumber: true, status: true } },
    },
  });

  const rows = attempts.map((a) => ({
    "رقم الملف": a.candidate.fileNumber,
    "الاسم": a.candidate.user.fullName,
    "البريد الإلكتروني": a.candidate.user.email,
    "الواتساب": a.candidate.whatsapp,
    "الامتحان": a.exam.shortTitle,
    "الدرجة": a.status === AttemptStatus.PENDING_GRADING ? "قيد التصحيح" : a.totalScore,
    "النسبة": a.status === AttemptStatus.PENDING_GRADING ? "—" : `${a.totalScore}%`,
    "الحالة":
      a.status === AttemptStatus.PENDING_GRADING
        ? "بانتظار التصحيح"
        : a.passed
          ? "ناجحة"
          : "راسبة",
    "الوقت المستغرق (دقيقة)": a.timeSpentMinutes ?? 0,
    "تاريخ الأداء": formatArabicDate(a.submittedAt),
    "الشهادة": a.certificate?.status === "ISSUED" ? a.certificate.serialNumber : "لم تُصدر",
  }));

  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, sheet, "نتائج الامتحان");
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="bayan-academy-results.xlsx"',
    },
  });
}
