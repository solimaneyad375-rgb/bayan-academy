import { NextResponse } from "next/server";
import crypto from "crypto";
import { CandidateStatus, ExamStatus, StudiedTafl, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageCandidates, getSession, hashPassword } from "@/lib/auth";
import { generateNextFileNumber } from "@/lib/scoring";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session || !canManageCandidates(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get("status") || "ALL";
  const search = (searchParams.get("search") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 9)));

  const whereSearch = search
    ? {
        OR: [
          { fileNumber: { contains: search } },
          { whatsapp: { contains: search } },
          { user: { fullName: { contains: search } } },
          { user: { email: { contains: search } } },
        ],
      }
    : {};

  const whereStatus =
    statusParam !== "ALL" && Object.values(CandidateStatus).includes(statusParam as CandidateStatus)
      ? { status: statusParam as CandidateStatus }
      : {};

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    totalAll,
    newCount,
    approvedCount,
    completedCount,
    passedCount,
    failedCount,
    rejectedCount,
    weeklyNewCount,
    issuedCertsCount,
    filteredTotal,
    candidates,
    exams,
  ] = await Promise.all([
    prisma.candidateProfile.count(),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.NEW } }),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.APPROVED } }),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.COMPLETED_EXAM } }),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.PASSED } }),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.FAILED } }),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.REJECTED } }),
    prisma.candidateProfile.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.certificate.count({ where: { status: "ISSUED" } }),
    prisma.candidateProfile.count({ where: { ...whereSearch, ...whereStatus } }),
    prisma.candidateProfile.findMany({
      where: { ...whereSearch, ...whereStatus },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        exam: { select: { id: true, shortTitle: true, batchLabel: true } },
        attempts: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { id: true, totalScore: true, status: true, passed: true },
        },
        certificates: {
          where: { status: "ISSUED" },
          take: 1,
          select: { serialNumber: true },
        },
      },
    }),
    prisma.exam.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, shortTitle: true, batchLabel: true, status: true },
    }),
  ]);

  const tookExamTotal = completedCount + passedCount + failedCount;
  const acceptedTotal = approvedCount + tookExamTotal;
  const passRate =
    passedCount + failedCount > 0
      ? Math.round((passedCount / (passedCount + failedCount)) * 100)
      : 0;

  return NextResponse.json({
    kpis: {
      totalAll,
      weeklyNewCount,
      acceptedTotal,
      waitingExamCount: approvedCount,
      tookExamTotal,
      tookExamRatio: acceptedTotal > 0 ? Math.round((tookExamTotal / acceptedTotal) * 100) : 0,
      passedCount,
      passRate,
      issuedCertsCount,
      readyToIssueCount: Math.max(0, passedCount - issuedCertsCount),
    },
    counts: {
      ALL: totalAll,
      NEW: newCount,
      APPROVED: approvedCount,
      COMPLETED_EXAM: tookExamTotal,
      PASSED: passedCount,
      FAILED: failedCount,
      REJECTED: rejectedCount,
    },
    pagination: {
      page,
      limit,
      total: filteredTotal,
      totalPages: Math.max(1, Math.ceil(filteredTotal / limit)),
    },
    candidates: candidates.map((c) => ({
      id: c.id,
      userId: c.user.id,
      fullName: c.user.fullName,
      email: c.user.email,
      whatsapp: c.whatsapp,
      fileNumber: c.fileNumber,
      batchName: c.batchName,
      qualification: c.qualification,
      countryCity: c.countryCity,
      studiedTaflCourse: c.studiedTaflCourse,
      status: c.status,
      accessToken: c.accessToken,
      createdAt: c.createdAt,
      latestAttempt: c.attempts[0] ?? null,
      certificateSerial: c.certificates[0]?.serialNumber ?? null,
      examId: c.examId,
    })),
    exams,
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !canManageCandidates(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const whatsapp = String(body.whatsapp || "").trim();
    const qualification = String(body.qualification || "ليسانس لغة عربية").trim();
    const countryCity = String(body.countryCity || "مصر – القاهرة").trim();
    const studiedTaflCourse = (body.studiedTaflCourse as StudiedTafl) || StudiedTafl.YES;
    const status = (body.status as CandidateStatus) || CandidateStatus.APPROVED;
    const password =
      String(body.password || "").trim() || crypto.randomBytes(12).toString("base64url");
    const examId = String(body.examId || "");

    if (!fullName || !email || !whatsapp) {
      return NextResponse.json(
        { error: "الاسم والبريد الإلكتروني ورقم الواتساب حقول مطلوبة." },
        { status: 400 }
      );
    }

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      return NextResponse.json({ error: "البريد الإلكتروني مسجل مسبقًا." }, { status: 409 });
    }

    const targetExam =
      (examId ? await prisma.exam.findUnique({ where: { id: examId } }) : null) ??
      (await prisma.exam.findFirst({ where: { status: ExamStatus.PUBLISHED } })) ??
      (await prisma.exam.findFirst());

    if (!targetExam) {
      return NextResponse.json({ error: "لا يوجد امتحان متاح للربط." }, { status: 400 });
    }

    const fileNumber = await generateNextFileNumber();
    const passwordHash = await hashPassword(password);
    const accessToken = crypto.randomBytes(16).toString("hex");

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          fullName,
          email,
          phone: whatsapp,
          passwordHash,
          role: UserRole.CANDIDATE,
          isActive: true,
        },
      });

      const profile = await tx.candidateProfile.create({
        data: {
          userId: user.id,
          examId: targetExam.id,
          fileNumber,
          batchName: targetExam.batchLabel,
          whatsapp,
          qualification,
          countryCity,
          studiedTaflCourse,
          pledgeAccepted: true,
          status,
          accessToken,
          approvedAt: status === CandidateStatus.APPROVED ? new Date() : null,
        },
      });

      return { user, profile };
    });

    return NextResponse.json({ candidate: created.profile, user: created.user }, { status: 201 });
  } catch (err) {
    console.error("Create candidate error:", err);
    return NextResponse.json({ error: "تعذر إضافة المتقدمة." }, { status: 500 });
  }
}
