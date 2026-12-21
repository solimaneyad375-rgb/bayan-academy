import { NextResponse } from "next/server";
import {
  AttemptStatus,
  CandidateStatus,
  CertificateStatus,
  ExamStatus,
  UserRole,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولًا." }, { status: 401 });
  }
  if (session.role !== UserRole.SUPER_ADMIN) {
    return NextResponse.json(
      { error: "غير مصرح لك بالوصول إلى لوحة إدارة الأكاديمية." },
      { status: 403 }
    );
  }

  const [
    totalCandidates,
    newCandidates,
    approvedCandidates,
    passedCount,
    failedCount,
    pendingGradingCount,
    issuedCertificatesCount,
    activeExam,
    recentCandidates,
    pendingAttempts,
  ] = await Promise.all([
    prisma.candidateProfile.count(),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.NEW } }),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.APPROVED } }),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.PASSED } }),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.FAILED } }),
    prisma.examAttempt.count({ where: { status: AttemptStatus.PENDING_GRADING } }),
    prisma.certificate.count({ where: { status: CertificateStatus.ISSUED } }),
    prisma.exam.findFirst({
      where: { status: ExamStatus.PUBLISHED },
      orderBy: { publishedAt: "desc" },
      include: { _count: { select: { questions: true, attempts: true } } },
    }),
    prisma.candidateProfile.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { fullName: true, email: true } } },
    }),
    prisma.examAttempt.findMany({
      where: { status: AttemptStatus.PENDING_GRADING },
      take: 5,
      orderBy: { submittedAt: "desc" },
      include: {
        candidate: {
          include: { user: { select: { fullName: true } } },
        },
        exam: { select: { shortTitle: true } },
      },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalCandidates,
      newCandidates,
      approvedCandidates,
      passedCount,
      failedCount,
      pendingGradingCount,
      issuedCertificatesCount,
      unissuedPassedCount: Math.max(0, passedCount - issuedCertificatesCount),
    },
    activeExam,
    recentCandidates,
    pendingAttempts,
  });
}
