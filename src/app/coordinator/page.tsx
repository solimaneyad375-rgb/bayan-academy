"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  UserCheck,
  Clock,
  Check,
  X,
  Link2,
  ArrowLeft,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/ToastProvider";
import { formatArabicShortDate, getInitials } from "@/lib/format";

interface CoordinatorOverviewData {
  stats: {
    totalCandidates: number;
    newCount: number;
    approvedCount: number;
    completedCount: number;
    rejectedCount: number;
  };
  newQueue: Array<{
    id: string;
    fullName: string;
    email: string;
    whatsapp: string;
    fileNumber: string;
    qualification: string;
    countryCity: string;
    accessToken: string;
    createdAt: string;
  }>;
  approvedList: Array<{
    id: string;
    fullName: string;
    email: string;
    whatsapp: string;
    fileNumber: string;
    accessToken: string;
    approvedAt: string | null;
  }>;
}

export default function CoordinatorDashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [data, setData] = useState<CoordinatorOverviewData | null>(null);

  const loadOverview = useCallback(async () => {
    const res = await fetch("/api/coordinator/overview");
    if (res.status === 401) {
      router.replace("/login");
      return;
    }
    if (res.status === 403) {
      router.replace("/login?unauthorized=1");
      return;
    }
    if (res.ok) {
      setData(await res.json());
    }
  }, [router]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleDecision = async (id: string, status: "APPROVED" | "REJECTED") => {
    const res = await fetch(`/api/admin/candidates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(
        status === "APPROVED"
          ? "تم قبول المتقدمة وتفعيل رابط الامتحان."
          : "تم رفض طلب المتقدمة."
      );
      loadOverview();
    } else {
      const json = await res.json();
      showToast(json.error || "تعذر تحديث الحالة.", "error");
    }
  };

  const copyLink = async (fullName: string, accessToken: string) => {
    const link = `${window.location.origin}/access/${accessToken}`;
    const msg = `أهلًا أ. ${fullName}، تم اعتماد طلبك في أكاديمية بيان.\nرابط امتحانك الخاص: ${link}`;
    await navigator.clipboard.writeText(msg);
    showToast("تم نسخ رابط الامتحان لإرساله عبر الواتساب.");
  };

  return (
    <AdminShell
      breadcrumb="أكاديمية بيان / لوحة القبول"
      title="لوحة منسقة القبول والمتقدمات"
      actions={
        <Link href="/admin/candidates" className="bayan-btn-navy px-4 py-2 text-xs">
          قائمة المتقدمات الكاملة
        </Link>
      }
    >
      {!data ? (
        <div className="bayan-card p-10 text-center text-sm text-[#767268]">
          جاري تحميل طلبات القبول...
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>إجمالي المسجلات</span>
                <Users className="h-4 w-4 text-[#173551]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.totalCandidates}
              </div>
              <div className="mt-1 text-[11px] text-[#767268]">في الدفعة الحالية</div>
            </div>

            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>طلبات جديدة للمراجعة</span>
                <Clock className="h-4 w-4 text-[#BA9352]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.newCount}
              </div>
              <div className="mt-1 text-[11px] text-[#767268]">
                تنتظر القبول أو الرفض
              </div>
            </div>

            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>مقبولات بانتظار الامتحان</span>
                <UserCheck className="h-4 w-4 text-[#236B48]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.approvedCount}
              </div>
              <div className="mt-1 text-[11px] text-[#767268]">
                جاهزات لإرسال الرابط
              </div>
            </div>

            <div className="bayan-card p-5">
              <div className="flex items-center justify-between text-xs text-[#767268]">
                <span>أدّين الامتحان</span>
                <Users className="h-4 w-4 text-[#173551]" />
              </div>
              <div className="mt-2.5 text-2xl font-bold text-[#152E47] tabular-nums">
                {data.stats.completedCount}
              </div>
              <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
                مرفوضات: {data.stats.rejectedCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* New Registration Requests */}
            <section className="bayan-card p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                <h2 className="text-sm font-bold text-[#152E47]">
                  طلبات تسجيل جديدة بانتظار المراجعة
                </h2>
                <Link
                  href="/admin/candidates"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#152E47] hover:underline"
                >
                  <span>عرض القائمة</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </Link>
              </div>

              {data.newQueue.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#767268]">
                  تمت مراجعة جميع طلبات التسجيل الجديدة حاليًا.
                </div>
              ) : (
                <div className="divide-y divide-[#EFEAE0]">
                  {data.newQueue.map((c) => (
                    <div key={c.id} className="space-y-2.5 py-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3EFE3] text-xs font-bold text-[#152E47]">
                            {getInitials(c.fullName)}
                          </span>
                          <div>
                            <div className="text-sm font-bold text-[#152E47]">
                              {c.fullName}
                            </div>
                            <div className="text-[11px] text-[#767268]">
                              {c.qualification} · {c.countryCity}
                            </div>
                          </div>
                        </div>
                        <StatusBadge label="جديد" tone="warning" />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#767268]">
                        <span dir="ltr" className="tabular-nums">
                          {c.fileNumber} · {c.whatsapp}
                        </span>
                        <span>تاريخ التسجيل: {formatArabicShortDate(c.createdAt)}</span>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleDecision(c.id, "APPROVED")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE3D5] bg-[#EAF4EE] px-3.5 py-1.5 text-xs font-semibold text-[#236B48] hover:bg-[#DCF0E4]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>اعتماد وقبول</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecision(c.id, "REJECTED")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#F2CECE] bg-[#FCECEC] px-3.5 py-1.5 text-xs font-semibold text-[#A93838] hover:bg-[#FADADA]"
                        >
                          <X className="h-3.5 w-3.5" />
                          <span>رفض</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Approved Candidates Ready for WhatsApp Link */}
            <section className="bayan-card p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[#EFEAE0] pb-3">
                <h2 className="text-sm font-bold text-[#152E47]">
                  مقبولات بانتظار أداء الامتحان
                </h2>
                <StatusBadge
                  label={`${data.stats.approvedCount} متقدمة`}
                  tone="neutral"
                />
              </div>

              {data.approvedList.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#767268]">
                  لا توجد متقدمات بانتظار أداء الامتحان حاليًا.
                </div>
              ) : (
                <div className="divide-y divide-[#EFEAE0]">
                  {data.approvedList.map((c) => (
                    <div
                      key={c.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3EFE3] text-xs font-bold text-[#152E47]">
                          {getInitials(c.fullName)}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-[#152E47]">
                            {c.fullName}
                          </div>
                          <div dir="ltr" className="text-[11px] text-[#767268] tabular-nums">
                            {c.fileNumber} · {c.whatsapp}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyLink(c.fullName, c.accessToken)}
                        className="bayan-btn-outline inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
                      >
                        <Link2 className="h-3.5 w-3.5 text-[#BA9352]" />
                        <span>نسخ رابط الواتساب</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
