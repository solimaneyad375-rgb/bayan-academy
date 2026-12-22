"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { useToast } from "@/components/ui/ToastProvider";

export interface EssayToGrade {
  questionId: string;
  prompt: string;
  maxPoints: number;
  essayText: string;
  pointsAwarded: number | null;
}

export function ResultsGradingClient({
  attemptId,
  candidateName,
  essays,
}: {
  attemptId: string;
  candidateName: string;
  essays: EssayToGrade[];
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [scores, setScores] = useState<Record<string, string>>(
    Object.fromEntries(essays.map((e) => [e.questionId, String(e.pointsAwarded ?? "")]))
  );
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = essays.map((item) => ({
        questionId: item.questionId,
        pointsAwarded: Math.min(
          item.maxPoints,
          Math.max(0, Number(scores[item.questionId]) || 0)
        ),
      }));

      const res = await fetch(`/api/admin/results/${attemptId}/grade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scores: payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "تعذر حفظ التصحيح", "danger");
        return;
      }
      toast("تم اعتماد الدرجة وإصدار الشهادة عند النجاح");
      setOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button
        variant="gold"
        onClick={() => setOpen(true)}
        className="h-[38px] px-3 text-[12px]"
      >
        تصحيح المقالي
      </Button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "var(--scrim)" }}
          onClick={() => !saving && setOpen(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-[600px] overflow-y-auto p-5"
            style={{
              backgroundColor: "var(--surface)",
              borderRadius: "14px",
              boxShadow: "var(--shadow-2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="type-t1 m-0" style={{ color: "var(--ink)" }}>
              تصحيح المقالي — {candidateName}
            </h2>

            <form onSubmit={handleSave} className="mt-4 flex flex-col gap-4">
              {essays.map((item, idx) => (
                <div
                  key={item.questionId}
                  className="p-4"
                  style={{
                    backgroundColor: "var(--surface-2)",
                    borderRadius: "14px",
                  }}
                >
                  <div className="type-label" style={{ color: "var(--accent-text)" }}>
                    سؤال مقالي {idx + 1} (من {item.maxPoints} درجة)
                  </div>
                  <p className="type-body-s mt-1 font-semibold" style={{ color: "var(--ink)" }}>
                    {item.prompt}
                  </p>
                  <p
                    className="type-body-s mt-2 p-3"
                    style={{
                      backgroundColor: "var(--surface)",
                      borderRadius: "14px",
                      color: "var(--ink-2)",
                    }}
                  >
                    {item.essayText || "لم تُكتب إجابة."}
                  </p>
                  <div className="mt-3 max-w-[180px]">
                    <Field
                      id={`score-${item.questionId}`}
                      type="number"
                      step="0.5"
                      min="0"
                      max={item.maxPoints}
                      label="الدرجة المستحقة"
                      value={scores[item.questionId] || ""}
                      onChange={(e) =>
                        setScores((prev) => ({
                          ...prev,
                          [item.questionId]: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>
              ))}

              <div className="flex gap-3">
                <Button type="submit" variant="primary" fullWidth disabled={saving}>
                  {saving ? "جاري الحفظ..." : "اعتماد النتيجة"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  disabled={saving}
                  onClick={() => setOpen(false)}
                >
                  إغلاق
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
