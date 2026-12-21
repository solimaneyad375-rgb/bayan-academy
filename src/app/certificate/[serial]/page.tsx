"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Download, Share2, Diamond } from "lucide-react";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { StudentHeader } from "@/components/layout/StudentHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CertificateCard, CertificateData } from "@/components/certificate/CertificateCard";
import { useToast } from "@/components/ui/ToastProvider";

export default function CertificatePage() {
  const params = useParams<{ serial: string }>();
  const { showToast } = useToast();
  const certRef = useRef<HTMLDivElement | null>(null);

  const [certificate, setCertificate] = useState<CertificateData | null>(null);
  const [verifyBaseUrl, setVerifyBaseUrl] = useState("verify.bayan-academy.com");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<"pdf" | "png" | null>(null);

  useEffect(() => {
    if (!params?.serial) return;
    fetch(`/api/certificates/${encodeURIComponent(params.serial)}`)
      .then(async (res) => {
        if (!res.ok) return;
        const json = await res.json();
        setCertificate(json.certificate);
        if (json.settings?.verifyBaseUrl) {
          setVerifyBaseUrl(json.settings.verifyBaseUrl);
        }
      })
      .finally(() => setLoading(false));
  }, [params]);

  const handleDownloadPng = async () => {
    if (!certRef.current || !certificate) return;
    setExporting("png");
    try {
      const dataUrl = await toPng(certRef.current, {
        pixelRatio: 3,
        backgroundColor: "#FFFFFF",
      });
      const link = document.createElement("a");
      link.download = `bayan-certificate-${certificate.serialNumber}.png`;
      link.href = dataUrl;
      link.click();
      showToast("تم تحميل صورة الشهادة بصيغة PNG.");
    } catch {
      showToast("تعذر تصدير الصورة حاليًا.", "error");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!certRef.current || !certificate) return;
    setExporting("pdf");
    try {
      const dataUrl = await toPng(certRef.current, {
        pixelRatio: 3,
        backgroundColor: "#FFFFFF",
      });
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(dataUrl);
      const ratio = Math.min((pdfW - 18) / imgProps.width, (pdfH - 18) / imgProps.height);
      const w = imgProps.width * ratio;
      const h = imgProps.height * ratio;
      pdf.addImage(dataUrl, "PNG", (pdfW - w) / 2, (pdfH - h) / 2, w, h);
      pdf.save(`bayan-certificate-${certificate.serialNumber}.pdf`);
      showToast("تم تحميل نسخة PDF جاهزة للطباعة بمقاس A4.");
    } catch {
      showToast("تعذر إنشاء ملف PDF.", "error");
    } finally {
      setExporting(null);
    }
  };

  const handleShare = async () => {
    if (!certificate) return;
    const shareUrl = `${window.location.origin}/verify/${certificate.serialNumber}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `شهادة إتمام – ${certificate.candidateName}`,
          text: `شهادة معتمدة من أكاديمية بيان برقم ${certificate.serialNumber}`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    showToast("تم نسخ رابط التحقق الرسمي للشهادة.");
  };

  return (
    <div className="min-h-screen bg-[#F5F1E5] pb-12">
      <StudentHeader rightLinkText="شهادتي" rightLinkHref="/dashboard" />

      <main className="mx-auto max-w-2xl px-4 pt-6 sm:px-6">
        {loading ? (
          <div className="bayan-card p-10 text-center text-sm text-[#767268]">
            جاري تحميل الشهادة...
          </div>
        ) : !certificate ? (
          <div className="bayan-card p-10 text-center">
            <h1 className="text-lg font-bold text-[#152E47]">الشهادة غير موجودة</h1>
            <p className="mt-2 text-sm text-[#767268]">
              تأكدي من رقم الشهادة أو عودي إلى لوحة المتقدمة.
            </p>
            <Link
              href="/dashboard"
              className="bayan-btn-navy mt-5 inline-block px-6 py-2.5 text-sm"
            >
              العودة للوحة المتقدمة
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Title Row matching Screenshot 5 */}
            <div className="no-print flex items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-[#152E47] sm:text-2xl">
                  شهادة الإتمام
                </h1>
                <p className="mt-0.5 text-xs text-[#767268]">
                  معتمدة · رقم{" "}
                  <span dir="ltr" className="inline-block font-semibold text-[#152E47] tabular-nums">
                    {certificate.serialNumber}
                  </span>
                </p>
              </div>
              <StatusBadge
                label={certificate.status === "REVOKED" ? "ملغاة" : "جاهزة"}
                tone={certificate.status === "REVOKED" ? "danger" : "success"}
              />
            </div>

            {/* Official Certificate Preview Card */}
            <CertificateCard
              cardRef={certRef}
              certificate={certificate}
              verifyBaseUrl={verifyBaseUrl}
            />

            {/* Download & Share Buttons matching Screenshot 5 */}
            <div className="no-print space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={handleDownloadPdf}
                  className="bayan-btn-navy flex items-center justify-center gap-2 py-3.5 text-sm"
                >
                  <Download className="h-4 w-4" />
                  <span>{exporting === "pdf" ? "جاري التحميل..." : "تحميل PDF"}</span>
                </button>
                <button
                  type="button"
                  disabled={exporting !== null}
                  onClick={handleDownloadPng}
                  className="bayan-btn-outline flex items-center justify-center gap-2 py-3.5 text-sm"
                >
                  <Download className="h-4 w-4" />
                  <span>{exporting === "png" ? "جاري التحميل..." : "تحميل صورة PNG"}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleShare}
                className="bayan-btn-outline flex w-full items-center justify-center gap-2 py-3.5 text-sm"
              >
                <Share2 className="h-4 w-4" />
                <span>مشاركة الشهادة</span>
              </button>

              {/* Bottom Info Card */}
              <div className="bayan-card flex items-start gap-3 p-4 text-xs leading-relaxed text-[#6E695E]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#E6E0D2] bg-[#FCFCF4] text-[#152E47]">
                  <Diamond className="h-3.5 w-3.5 fill-current" />
                </span>
                <span>
                  نسخة PDF جاهزة للطباعة بمقاس A4، ونسخة صورة مناسبة للمشاركة على
                  لينكدإن والواتساب.
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
