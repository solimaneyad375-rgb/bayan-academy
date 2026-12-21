import { NextResponse } from "next/server";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولًا" }, { status: 401 });
  }
  if (session.role !== UserRole.CANDIDATE) {
    return NextResponse.json(
      { error: "غير مصرح لك بالوصول إلى لوحة المتقدمة." },
      { status: 403 }
    );
  }

  const [candidate, settings] = await Promise.all([
    prisma.candidateProfile.findUnique({
      where: { userId: session.userId },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true, role: true },
        },
        exam: {
          include: {
            _count: { select: { questions: true } },
          },
        },
        attempts: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            certificate: true,
          },
        },
        certificates: {
          where: { status: "ISSUED" },
          orderBy: { issuedAt: "desc" },
          take: 1,
        },
      },
    }),
    prisma.academySettings.findUnique({ where: { id: "default" } }),
  ]);

  if (!candidate) {
    return NextResponse.json({ error: "ملف المتقدمة غير موجود" }, { status: 404 });
  }

  const latestAttempt = candidate.attempts[0] ?? null;
  const certificate = latestAttempt?.certificate ?? candidate.certificates[0] ?? null;

  return NextResponse.json({
    settings,
    candidate: {
      id: candidate.id,
      fullName: candidate.user.fullName,
      email: candidate.user.email,
      whatsapp: candidate.whatsapp,
      fileNumber: candidate.fileNumber,
      batchName: candidate.batchName,
      qualification: candidate.qualification,
      countryCity: candidate.countryCity,
      status: candidate.status,
      approvedAt: candidate.approvedAt,
      rejectedReason: candidate.rejectedReason,
    },
    exam: {
      id: candidate.exam.id,
      title: candidate.exam.title,
      shortTitle: candidate.exam.shortTitle,
      batchLabel: candidate.exam.batchLabel,
      durationMinutes: candidate.exam.durationMinutes,
      passingScore: candidate.exam.passingScore,
      questionCount: candidate.exam._count.questions || candidate.exam.totalQuestionsLimit,
      status: candidate.exam.status,
      openFrom: candidate.exam.openFrom,
      openUntil: candidate.exam.openUntil,
      showResultImmediately: candidate.exam.showResultImmediately,
    },
    latestAttempt,
    certificate,
  });
}
