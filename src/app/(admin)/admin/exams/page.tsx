import React from "react";
import { ExamStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { formatPassMark } from "@/lib/score-format";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { Empty } from "@/components/ui/Empty";
import { ExamIcon } from "@/components/ui/Icons";
import { CreateExamClient, DuplicateExamButton } from "./ExamsListClient";

export default async function AdminExamsPage() {
  const exams = await db.exam.findMany({
    include: {
      _count: { select: { questions: true, attempts: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="type-d2 m-0" style={{ color: "var(--ink)" }}>
            الامتحانات
          </h1>
          <p className="type-body-s m-0 mt-1" style={{ color: "var(--muted)" }}>
            بناء وتعديل ونشر ونسخ امتحانات الأكاديمية.
          </p>
        </div>

        <CreateExamClient />
      </div>

      {exams.length === 0 ? (
        <Empty
          icon={<ExamIcon size={28} />}
          title="لا توجد امتحانات بعد"
          description="أنشئي أول امتحان وأضيفي أسئلته ثم انشريه."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {exams.map((exam) => {
            const isPublished = exam.status === ExamStatus.PUBLISHED;
            return (
              <Card
                key={exam.id}
                title={exam.title}
                body={`${exam._count.questions} سؤالًا · ${exam.durationMinutes} دقيقة · درجة النجاح ${formatPassMark({
                  examId: exam.id,
                  passingScore: exam.passingScore,
                  totalQuestions: exam._count.questions,
                })}`}
                footer={
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Chip tone={isPublished ? "ok" : "warn"}>
                        {isPublished ? "منشور" : "مسودة"}
                      </Chip>
                      <span className="type-micro tabular-nums" style={{ color: "var(--muted)" }}>
                        {exam._count.attempts} محاولة
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <DuplicateExamButton examId={exam.id} />
                      <Button
                        variant="primary"
                        href={`/admin/exams/${exam.id}`}
                        className="h-[42px] px-4 text-[13px]"
                      >
                        بناء الامتحان
                      </Button>
                    </div>
                  </div>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
