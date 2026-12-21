import { NextResponse } from "next/server";
import { AttemptStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canGradeResults, getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !canGradeResults(session.role)) {
    return NextResponse.json({ error: "غير مصرح بالوصول إلى نتائج الامتحانات." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const filter = searchParams.get("filter") || "ALL";
  const search = (searchParams.get("search") || "").trim();

  const allSubmitted = await prisma.examAttempt.findMany({
    where: { status: { not: AttemptStatus.IN_PROGRESS } },
    orderBy: [{ totalScore: "desc" }, { submittedAt: "desc" }],
    include: {
      candidate: {
        include: {
          user: { select: { fullName: true, email: true } },
        },
      },
      exam: { select: { id: true, shortTitle: true, batchLabel: true, durationMinutes: true } },
      certificate: true,
    },
  });

  const graded = allSubmitted.filter((a) => a.status === AttemptStatus.GRADED);
  const passed = graded.filter((a) => a.passed === true);
  const failed = graded.filter((a) => a.passed === false);
  const pendingGrading = allSubmitted.filter((a) => a.status === AttemptStatus.PENDING_GRADING);
  const issuedCerts = allSubmitted.filter((a) => a.certificate?.status === "ISSUED");
  const unissuedPassedCount = passed.filter((a) => !a.certificate).length;

  const avgScore =
    graded.length > 0
      ? Number((graded.reduce((s, a) => s + a.totalScore, 0) / graded.length).toFixed(1))
      : 0;
  const topAttempt = graded[0] ?? null;
  const avgTimeMinutes =
    allSubmitted.length > 0
      ? Math.round(
          allSubmitted.reduce((s, a) => s + (a.timeSpentMinutes ?? 0), 0) / allSubmitted.length
        )
      : 0;
  const passRate =
    graded.length > 0 ? Math.round((passed.length / graded.length) * 100) : 0;

  let filtered = allSubmitted;
  if (filter === "PASSED") filtered = passed;
  else if (filter === "FAILED") filtered = failed;
  else if (filter === "PENDING_GRADING") filtered = pendingGrading;
  else if (filter === "CERT_ISSUED") filtered = issuedCerts;

  if (search) {
    filtered = filtered.filter(
      (a) =>
        a.candidate.user.fullName.includes(search) ||
        a.candidate.fileNumber.toLowerCase().includes(search.toLowerCase()) ||
        a.candidate.user.email.toLowerCase().includes(search.toLowerCase())
    );
  }

  return NextResponse.json({
    kpis: {
      avgScore,
      topScore: topAttempt?.totalScore ?? 0,
      topCandidateName: topAttempt?.candidate.user.fullName ?? "—",
      passRate,
      passedCount: passed.length,
      totalSubmitted: allSubmitted.length,
      avgTimeMinutes,
      examDurationMinutes: allSubmitted[0]?.exam.durationMinutes ?? 60,
      pendingGradingCount: pendingGrading.length,
      unissuedPassedCount,
    },
    counts: {
      ALL: allSubmitted.length,
      PASSED: passed.length,
      FAILED: failed.length,
      PENDING_GRADING: pendingGrading.length,
      CERT_ISSUED: issuedCerts.length,
    },
    results: filtered.map((a) => ({
      attemptId: a.id,
      candidateId: a.candidateId,
      fullName: a.candidate.user.fullName,
      email: a.candidate.user.email,
      whatsapp: a.candidate.whatsapp,
      fileNumber: a.candidate.fileNumber,
      batchName: a.candidate.batchName,
      status: a.status,
      totalScore: a.totalScore,
      passed: a.passed,
      timeSpentMinutes: a.timeSpentMinutes,
      submittedAt: a.submittedAt,
      certificateSerial: a.certificate?.serialNumber ?? null,
      certificateStatus: a.certificate?.status ?? null,
    })),
  });
}
