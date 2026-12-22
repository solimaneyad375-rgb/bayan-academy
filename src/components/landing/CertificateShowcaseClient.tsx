"use client";

import React, { useState } from "react";
import { CertificateSheet } from "@/components/certificate/CertificateSheet";
import { Button } from "@/components/ui/Button";
import { DownloadIcon, ImageIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";

export function CertificateShowcaseClient({
  serialNumber,
  verificationCode,
}: {
  serialNumber: string;
  verificationCode: string;
}) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [downloading, setDownloading] = useState<"pdf" | "png" | null>(null);

  async function triggerRealDownload(kind: "pdf" | "png") {
    if (downloading) return;
    setDownloading(kind);
    const url = `/api/public/sample-certificate/${kind}`;
    const filename = `certificate-${serialNumber}.${kind}`;

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed");
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
    } catch {
      toast(
        kind === "pdf" ? "تعذر تنزيل ملف PDF، حاولي مجددًا" : "تعذر حفظ الصورة، حاولي مجددًا",
        "danger"
      );
    } finally {
      setDownloading(null);
    }
  }

  const sheetProps = {
    candidateName: "سارة عبد الرحمن محمد",
    examTitle: "امتحان تأهيل معلمات اللغة العربية — الدفعة الرابعة",
    scorePercentage: 92,
    issuedAt: "2026-12-21T12:00:00Z",
    directorName: "أ. منى الشريف",
    directorTitle: "مديرة الأكاديمية",
    partnerName: "المركز البريطاني للغات",
    serialNumber,
    verificationCode,
  };

  return (
    <div className="w-full">
      {/* Tappable on mobile to open full-size view */}
      <button
        type="button"
        onClick={() => setExpanded(true)}
        aria-label="عرض الشهادة بالحجم الكامل"
        className="block w-full cursor-pointer border-0 bg-transparent p-0 text-start md:cursor-default"
      >
        <CertificateSheet {...sheetProps} />
      </button>

      {/* Mobile full-size lightbox */}
      {expanded ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 md:hidden"
          style={{ backgroundColor: "var(--scrim)" }}
          onClick={() => setExpanded(false)}
        >
          <div className="w-full max-w-[680px]" onClick={(e) => e.stopPropagation()}>
            <CertificateSheet {...sheetProps} />
            <div className="mt-3">
              <Button variant="secondary" fullWidth onClick={() => setExpanded(false)}>
                إغلاق المعاينة
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Two side-by-side real download buttons */}
      <div className="mx-auto mt-6 grid max-w-[460px] grid-cols-2 gap-3">
        <Button
          variant="primary"
          fullWidth
          disabled={downloading !== null}
          onClick={() => triggerRealDownload("pdf")}
        >
          <DownloadIcon size={18} />
          <span>{downloading === "pdf" ? "جاري التحضير..." : "تنزيل PDF"}</span>
        </Button>

        <Button
          variant="secondary"
          fullWidth
          disabled={downloading !== null}
          onClick={() => triggerRealDownload("png")}
        >
          <ImageIcon size={18} />
          <span>{downloading === "png" ? "جاري التحضير..." : "حفظ صورة"}</span>
        </Button>
      </div>
    </div>
  );
}
