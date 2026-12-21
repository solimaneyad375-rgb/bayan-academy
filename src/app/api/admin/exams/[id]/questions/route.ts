import { NextResponse } from "next/server";
import { QuestionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageExams, getSession } from "@/lib/auth";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !canManageExams(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id: examId } = await context.params;
  const body = await req.json();

  const maxOrder = await prisma.question.aggregate({
    where: { examId },
    _max: { orderIndex: true },
  });
  const nextOrder = (maxOrder._max.orderIndex ?? 0) + 1;

  // Pull from Question Bank if bankQuestionId is provided
  if (body.bankQuestionId) {
    const bankQ = await prisma.bankQuestion.findUnique({
      where: { id: String(body.bankQuestionId) },
    });
    if (!bankQ) {
      return NextResponse.json({ error: "السؤال غير موجود في بنك الأسئلة" }, { status: 404 });
    }

    const question = await prisma.question.create({
      data: {
        examId,
        orderIndex: nextOrder,
        type: bankQ.type,
        prompt: bankQ.prompt,
        optionsJson: bankQ.optionsJson,
        correctOption: bankQ.correctOption,
        points: bankQ.points,
        category: bankQ.category,
      },
    });
    return NextResponse.json({ question }, { status: 201 });
  }

  const type = (body.type as QuestionType) || QuestionType.MCQ;
  const prompt = String(body.prompt || "").trim();
  const points = Math.max(0.5, Number(body.points || (type === QuestionType.ESSAY ? 5 : type === QuestionType.TRUE_FALSE ? 1 : 2.5)));
  const category = String(body.category || "طرق التدريس").trim();
  const saveToBank = Boolean(body.saveToBank);

  if (!prompt) {
    return NextResponse.json({ error: "نص السؤال مطلوب" }, { status: 400 });
  }

  let optionsJson = "[]";
  let correctOption: string | null = null;

  if (type === QuestionType.MCQ) {
    const options = Array.isArray(body.options) ? body.options : [];
    if (options.length < 2) {
      return NextResponse.json({ error: "يرجى إدخال خيارين على الأقل." }, { status: 400 });
    }
    optionsJson = JSON.stringify(options);
    correctOption = String(body.correctOption || options[0].id);
  } else if (type === QuestionType.TRUE_FALSE) {
    optionsJson = JSON.stringify([
      { id: "صح", text: "صح" },
      { id: "خطأ", text: "خطأ" },
    ]);
    correctOption = body.correctOption === "خطأ" ? "خطأ" : "صح";
  }

  const question = await prisma.question.create({
    data: {
      examId,
      orderIndex: nextOrder,
      type,
      prompt,
      optionsJson,
      correctOption,
      points,
      category,
    },
  });

  if (saveToBank) {
    await prisma.bankQuestion.create({
      data: {
        type,
        prompt,
        optionsJson,
        correctOption,
        points,
        category,
      },
    });
  }

  return NextResponse.json({ question }, { status: 201 });
}
