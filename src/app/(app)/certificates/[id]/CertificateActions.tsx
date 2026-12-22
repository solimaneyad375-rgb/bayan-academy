"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { CopyIcon, DownloadIcon, ImageIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";
import { downloadBlobFile } from "@/lib/download";

export function CertificateActions({
  certificateId,
  serialNumber,
  verificationUrl,
}: {
  certificateId: string;
  serialNumber: string;
  verificationUrl: string;
}) {
  const { toast } = useToast();
  const [downloading, setDownloading] = useState<"pdf" | "png" | null>(null);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(verificationUrl);
      toast("تم نسخ رابط التحقق بنجاح");
    } catch {
      toast("تعذر نسخ الرابط، يمكنك نسخه يدويًا", "warn");
    }
  }

  async function handleDownload(kind: "pdf" | "png") {
    if (downloading) return;
    setDownloading(kind);
    try {
      await downloadBlobFile(
        `/api/certificates/${certificateId}/${kind}`,
        `certificate-${serialNumber}.${kind}`
      );
    } catch {
      toast(
        kind === "pdf" ? "تعذر تنزيل ملف PDF، حاولي مجددًا" : "تعذر حفظ الصورة، حاولي مجددًا",
        "danger"
      );
    } finally {
      setDownloading(null);
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Button
        variant="primary"
        fullWidth
        disabled={downloading !== null}
        onClick={() => handleDownload("pdf")}
      >
        <DownloadIcon size={18} />
        <span>{downloading === "pdf" ? "جاري التحضير..." : "تنزيل PDF"}</span>
      </Button>
      <Button
        variant="secondary"
        fullWidth
        disabled={downloading !== null}
        onClick={() => handleDownload("png")}
      >
        <ImageIcon size={18} />
        <span>{downloading === "png" ? "جاري التحضير..." : "حفظ صورة"}</span>
      </Button>
      <Button variant="gold" fullWidth onClick={handleCopyLink}>
        <CopyIcon size={18} />
        <span>نسخ رابط التحقق</span>
      </Button>
    </div>
  );
}
