import { NextResponse } from "next/server";
import { CandidateStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageCandidates, getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "يجب تسجيل الدخول أولًا." }, { status: 401 });
  }
  if (!canManageCandidates(session.role)) {
    return NextResponse.json(
      { error: "غير مصرح لك بالوصول إلى لوحة منسقة القبول." },
      { status: 403 }
    );
  }

  const [
    totalCandidates,
    newCount,
    approvedCount,
    completedCount,
    rejectedCount,
    newQueue,
    approvedList,
  ] = await Promise.all([
    prisma.candidateProfile.count(),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.NEW } }),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.APPROVED } }),
    prisma.candidateProfile.count({
      where: {
        status: {
          in: [
            CandidateStatus.COMPLETED_EXAM,
            CandidateStatus.PASSED,
            CandidateStatus.FAILED,
          ],
        },
      },
    }),
    prisma.candidateProfile.count({ where: { status: CandidateStatus.REJECTED } }),
    prisma.candidateProfile.findMany({
      where: { status: CandidateStatus.NEW },
      orderBy: { createdAt: "asc" },
      take: 10,
      include: {
        user: { select: { fullName: true, email: true } },
      },
    }),
    prisma.candidateProfile.findMany({
      where: { status: CandidateStatus.APPROVED },
      orderBy: { approvedAt: "desc" },
      take: 8,
      include: {
        user: { select: { fullName: true, email: true } },
      },
    }),
  ]);

  return NextResponse.json({
    stats: {
      totalCandidates,
      newCount,
      approvedCount,
      completedCount,
      rejectedCount,
    },
    newQueue: newQueue.map((c) => ({
      id: c.id,
      fullName: c.user.fullName,
      email: c.user.email,
      whatsapp: c.whatsapp,
      fileNumber: c.fileNumber,
      qualification: c.qualification,
      countryCity: c.countryCity,
      accessToken: c.accessToken,
      createdAt: c.createdAt,
    })),
    approvedList: approvedList.map((c) => ({
      id: c.id,
      fullName: c.user.fullName,
      email: c.user.email,
      whatsapp: c.whatsapp,
      fileNumber: c.fileNumber,
      accessToken: c.accessToken,
      approvedAt: c.approvedAt,
    })),
  });
}
