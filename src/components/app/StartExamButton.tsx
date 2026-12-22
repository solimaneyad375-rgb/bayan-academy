"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";

export function StartExamButton({
  examId,
  label = "ابدأ الامتحان",
  variant = "primary",
  fullWidth = false,
}: {
  examId: string;
  label?: string;
  variant?: "primary" | "secondary" | "gold";
  fullWidth?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleStart() {
    setLoading(true);
    try {
      const res = await fetch("/api/exam/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "تعذر تجهيز الامتحان", "danger");
        return;
      }
      router.push(data.redirectTo || `/exam/${data.attemptId}/intro`);
    } catch {
      toast("تعذر الاتصال بالخادم", "danger");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button variant={variant} fullWidth={fullWidth} onClick={handleStart} disabled={loading}>
      {loading ? "جاري التجهيز..." : label}
    </Button>
  );
}
