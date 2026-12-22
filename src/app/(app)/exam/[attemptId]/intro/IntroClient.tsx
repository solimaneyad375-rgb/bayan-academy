"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/ToastProvider";

function getOrCreateTabId(attemptId: string): string {
  const key = `bayan_tab_${attemptId}`;
  const existing = window.sessionStorage.getItem(key);
  if (existing) return existing;
  const fresh = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  window.sessionStorage.setItem(key, fresh);
  return fresh;
}

export function IntroClient({ attemptId }: { attemptId: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [checked, setChecked] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleStart() {
    if (!checked) return;
    setLoading(true);
    try {
      const tabId = getOrCreateTabId(attemptId);
      const res = await fetch("/api/exam/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          acknowledgeRules: true,
          tabId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "تعذر بدء الامتحان", "danger");
        return;
      }
      router.push(data.redirectTo || `/exam/${attemptId}`);
    } catch {
      toast("تعذر الاتصال بالخادم", "danger");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="mt-5">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 accent-[var(--brand)]"
        />
        <span className="type-body-s" style={{ color: "var(--ink)" }}>
          قرأت التعليمات وأعلم أن الامتحان يبدأ فورًا بعد الضغط على «ابدأ الامتحان» وأن الوقت يُحتسب تلقائيًا.
        </span>
      </label>

      <div className="mt-5">
        <Button
          variant="primary"
          fullWidth
          disabled={!checked || loading}
          onClick={handleStart}
        >
          {loading ? "جاري تشغيل الامتحان..." : "ابدأ الامتحان"}
        </Button>
      </div>
    </Card>
  );
}
