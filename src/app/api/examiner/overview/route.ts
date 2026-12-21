import { NextResponse } from "next/server";
import { AttemptStatus, CertificateStatus, ExamStatus, QuestionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canGradeResults, getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولًا." }, { status: 401 });
  }
  if (!canGradeResults(session.role)) {
    return NextResponse.json(
      { error: "غير مصرح لك بالوصول إلى لوحة المصححة والامتحانات." },
      { status: 403 }
    );
  }

  const [
    exams,
    pendingAttempts,
    gradedAttempts,
    issuedCertificatesCount,
    passedCount,
  ] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        questions: { select: { type: true, points: true } },
        _count: { select: { attempts: true } },
      },
    }),
    prisma.examAttempt.findMany({
      where: { status: AttemptStatus.PENDING_GRADING },
      orderBy: { submittedAt: "asc" },
      include: {
        candidate: {
          include: { user: { select: { fullName: true } } },
        },
        exam: { select: { id: true, shortTitle: true, batchLabel: true } },
      },
    }),
    prisma.examAttempt.findMany({
      where: { status: AttemptStatus.GRADED },
      select: { totalScore: true, passed: true },
    }),
    prisma.certificate.count({ where: { status: CertificateStatus.ISSUED } }),
    prisma.examAttempt.count({
      where: { status: AttemptStatus.GRADED, passed: true },
    }),
  ]);

  const avgScore =
    gradedAttempts.length > 0
      ? Number(
          (
            gradedAttempts.reduce((acc, a) => acc + a.totalScore, 0) /
            gradedAttempts.length
          ).toFixed(1)
        )
      : 0;
  const passRate =
    gradedAttempts.length > 0
      ? Math.round((passedCount / gradedAttempts.length) * 100)
      : 0;

  return NextResponse.json({
    stats: {
      totalExams: exams.length,
      publishedExams: exams.filter((e) => e.status === ExamStatus.PUBLISHED).length,
      pendingGradingCount: pendingAttempts.length,
      gradedCount: gradedAttempts.length,
      avgScore,
      passRate,
      issuedCertificatesCount,
      unissuedPassedCount: Math.max(0, passedCount - issuedCertificatesCount),
    },
    exams: exams.map((e) => ({
      id: e.id,
      title: e.title,
      shortTitle: e.shortTitle,
      batchLabel: e.batchLabel,
      status: e.status,
      durationMinutes: e.durationMinutes,
      questionCount: e.questions.length,
      essayCount: e.questions.filter((q) => q.type === QuestionType.ESSAY).length,
      attemptCount: e._count.attempts,
    })),
    pendingAttempts: pendingAttempts.map((a) => ({
      id: a.id,
      candidateName: a.candidate.user.fullName,
      fileNumber: a.candidate.fileNumber,
      examShortTitle: a.exam.shortTitle,
      submittedAt: a.submittedAt,
      autoScore: a.autoScore,
    })),
  });
}
