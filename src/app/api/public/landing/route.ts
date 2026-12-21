import { NextResponse } from "next/server";
import { ExamStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const [settings, activeExam] = await Promise.all([
    prisma.academySettings.findUnique({ where: { id: "default" } }),
    prisma.exam.findFirst({
      where: { status: ExamStatus.PUBLISHED },
      orderBy: { publishedAt: "desc" },
      include: {
        _count: {
          select: { questions: true },
        },
      },
    }),
  ]);

  return NextResponse.json({
    settings,
    activeExam: activeExam
      ? {
          id: activeExam.id,
          title: activeExam.title,
          shortTitle: activeExam.shortTitle,
          batchLabel: activeExam.batchLabel,
          description: activeExam.description,
          durationMinutes: activeExam.durationMinutes,
          passingScore: activeExam.passingScore,
          questionCount: activeExam._count.questions || activeExam.totalQuestionsLimit,
          singleAttemptLocked: activeExam.singleAttemptLocked,
        }
      : null,
  });
}
