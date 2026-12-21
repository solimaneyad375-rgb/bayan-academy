"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Search, Award, ExternalLink, Ban, RotateCcw } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { formatArabicDate, getInitials } from "@/lib/format";

interface CertificateRow {
  id: string;
  serialNumber: string;
  candidateName: string;
  examTitle: string;
  batchLabel: string;
  scorePercentage: number;
  issuedAt: string;
  status: "ISSUED" | "REVOKED";
}

export default function AdminCertificatesPage() {
  const { showToast } = useToast();
  const [certs, setCerts] = useState<CertificateRow[]>([]);
  const [eligiblePending, setEligiblePending] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const res = await fetch(
      `/api/admin/certificates?search=${encodeURIComponent(search)}`
    );
    if (res.ok) {
      const json = await res.json();
      setCerts(json.certificates || []);
      setEligiblePending(json.eligiblePendingCount || 0);
    }
    setLoading(false);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(() => load(), 150);
    return () => clearTimeout(t);
  }, [load]);

  const handleBulkIssue = async () => {
    const res = await fetch("/api/admin/certificates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bulk: true }),
    });
    const json = await res.json();
    if (res.ok) {
      showToast(json.message);
      load();
    } else {
      showToast(json.error || "تعذر الإصدار.", "error");
    }
  };

  const toggleStatus = async (c: CertificateRow) => {
    const next = c.status === "ISSUED" ? "REVOKED" : "ISSUED";
    const res = await fetch(`/api/admin/certificates/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      showToast(
        next === "REVOKED" ? "تم إيقاف سريان الشهادة." : "تم إعادة تفعيل الشهادة."
      );
      load();
    } else {
      const json = await res.json();
      showToast(json.error || "غير مصرح بتعديل حالة الشهادة.", "error");
    }
  };

  return (
    <AdminShell
      breadcrumb="الشهادات / السجل الرسمي"
      title="الشهادات"
      actions={
        <>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C867A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث بالاسم أو رقم الشهادة"
              className="w-full rounded-xl border border-[#E5DFD0] bg-[#FCFCF4] py-2 pr-9 pl-3 text-xs text-[#152E47] focus:border-[#173551] focus:bg-white focus:outline-none"
            />
          </div>
          {eligiblePending > 0 && (
            <button
              type="button"
              onClick={handleBulkIssue}
              className="bayan-btn-gold flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <Award className="h-3.5 w-3.5" />
              <span>إصدار الشهادات المتبقية ({eligiblePending})</span>
            </button>
          )}
        </>
      }
    >
      <div className="bayan-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#767268]">
            جاري تحميل سجل الشهادات...
          </div>
        ) : certs.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#767268]">
            لا توجد شهادات مطابقة للبحث الحالي.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-[#EFEAE0] bg-[#FAF8F2] text-xs font-semibold text-[#767268]">
                <tr>
                  <th className="px-5 py-3.5">المتقدمة</th>
                  <th className="px-4 py-3.5">رقم الشهادة</th>
                  <th className="px-4 py-3.5">الدفعة</th>
                  <th className="px-4 py-3.5">الدرجة</th>
                  <th className="px-4 py-3.5">تاريخ الإصدار</th>
                  <th className="px-4 py-3.5">الحالة</th>
                  <th className="px-4 py-3.5">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {certs.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FCFBF6]">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3EFE3] text-xs font-bold text-[#152E47]">
                          {getInitials(c.candidateName)}
                        </span>
                        <span className="font-bold text-[#152E47]">{c.candidateName}</span>
                      </div>
                    </td>
                    <td
                      dir="ltr"
                      className="px-4 py-3.5 text-right text-xs font-bold text-[#152E47] tabular-nums"
                    >
                      {c.serialNumber}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5C574D]">{c.batchLabel}</td>
                    <td className="px-4 py-3.5 font-bold text-[#152E47] tabular-nums">
                      {c.scorePercentage}%
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5C574D]">
                      {formatArabicDate(c.issuedAt)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge
                        label={c.status === "ISSUED" ? "سارية ومعتمدة" : "ملغاة"}
                        tone={c.status === "ISSUED" ? "success" : "danger"}
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/certificate/${c.serialNumber}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#152E47] hover:bg-[#FAF7EE]"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>عرض</span>
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleStatus(c)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5DFD0] bg-[#FCFCF4] px-2.5 py-1.5 text-[11px] font-semibold text-[#767268] hover:text-[#152E47]"
                        >
                          {c.status === "ISSUED" ? (
                            <>
                              <Ban className="h-3 w-3 text-[#A93838]" />
                              <span>إيقاف</span>
                            </>
                          ) : (
                            <>
                              <RotateCcw className="h-3 w-3 text-[#236B48]" />
                              <span>تفعيل</span>
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
