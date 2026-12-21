import { NextResponse } from "next/server";
import { AttemptStatus, CertificateStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canGradeResults, getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !canGradeResults(session.role)) {
    return NextResponse.json({ error: "غير مصرح بالوصول إلى سجل الشهادات." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const search = (searchParams.get("search") || "").trim();

  const [certificates, eligiblePendingCount] = await Promise.all([
    prisma.certificate.findMany({
      where: search
        ? {
            OR: [
              { serialNumber: { contains: search } },
              { candidateName: { contains: search } },
            ],
          }
        : undefined,
      orderBy: { issuedAt: "desc" },
      include: {
        candidate: { select: { fileNumber: true, whatsapp: true } },
      },
    }),
    prisma.examAttempt.count({
      where: {
        status: AttemptStatus.GRADED,
        passed: true,
        certificate: null,
      },
    }),
  ]);

  return NextResponse.json({ certificates, eligiblePendingCount });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !canGradeResults(session.role)) {
    return NextResponse.json({ error: "غير مصرح بإصدار الشهادات" }, { status: 403 });
  }

  const body = await req.json();
  const attemptId = body.attemptId ? String(body.attemptId) : null;
  const bulk = Boolean(body.bulk);

  const settings = await prisma.academySettings.findUnique({ where: { id: "default" } });
  const issuedByName = settings?.directorName || "أ. منى الشريف";
  const issuedByTitle = settings?.directorTitle || "مديرة الأكاديمية";
  const partnerName = settings?.partnerName || "British Center for Languages";

  if (attemptId) {
    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: {
        candidate: { include: { user: true } },
        exam: true,
        certificate: true,
      },
    });

    if (!attempt || !attempt.passed) {
      return NextResponse.json(
        { error: "لا يمكن إصدار شهادة لمحاولة غير ناجحة." },
        { status: 400 }
      );
    }

    if (attempt.certificate) {
      return NextResponse.json({
        certificate: attempt.certificate,
        message: "الشهادة صادرة مسبقًا.",
      });
    }

    const certificate = await prisma.certificate.create({
      data: {
        serialNumber: attempt.candidate.fileNumber,
        candidateId: attempt.candidateId,
        attemptId: attempt.id,
        examId: attempt.examId,
        candidateName: attempt.candidate.user.fullName,
        examTitle: attempt.exam.title,
        batchLabel: attempt.exam.batchLabel,
        scorePercentage: attempt.totalScore,
        issuedAt: new Date(),
        issuedByName,
        issuedByTitle,
        partnerName,
        status: CertificateStatus.ISSUED,
      },
    });

    return NextResponse.json({
      certificate,
      issuedCount: 1,
      message: `تم إصدار شهادة ${attempt.candidate.user.fullName} بنجاح.`,
    });
  }

  if (bulk) {
    const eligibleAttempts = await prisma.examAttempt.findMany({
      where: {
        status: AttemptStatus.GRADED,
        passed: true,
        certificate: null,
      },
      include: {
        candidate: { include: { user: true } },
        exam: true,
      },
    });

    let issuedCount = 0;
    for (const attempt of eligibleAttempts) {
      await prisma.certificate.create({
        data: {
          serialNumber: attempt.candidate.fileNumber,
          candidateId: attempt.candidateId,
          attemptId: attempt.id,
          examId: attempt.examId,
          candidateName: attempt.candidate.user.fullName,
          examTitle: attempt.exam.title,
          batchLabel: attempt.exam.batchLabel,
          scorePercentage: attempt.totalScore,
          issuedAt: new Date(),
          issuedByName,
          issuedByTitle,
          partnerName,
          status: CertificateStatus.ISSUED,
        },
      });
      issuedCount++;
    }

    return NextResponse.json({
      issuedCount,
      message:
        issuedCount > 0
          ? `تم إصدار ${issuedCount} شهادة معتمدة وتجهيز روابط التحقق والواتساب.`
          : "جميع المتقدمات الناجحات لديهن شهادات صادرة بالفعل.",
    });
  }

  return NextResponse.json({ error: "طلب غير مكتمل" }, { status: 400 });
}
