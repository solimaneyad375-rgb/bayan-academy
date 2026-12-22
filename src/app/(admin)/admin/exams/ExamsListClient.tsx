"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Card } from "@/components/ui/Card";
import { PlusIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";

export function CreateExamClient() {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("60");
  const [passingScore, setPassingScore] = useState("60");
  const [saving, setSaving] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          durationMinutes: Number(durationMinutes) || 60,
          passingScore: Number(passingScore) || 60,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "تعذر إنشاء الامتحان", "danger");
        return;
      }
      toast("تم إنشاء الامتحان");
      router.push(`/admin/exams/${data.id}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <Button variant="primary" onClick={() => setOpen((o) => !o)}>
        <PlusIcon size={18} />
        <span>امتحان جديد</span>
      </Button>

      {open ? (
        <Card className="mt-4" title="إنشاء امتحان جديد">
          <form onSubmit={handleCreate} className="mt-3 flex flex-col gap-3">
            <Field
              id="examTitle"
              label="عنوان الامتحان"
              placeholder="امتحان تأهيل معلمات اللغة العربية — الدفعة الخامسة"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Field
                id="examDuration"
                type="number"
                label="المدة (دقيقة)"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                required
              />
              <Field
                id="examPassing"
                type="number"
                label="درجة النجاح (%)"
                value={passingScore}
                onChange={(e) => setPassingScore(e.target.value)}
                required
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? "جاري الحفظ..." : "إنشاء الامتحان"}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                إلغاء
              </Button>
            </div>
          </form>
        </Card>
      ) : null}
    </div>
  );
}

export function DuplicateExamButton({ examId }: { examId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleDuplicate() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "نسخة",
          duplicateFromId: examId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "تعذر نسخ الامتحان", "danger");
        return;
      }
      toast("تم إنشاء نسخة مسودة من الامتحان");
      router.push(`/admin/exams/${data.id}`);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant="secondary"
      disabled={loading}
      onClick={handleDuplicate}
      className="h-[42px] px-4 text-[13px]"
    >
      {loading ? "جاري النسخ..." : "نسخ الامتحان"}
    </Button>
  );
}
