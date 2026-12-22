import React from "react";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { BuilderQuestion, ExamBuilderClient } from "./ExamBuilderClient";

export default async function AdminExamBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const exam = await db.exam.findUnique({
    where: { id },
    include: {
      questions: { orderBy: { orderIndex: "asc" } },
    },
  });

  if (!exam) {
    notFound();
  }

  const initialQuestions: BuilderQuestion[] = exam.questions.map((q) => {
    let options: Array<{ id: string; text: string }> = [];
    try {
      const parsed = JSON.parse(q.optionsJson);
      if (Array.isArray(parsed)) options = parsed;
    } catch {
      options = [];
    }
    let correctOptions: string[] = [];
    try {
      if (q.correctOptionsJson) {
        const parsed = JSON.parse(q.correctOptionsJson);
        if (Array.isArray(parsed)) correctOptions = parsed.map(String);
      }
    } catch {
      correctOptions = [];
    }
    return {
      id: q.id,
      orderIndex: q.orderIndex,
      type: q.type,
      prompt: q.prompt,
      options,
      correctOption: q.correctOption,
      correctOptions,
      points: q.points,
    };
  });

  return (
    <ExamBuilderClient
      exam={{
        id: exam.id,
        title: exam.title,
        description: exam.description,
        durationMinutes: exam.durationMinutes,
        passingScore: exam.passingScore,
        status: exam.status,
      }}
      initialQuestions={initialQuestions}
    />
  );
}
