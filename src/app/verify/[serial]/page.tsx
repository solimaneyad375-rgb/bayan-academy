"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Search, ShieldCheck, ShieldAlert } from "lucide-react";
import { StudentHeader } from "@/components/layout/StudentHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CertificateCard, CertificateData } from "@/components/certificate/CertificateCard";

export default function VerifyCertificatePage() {
  const params = useParams<{ serial: string }>();
  const router = useRouter();
  const [query, setQuery] = useState(params?.serial || "");
  const [certificate, setCertificate] = useState<CertificateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const serial = params?.serial;
    if (!serial) return;
    setLoading(true);
    setNotFound(false);
    fetch(`/api/certificates/${encodeURIComponent(serial)}`)
      .then(async (res) => {
        if (!res.ok) {
          setNotFound(true);
          setCertificate(null);
          return;
        }
        const json = await res.json();
        setCertificate(json.certificate);
      })
      .finally(() => setLoading(false));
  }, [params]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    router.push(`/verify/${encodeURIComponent(query.trim())}`);
  };

  return (
    <div className="min-h-screen bg-[#F5F1E5] pb-12">
      <StudentHeader rightLinkText="التسجيل" rightLinkHref="/" />

      <main className="mx-auto max-w-2xl space-y-5 px-4 pt-6 sm:px-6">
        <div className="bayan-card p-5 sm:p-6">
          <h1 className="text-lg font-bold text-[#152E47]">
            التحقق الرسمي من صحة الشهادة
          </h1>
          <p className="mt-1 text-xs text-[#767268]">
            أدخلي الرقم المرجعي للشهادة للتحقق من اعتمادها لدى أكاديمية بيان
          </p>

          <form onSubmit={handleSearch} className="mt-4 flex gap-2.5">
            <input
              type="text"
              dir="ltr"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="BYN-2026-0418"
              className="bayan-input flex-1 text-left"
            />
            <button
              type="submit"
              className="bayan-btn-navy flex items-center gap-1.5 px-5 text-sm"
            >
              <Search className="h-4 w-4" />
              <span>تحقق</span>
            </button>
          </form>
        </div>

        {loading ? (
          <div className="bayan-card p-8 text-center text-sm text-[#767268]">
            جاري التحقق من السجل الرسمي...
          </div>
        ) : notFound || !certificate ? (
          <div className="bayan-card p-8 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-[#A93838]" />
            <h2 className="mt-3 text-base font-bold text-[#A93838]">
              لا توجد شهادة مطابقة لهذا الرقم
            </h2>
            <p className="mt-1 text-xs text-[#767268]">
              يرجى التأكد من كتابة الرقم التسلسلي بشكل صحيح مثل BYN-2026-0418.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CBE3D5] bg-[#EAF4EE] px-4 py-3.5 text-xs text-[#236B48]">
              <div className="flex items-center gap-2 font-bold">
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {certificate.status === "REVOKED"
                    ? "تنبيه: هذه الشهادة موقوفة من الإدارة"
                    : "شهادة أصلية ومعتمدة في سجلات أكاديمية بيان"}
                </span>
              </div>
              <StatusBadge
                label={certificate.status === "REVOKED" ? "ملغاة" : "سارية"}
                tone={certificate.status === "REVOKED" ? "danger" : "success"}
              />
            </div>

            <CertificateCard certificate={certificate} />
          </div>
        )}
      </main>
    </div>
  );
}
