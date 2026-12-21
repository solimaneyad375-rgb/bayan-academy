import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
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

  try {
    const { id: examId } = await context.params;
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "يرجى اختيار ملف Excel أو CSV" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

    const maxOrder = await prisma.question.aggregate({
      where: { examId },
      _max: { orderIndex: true },
    });
    let nextOrder = (maxOrder._max.orderIndex ?? 0) + 1;
    let importedCount = 0;

    for (const row of rows) {
      const prompt = String(row["السؤال"] ?? row["prompt"] ?? row["question"] ?? "").trim();
      if (!prompt) continue;

      const rawType = String(row["النوع"] ?? row["type"] ?? "MCQ").trim().toUpperCase();
      const type: QuestionType =
        rawType.includes("ESSAY") || rawType.includes("مقال")
          ? QuestionType.ESSAY
          : rawType.includes("TRUE") || rawType.includes("صح")
            ? QuestionType.TRUE_FALSE
            : QuestionType.MCQ;

      const points = Number(row["الدرجة"] ?? row["points"] ?? (type === QuestionType.ESSAY ? 5 : type === QuestionType.TRUE_FALSE ? 1 : 2.5));
      const category = String(row["التصنيف"] ?? row["category"] ?? "طرق التدريس").trim();

      let optionsJson = "[]";
      let correctOption: string | null = null;

      if (type === QuestionType.MCQ) {
        const optA = String(row["أ"] ?? row["A"] ?? row["خيار أ"] ?? "الخيار الأول").trim();
        const optB = String(row["ب"] ?? row["B"] ?? row["خيار ب"] ?? "الخيار الثاني").trim();
        const optC = String(row["ج"] ?? row["C"] ?? row["خيار ج"] ?? "الخيار الثالث").trim();
        const optD = String(row["د"] ?? row["D"] ?? row["خيار د"] ?? "الخيار الرابع").trim();
        optionsJson = JSON.stringify([
          { id: "أ", text: optA },
          { id: "ب", text: optB },
          { id: "ج", text: optC },
          { id: "د", text: optD },
        ]);
        correctOption = String(row["الإجابة"] ?? row["correct"] ?? "أ").trim();
      } else if (type === QuestionType.TRUE_FALSE) {
        optionsJson = JSON.stringify([
          { id: "صح", text: "صح" },
          { id: "خطأ", text: "خطأ" },
        ]);
        const ans = String(row["الإجابة"] ?? row["correct"] ?? "صح").trim();
        correctOption = ans === "خطأ" || ans.toLowerCase() === "false" ? "خطأ" : "صح";
      }

      await prisma.question.create({
        data: {
          examId,
          orderIndex: nextOrder++,
          type,
          prompt,
          optionsJson,
          correctOption,
          points: Number.isFinite(points) && points > 0 ? points : 2.5,
          category,
        },
      });
      importedCount++;
    }

    return NextResponse.json({
      message: `تم استيراد ${importedCount} سؤالًا بنجاح.`,
      importedCount,
    });
  } catch (err) {
    console.error("Question import error:", err);
    return NextResponse.json({ error: "تعذر استيراد ملف الأسئلة." }, { status: 500 });
  }
}
