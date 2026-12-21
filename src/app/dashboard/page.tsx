"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Download, ArrowLeft, Clock, PlayCircle, AlertCircle } from "lucide-react";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { StudentHeader } from "@/components/layout/StudentHeader";
import { StudentBottomNav } from "@/components/layout/StudentBottomNav";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CertificateCard, CertificateData } from "@/components/certificate/CertificateCard";
import { useToast } from "@/components/ui/ToastProvider";
import { formatArabicDateTime, getFirstName, getInitials } from "@/lib/format";

interface DashboardPayload {
  settings: {
    academyName: string;
    academySubtitle: string;
    partnerName: string;
    verifyBaseUrl: string;
  };
  candidate: {
    id: string;
    fullName: string;
    email: string;
    whatsapp: string;
    fileNumber: string;
    batchName: string;
    status: "NEW" | "APPROVED" | "COMPLETED_EXAM" | "PASSED" | "FAILED" | "REJECTED";
  };
  exam: {
    id: string;
    title: string;
    shortTitle: string;
    batchLabel: string;
    durationMinutes: number;
    passingScore: number;
    questionCount: number;
  };
  latestAttempt: {
    id: string;
    status: "IN_PROGRESS" | "PENDING_GRADING" | "GRADED";
    submittedAt: string | null;
    timeSpentMinutes: number | null;
    totalScore: number;
    passed: boolean | null;
  } | null;
  certificate: CertificateData | null;
}

export default function StudentDashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const hiddenCertRef = useRef<HTMLDivElement | null>(null);

  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [startingExam, setStartingExam] = useState(false);
  const [exporting, setExporting] = useState<"pdf" | "png" | null>(null);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    if (sp.get("unauthorized") === "1") {
      showToast("ليس لديك صلاحية للوصول إلى الصفحة المطلوبة.", "error");
      window.history.replaceState({}, "", "/dashboard");
    }

    fetch("/api/student/dashboard")
      .then(async (res) => {
        if (res.status === 401 || res.status === 403) {
          router.replace("/login");
          return;
        }
        const json = await res.json();
        if (!res.ok) {
          router.replace("/login");
          return;
        }
        setData(json);
      })
      .finally(() => setLoading(false));
  }, [router, showToast]);

  const handleStartExam = async () => {
    if (!data) return;
    setStartingExam(true);
    try {
      const res = await fetch(`/api/exams/${data.exam.id}/start`, {
        method: "POST",
      });
      const json = await res.json();
      if (json.attemptId) {
        if (json.alreadySubmitted) {
          router.push(`/results/${json.attemptId}`);
        } else {
          router.push(`/exam/${json.attemptId}`);
        }
        return;
      }
      showToast(json.error || "تعذر بدء الامتحان.", "error");
    } catch {
      showToast("حدث خطأ أثناء فتح الامتحان.", "error");
    } finally {
      setStartingExam(false);
    }
  };

  const handleDownloadPng = async () => {
    if (!hiddenCertRef.current || !data?.certificate) return;
    setExporting("png");
    try {
      const dataUrl = await toPng(hiddenCertRef.current, {
        pixelRatio: 2.5,
        backgroundColor: "#FFFFFF",
      });
      const link = document.createElement("a");
      link.download = `bayan-certificate-${data.certificate.serialNumber}.png`;
      link.href = dataUrl;
      link.click();
      showToast("تم تحميل صورة الشهادة بنجاح.");
    } catch {
      showToast("تعذر إنشاء الصورة. يمكنك فتح صفحة الشهادة للطباعة.", "error");
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPdf = async () => {
    if (!hiddenCertRef.current || !data?.certificate) return;
    setExporting("pdf");
    try {
      const dataUrl = await toPng(hiddenCertRef.current, {
        pixelRatio: 2.5,
        backgroundColor: "#FFFFFF",
      });
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(dataUrl);
      const ratio = Math.min((pdfWidth - 20) / imgProps.width, (pdfHeight - 20) / imgProps.height);
      const w = imgProps.width * ratio;
      const h = imgProps.height * ratio;
      pdf.addImage(dataUrl, "PNG", (pdfWidth - w) / 2, (pdfHeight - h) / 2, w, h);
      pdf.save(`bayan-certificate-${data.certificate.serialNumber}.pdf`);
      showToast("تم تحميل ملف الشهادة PDF بمقاس A4.");
    } catch {
      showToast("تعذر إنشاء ملف PDF.", "error");
    } finally {
      setExporting(null);
    }
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#F5F1E5]">
        <StudentHeader rightLinkText="حسابي" rightLinkHref="/dashboard/account" />
        <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm text-[#767268]">
          جاري تحميل بيانات لوحة المتقدمة...
        </div>
      </div>
    );
  }

  const { candidate, exam, latestAttempt, certificate, settings } = data;
  const firstName = getFirstName(candidate.fullName);
  const initials = getInitials(candidate.fullName);

  const isGraded = latestAttempt?.status === "GRADED";
  const isPendingGrading = latestAttempt?.status === "PENDING_GRADING";
  const isInProgress = latestAttempt?.status === "IN_PROGRESS";

  const heroPillText = isGraded
    ? "تم التسليم"
    : isPendingGrading
      ? "بانتظار التصحيح"
      : isInProgress
        ? "قيد الأداء"
        : candidate.status === "APPROVED"
          ? "جاهز للأداء"
          : candidate.status === "REJECTED"
            ? "مرفوض"
            : "قيد المراجعة";

  return (
    <div className="min-h-screen bg-[#F5F1E5] pb-24 md:pb-12">
      <StudentHeader
        academyName={settings?.academyName}
        academySubtitle={settings?.academySubtitle}
        rightLinkText="حسابي"
        rightLinkHref="/dashboard/account"
        showNavPills
        activeTab="home"
        examHref={
          latestAttempt ? `/results/${latestAttempt.id}` : "/dashboard"
        }
        certificateHref={
          certificate
            ? `/certificate/${certificate.serialNumber}`
            : "/dashboard"
        }
      />

      <main className="mx-auto max-w-2xl space-y-5 px-4 pt-6 sm:px-6">
        {/* Greeting Row matching Screenshot 2 */}
        <div className="flex items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#E5DEC9] bg-white text-sm font-bold text-[#152E47] shadow-xs">
            {initials}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#152E47] sm:text-2xl">
              أهلًا بيك، {firstName}
            </h1>
            <p className="mt-0.5 text-xs text-[#767268] sm:text-[13px]">
              متقدمة في {candidate.batchName} · رقم الملف{" "}
              <span dir="ltr" className="inline-block font-medium text-[#152E47] tabular-nums">
                {candidate.fileNumber}
              </span>
            </p>
          </div>
        </div>

        {/* Primary Deep Navy Exam Card matching Screenshot 2 */}
        <section className="rounded-[20px] bg-[#173551] p-5 text-white shadow-[0_8px_28px_rgba(23,53,81,0.16)] sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-white/75">امتحانك الحالي</span>
            <span className="rounded-full border border-white/20 bg-white/12 px-3.5 py-1 text-xs font-semibold text-white">
              {heroPillText}
            </span>
          </div>

          <h2 className="mt-3 text-lg font-bold leading-snug text-white sm:text-xl">
            {exam.title}
          </h2>

          {latestAttempt?.submittedAt ? (
            <p className="mt-1.5 text-xs text-white/75">
              تم الأداء في {formatArabicDateTime(latestAttempt.submittedAt)}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-white/75">
              مدة الامتحان {exam.durationMinutes} دقيقة · {exam.questionCount} سؤالًا ·
              محاولة واحدة فقط
            </p>
          )}

          {/* Contextual Bottom Panel inside Navy Card */}
          {isGraded && latestAttempt ? (
            <div className="mt-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-[#304E6A]/70 p-4">
                  <div className="text-xs text-white/75">النتيجة</div>
                  <div className="mt-1.5 text-2xl font-bold text-white tabular-nums sm:text-[28px]">
                    {latestAttempt.totalScore}%
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-[#304E6A]/70 p-4">
                  <div className="text-xs text-white/75">الحالة</div>
                  <div
                    className={`mt-1.5 text-xl font-bold sm:text-2xl ${
                      latestAttempt.passed ? "text-[#E5C17B]" : "text-[#F4A6A6]"
                    }`}
                  >
                    {latestAttempt.passed ? "ناجحة" : "راسبة"}
                  </div>
                </div>
              </div>
              <Link
                href={`/results/${latestAttempt.id}`}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 py-2.5 text-xs font-semibold text-white transition hover:bg-white/18"
              >
                <span>عرض تفاصيل النتيجة</span>
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : isPendingGrading && latestAttempt ? (
            <div className="mt-5 rounded-2xl border border-white/15 bg-[#304E6A]/65 p-4 text-xs leading-relaxed text-white/90">
              <div className="flex items-center gap-2 font-bold text-[#F3D79B]">
                <Clock className="h-4 w-4" />
                <span>تم تسليم إجاباتك بنجاح</span>
              </div>
              <p className="mt-1">
                الأسئلة المقالية قيد المراجعة والتصحيح من لجنة الأكاديمية، وسيتم إعلان
                النتيجة فور الاعتماد.
              </p>
              <Link
                href={`/results/${latestAttempt.id}`}
                className="mt-3 inline-flex items-center gap-1 font-semibold text-white underline"
              >
                <span>متابعة حالة النتيجة</span>
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : candidate.status === "APPROVED" || isInProgress ? (
            <div className="mt-5">
              <button
                type="button"
                disabled={startingExam}
                onClick={handleStartExam}
                className="bayan-btn-gold flex w-full items-center justify-center gap-2 py-3.5 text-sm shadow-md"
              >
                <PlayCircle className="h-4 w-4" />
                <span>
                  {startingExam
                    ? "جاري تجهيز الامتحان..."
                    : isInProgress
                      ? "استكمال الامتحان الآن"
                      : "ابدئي الامتحان الآن"}
                </span>
              </button>
            </div>
          ) : candidate.status === "NEW" ? (
            <div className="mt-5 rounded-2xl border border-white/15 bg-[#304E6A]/65 p-4 text-xs leading-relaxed text-white/85">
              <div className="flex items-center gap-2 font-bold text-[#F3D79B]">
                <Clock className="h-4 w-4" />
                <span>طلبك قيد المراجعة</span>
              </div>
              <p className="mt-1">
                تراجع إدارة الأكاديمية بياناتك الآن. فور القبول سيتفعل زر بدء الامتحان هنا
                ويصلك رابط الدخول على الواتساب.
              </p>
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-[#F4A6A6]/30 bg-[#304E6A]/65 p-4 text-xs leading-relaxed text-[#FAD4D4]">
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="h-4 w-4" />
                <span>لم يتم قبول الطلب لهذه الدفعة</span>
              </div>
              <p className="mt-1 text-white/80">
                يمكنك التواصل مع فريق الدعم عبر الواتساب لمراجعة حالة الطلب.
              </p>
            </div>
          )}
        </section>

        {/* Certificate Section matching Screenshot 2 */}
        {certificate && (
          <section className="bayan-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-[#152E47]">شهادتك</h2>
              <StatusBadge label="جاهزة" tone="success" />
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[#767268]">
              شهادة إتمام معتمدة من الأكاديمية بالتعاون مع{" "}
              <span dir="ltr" className="inline-block font-medium text-[#152E47]">
                {certificate.partnerName}
              </span>
              ، باسمك ودرجتك.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={exporting !== null}
                onClick={handleDownloadPdf}
                className="bayan-btn-navy flex items-center justify-center gap-2 py-3 text-sm"
              >
                <Download className="h-4 w-4" />
                <span>{exporting === "pdf" ? "جاري التجهيز..." : "تحميل PDF"}</span>
              </button>
              <button
                type="button"
                disabled={exporting !== null}
                onClick={handleDownloadPng}
                className="bayan-btn-outline flex items-center justify-center gap-2 py-3 text-sm"
              >
                <Download className="h-4 w-4" />
                <span>{exporting === "png" ? "جاري التجهيز..." : "تحميل صورة"}</span>
              </button>
            </div>

            <div className="mt-4 text-center">
              <Link
                href={`/certificate/${certificate.serialNumber}`}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#152E47] hover:underline"
              >
                <span>عرض الشهادة كاملة</span>
                <ArrowLeft className="h-4 w-4" />
              </Link>
            </div>
          </section>
        )}

        {/* Exam Details Card matching Screenshot 2 */}
        <section className="bayan-card p-5 sm:p-6">
          <h2 className="mb-3 text-base font-bold text-[#152E47]">تفاصيل الامتحان</h2>
          <div className="divide-y divide-[#EFEAE0] text-sm">
            <div className="flex items-center justify-between py-3">
              <span className="text-[#767268]">المدة</span>
              <span className="font-bold text-[#152E47] tabular-nums">
                {exam.durationMinutes} دقيقة
              </span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-[#767268]">عدد الأسئلة</span>
              <span className="font-bold text-[#152E47] tabular-nums">
                {exam.questionCount} سؤالًا
              </span>
            </div>
            {latestAttempt?.timeSpentMinutes ? (
              <div className="flex items-center justify-between py-3">
                <span className="text-[#767268]">الوقت المستغرق</span>
                <span className="font-bold text-[#152E47] tabular-nums">
                  {latestAttempt.timeSpentMinutes} دقيقة
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between py-3">
              <span className="text-[#767268]">درجة النجاح</span>
              <span className="font-bold text-[#152E47] tabular-nums">
                {exam.passingScore} من 100
              </span>
            </div>
          </div>
        </section>

        {/* Bottom Verification Callout matching Screenshot 2 */}
        {certificate && (
          <Link
            href={`/verify/${certificate.serialNumber}`}
            className="flex items-center gap-3 rounded-2xl border border-[#E5DEC9] bg-[#FAF6EA] p-4 transition hover:border-[#BA9352]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2D5B9] bg-white text-[#152E47]">
              <Check className="h-4 w-4" />
            </span>
            <p className="text-xs leading-relaxed text-[#5F5A50]">
              شهادتك موثقة برقم{" "}
              <span dir="ltr" className="inline-block font-bold text-[#152E47] tabular-nums">
                {certificate.serialNumber}
              </span>
              . أي جهة تقدر تتأكد من صحتها من صفحة التحقق.
            </p>
          </Link>
        )}
      </main>

      {/* Offscreen Print-Ready Certificate for Direct PDF/PNG Export */}
      {certificate && (
        <div className="pointer-events-none fixed -left-[9999px] top-0 w-[820px]">
          <CertificateCard
            cardRef={hiddenCertRef}
            certificate={certificate}
            verifyBaseUrl={settings?.verifyBaseUrl}
          />
        </div>
      )}

      <StudentBottomNav
        activeTab="home"
        examHref={
          latestAttempt ? `/results/${latestAttempt.id}` : "/dashboard?tab=exam"
        }
        certificateHref={
          certificate
            ? `/certificate/${certificate.serialNumber}`
            : "/dashboard"
        }
      />
    </div>
  );
}
