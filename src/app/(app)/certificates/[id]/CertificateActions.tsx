"use client";

import React from "react";
import { Button } from "@/components/ui/Button";
import { CopyIcon, DownloadIcon, ImageIcon } from "@/components/ui/Icons";
import { useToast } from "@/components/ui/ToastProvider";

export function CertificateActions({
  certificateId,
  verificationUrl,
}: {
  certificateId: string;
  verificationUrl: string;
}) {
  const { toast } = useToast();

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(verificationUrl);
      toast("تم نسخ رابط التحقق بنجاح");
    } catch {
      toast("تعذر نسخ الرابط، يمكنك نسخه يدويًا", "warn");
    }
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Button variant="primary" fullWidth href={`/api/certificates/${certificateId}/pdf`}>
        <DownloadIcon size={18} />
        <span>تنزيل PDF</span>
      </Button>
      <Button variant="secondary" fullWidth href={`/api/certificates/${certificateId}/png`}>
        <ImageIcon size={18} />
        <span>حفظ صورة</span>
      </Button>
      <Button variant="gold" fullWidth onClick={handleCopyLink}>
        <CopyIcon size={18} />
        <span>نسخ رابط التحقق</span>
      </Button>
    </div>
  );
}
