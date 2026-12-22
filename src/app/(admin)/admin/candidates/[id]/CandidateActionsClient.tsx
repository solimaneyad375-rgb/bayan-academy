"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";

export function CandidateActionsClient({
  candidateId,
  examId,
  attemptId,
  passed,
  hasCertificate,
  retakeAllowed,
}: {
  candidateId: string;
  examId: string;
  attemptId: string;
  passed: boolean | null;
  hasCertificate: boolean;
  retakeAllowed: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  async function handleRetake() {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/candidates/${candidateId}/retake`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "تعذر فتح إعادة المحاولة", "danger");
        return;
      }
      toast("تم فتح إعادة المحاولة للمتقدمة");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleCertificate(reissue: boolean) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/certificates/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, reissue }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || "تعذر إصدار الشهادة", "danger");
        return;
      }
      toast(reissue ? "تمت إعادة إصدار الشهادة بنسخة جديدة" : "تم إصدار الشهادة بنجاح");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {!retakeAllowed ? (
        <Button variant="secondary" disabled={busy} onClick={handleRetake} className="h-[42px] px-4 text-[13px]">
          فتح محاولة بديلة
        </Button>
      ) : null}

      {passed === true ? (
        <Button
          variant={hasCertificate ? "secondary" : "gold"}
          disabled={busy}
          onClick={() => handleCertificate(hasCertificate)}
          className="h-[42px] px-4 text-[13px]"
        >
          {hasCertificate ? "إعادة إصدارها" : "إصدار الشهادة"}
        </Button>
      ) : null}
    </div>
  );
}
