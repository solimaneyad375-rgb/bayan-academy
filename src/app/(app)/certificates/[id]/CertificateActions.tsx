"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/Button";
import { CopyIcon, DownloadIcon, ImageIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";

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
      const res = await fetch(`/api/certificates/${certificateId}/${kind}`);
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `certificate-${serialNumber}.${kind}`;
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
