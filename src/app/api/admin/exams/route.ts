import { NextResponse } from "next/server";
import { ExamStatus, QuestionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageExams, getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || !canManageExams(session.role)) {
    return NextResponse.json({ error: "غير مصرح بالوصول إلى إدارة الامتحانات." }, { status: 403 });
  }

  const exams = await prisma.exam.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      questions: {
        select: { type: true, points: true },
      },
      _count: {
        select: { candidates: true, attempts: true },
      },
    },
  });

  return NextResponse.json({
    exams: exams.map((e) => ({
      id: e.id,
      title: e.title,
      shortTitle: e.shortTitle,
      batchLabel: e.batchLabel,
      description: e.description,
      durationMinutes: e.durationMinutes,
      passingScore: e.passingScore,
      totalQuestionsLimit: e.totalQuestionsLimit,
      openFrom: e.openFrom,
      openUntil: e.openUntil,
      shuffleQuestions: e.shuffleQuestions,
      showResultImmediately: e.showResultImmediately,
      singleAttemptLocked: e.singleAttemptLocked,
      status: e.status,
      publishedAt: e.publishedAt,
      questionCount: e.questions.length,
      totalPoints: Number(e.questions.reduce((s, q) => s + q.points, 0).toFixed(1)),
      mcqCount: e.questions.filter((q) => q.type === QuestionType.MCQ).length,
      tfCount: e.questions.filter((q) => q.type === QuestionType.TRUE_FALSE).length,
      essayCount: e.questions.filter((q) => q.type === QuestionType.ESSAY).length,
      candidateCount: e._count.candidates,
      attemptCount: e._count.attempts,
    })),
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !canManageExams(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = await req.json();
  const title = String(body.title || "").trim();
  const shortTitle = String(body.shortTitle || title).trim();
  const batchLabel = String(body.batchLabel || "دفعة جديدة").trim();
  const durationMinutes = Math.max(5, Number(body.durationMinutes || 60));
  const passingScore = Math.max(1, Math.min(100, Number(body.passingScore || 60)));
  const totalQuestionsLimit = Math.max(1, Number(body.totalQuestionsLimit || 40));

  if (!title) {
    return NextResponse.json({ error: "عنوان الامتحان مطلوب" }, { status: 400 });
  }

  const exam = await prisma.exam.create({
    data: {
      title,
      shortTitle,
      batchLabel,
      description: String(body.description || ""),
      durationMinutes,
      passingScore,
      totalQuestionsLimit,
      shuffleQuestions: Boolean(body.shuffleQuestions ?? true),
      showResultImmediately: Boolean(body.showResultImmediately ?? false),
      singleAttemptLocked: true,
      status: ExamStatus.DRAFT,
    },
  });

  return NextResponse.json({ exam }, { status: 201 });
}
