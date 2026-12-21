"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Search,
  Upload,
  Plus,
  MoreHorizontal,
  Check,
  X,
  Link2,
  Trash2,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import {
  CANDIDATE_STATUS_META,
  formatArabicShortDate,
  formatPhoneSpaced,
  getInitials,
} from "@/lib/format";

interface CandidateRow {
  id: string;
  fullName: string;
  email: string;
  whatsapp: string;
  fileNumber: string;
  batchName: string;
  qualification: string;
  countryCity: string;
  status: "NEW" | "APPROVED" | "COMPLETED_EXAM" | "PASSED" | "FAILED" | "REJECTED";
  accessToken: string;
  createdAt: string;
  latestAttempt: {
    id: string;
    totalScore: number;
    status: string;
    passed: boolean | null;
  } | null;
  certificateSerial: string | null;
}

interface CandidatesPayload {
  kpis: {
    totalAll: number;
    weeklyNewCount: number;
    acceptedTotal: number;
    waitingExamCount: number;
    tookExamTotal: number;
    tookExamRatio: number;
    passedCount: number;
    passRate: number;
    issuedCertsCount: number;
    readyToIssueCount: number;
  };
  counts: {
    ALL: number;
    NEW: number;
    APPROVED: number;
    COMPLETED_EXAM: number;
    PASSED: number;
    FAILED: number;
    REJECTED: number;
  };
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  candidates: CandidateRow[];
}

export default function AdminCandidatesPage() {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [data, setData] = useState<CandidatesPayload | null>(null);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Add Candidate Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newQual, setNewQual] = useState("ليسانس لغة عربية");
  const [newCity, setNewCity] = useState("مصر – القاهرة");
  const [newStatus, setNewStatus] = useState<"APPROVED" | "NEW">("APPROVED");
  const [saving, setSaving] = useState(false);

  const loadCandidates = useCallback(async () => {
    const qs = new URLSearchParams({
      status: statusFilter,
      search,
      page: String(page),
      limit: "9",
    });
    const res = await fetch(`/api/admin/candidates?${qs.toString()}`);
    if (res.ok) {
      const json = await res.json();
      setData(json);
    }
  }, [statusFilter, search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCandidates();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadCandidates]);

  const handleStatusChange = async (id: string, status: string) => {
    setOpenMenuId(null);
    const res = await fetch(`/api/admin/candidates/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast("تم تحديث حالة المتقدمة بنجاح.");
      loadCandidates();
    } else {
      showToast("تعذر تحديث الحالة.", "error");
    }
  };

  const handleCopyAccessLink = async (candidate: CandidateRow) => {
    setOpenMenuId(null);
    const link = `${window.location.origin}/access/${candidate.accessToken}`;
    const msg = `أهلًا أ. ${candidate.fullName}، تم اعتماد طلبك في أكاديمية بيان.\nرابط امتحانك الخاص: ${link}`;
    await navigator.clipboard.writeText(msg);
    showToast("تم نسخ رسالة ورابط الامتحان لإرسالها عبر الواتساب.");
  };

  const handleDelete = async (id: string) => {
    setOpenMenuId(null);
    const res = await fetch(`/api/admin/candidates/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("تم حذف سجل المتقدمة.");
      loadCandidates();
    }
  };

  const handleAddCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/candidates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newName,
          email: newEmail,
          whatsapp: newPhone,
          qualification: newQual,
          countryCity: newCity,
          status: newStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "تعذر إضافة المتقدمة.", "error");
        return;
      }
      showToast("تمت إضافة المتقدمة بنجاح.");
      setAddOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPhone("");
      loadCandidates();
    } finally {
      setSaving(false);
    }
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/admin/candidates/import", {
      method: "POST",
      body: form,
    });
    const json = await res.json();
    e.target.value = "";
    if (res.ok) {
      showToast(json.message);
      loadCandidates();
    } else {
      showToast(json.error || "تعذر استيراد الملف.", "error");
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const filterTabs = [
    { key: "ALL", label: "الكل", count: data?.counts.ALL ?? 0 },
    { key: "NEW", label: "جديد", count: data?.counts.NEW ?? 0 },
    { key: "APPROVED", label: "مقبول", count: data?.counts.APPROVED ?? 0 },
    { key: "COMPLETED_EXAM", label: "أدّت الامتحان", count: data?.counts.COMPLETED_EXAM ?? 0 },
    { key: "PASSED", label: "ناجحة", count: data?.counts.PASSED ?? 0 },
    { key: "FAILED", label: "راسبة", count: data?.counts.FAILED ?? 0 },
    { key: "REJECTED", label: "مرفوض", count: data?.counts.REJECTED ?? 0 },
  ];

  const startItem =
    data && data.pagination.total > 0
      ? (data.pagination.page - 1) * data.pagination.limit + 1
      : 0;
  const endItem = data
    ? Math.min(data.pagination.total, data.pagination.page * data.pagination.limit)
    : 0;

  return (
    <AdminShell
      breadcrumb="المتقدمون / الدفعة الرابعة"
      title="قائمة المتقدمات"
      actions={
        <>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C867A]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="بحث بالاسم أو رقم الموبايل أو رقم الملف"
              className="w-full rounded-xl border border-[#E5DFD0] bg-[#FCFCF4] py-2 pr-9 pl-3 text-xs text-[#152E47] placeholder:text-[#9A9386] focus:border-[#173551] focus:bg-white focus:outline-none"
            />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleExcelUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="bayan-btn-outline flex items-center gap-1.5 px-3.5 py-2 text-xs"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>استيراد من Excel</span>
          </button>

          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="bayan-btn-navy flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>إضافة متقدمة</span>
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* 5 KPI Cards matching Screenshot 6 */}
        <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-5">
          <div className="bayan-card px-5 py-4">
            <div className="text-xs text-[#767268]">إجمالي المتقدمات</div>
            <div className="mt-2 text-2xl font-bold text-[#152E47] tabular-nums">
              {data?.kpis.totalAll ?? 0}
            </div>
            <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
              +{data?.kpis.weeklyNewCount ?? 0} هذا الأسبوع
            </div>
          </div>

          <div className="bayan-card px-5 py-4">
            <div className="text-xs text-[#767268]">مقبول</div>
            <div className="mt-2 text-2xl font-bold text-[#152E47] tabular-nums">
              {data?.kpis.acceptedTotal ?? 0}
            </div>
            <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
              بانتظار أداء الامتحان: {data?.kpis.waitingExamCount ?? 0}
            </div>
          </div>

          <div className="bayan-card px-5 py-4">
            <div className="text-xs text-[#767268]">أدّت الامتحان</div>
            <div className="mt-2 text-2xl font-bold text-[#152E47] tabular-nums">
              {data?.kpis.tookExamTotal ?? 0}
            </div>
            <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
              {data?.kpis.tookExamRatio ?? 0}% من المقبولات
            </div>
          </div>

          <div className="bayan-card px-5 py-4">
            <div className="text-xs text-[#767268]">ناجحة</div>
            <div className="mt-2 text-2xl font-bold text-[#152E47] tabular-nums">
              {data?.kpis.passedCount ?? 0}
            </div>
            <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
              {data?.kpis.passRate ?? 0}% نسبة نجاح
            </div>
          </div>

          <div className="bayan-card col-span-2 px-5 py-4 md:col-span-1">
            <div className="text-xs text-[#767268]">شهادات صادرة</div>
            <div className="mt-2 text-2xl font-bold text-[#152E47] tabular-nums">
              {data?.kpis.issuedCertsCount ?? 0}
            </div>
            <div className="mt-1 text-[11px] text-[#767268] tabular-nums">
              {data?.kpis.readyToIssueCount ?? 0} جاهزة للإصدار
            </div>
          </div>
        </div>

        {/* Status Filter Pills matching Screenshot 6 */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.key);
                  setPage(1);
                }}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition tabular-nums ${
                  active
                    ? "border-[#153149] bg-[#153149] text-white shadow-xs"
                    : "border-[#E6E0D2] bg-white text-[#5C574D] hover:bg-[#FAF7EE]"
                }`}
              >
                {tab.label} · {tab.count}
              </button>
            );
          })}
        </div>

        {/* Candidates Data Table (Desktop) + Cards (Mobile) */}
        <div className="bayan-card overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-[#EFEAE0] bg-[#FAF8F2] text-xs font-semibold text-[#767268]">
                <tr>
                  <th className="w-10 px-4 py-3.5">
                    <input
                      type="checkbox"
                      aria-label="تحديد الكل"
                      checked={
                        Boolean(data?.candidates.length) &&
                        selectedIds.length === data?.candidates.length
                      }
                      onChange={(e) =>
                        setSelectedIds(
                          e.target.checked && data ? data.candidates.map((c) => c.id) : []
                        )
                      }
                      className="h-4 w-4 rounded accent-[#153149]"
                    />
                  </th>
                  <th className="px-4 py-3.5">الاسم</th>
                  <th className="px-4 py-3.5">البريد الإلكتروني</th>
                  <th className="px-4 py-3.5">الموبايل</th>
                  <th className="px-4 py-3.5">الحالة</th>
                  <th className="px-4 py-3.5">الدرجة</th>
                  <th className="px-4 py-3.5">تاريخ التسجيل</th>
                  <th className="w-14 px-4 py-3.5 text-center"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE0]">
                {!data || data.candidates.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-sm text-[#767268]">
                      لا توجد متقدمات مطابقة لمعايير البحث الحالية.
                    </td>
                  </tr>
                ) : (
                  data.candidates.map((c) => {
                    const meta = CANDIDATE_STATUS_META[c.status];
                    const score =
                      c.latestAttempt && c.latestAttempt.status === "GRADED"
                        ? c.latestAttempt.totalScore
                        : null;
                    return (
                      <tr key={c.id} className="transition hover:bg-[#FCFBF6]">
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(c.id)}
                            onChange={() => toggleSelect(c.id)}
                            className="h-4 w-4 rounded accent-[#153149]"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3EFE3] text-xs font-bold text-[#152E47]">
                              {getInitials(c.fullName)}
                            </span>
                            <div>
                              <div className="font-bold text-[#152E47]">{c.fullName}</div>
                              <div dir="ltr" className="text-[10.5px] text-[#8C867A] tabular-nums">
                                {c.fileNumber}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td dir="ltr" className="px-4 py-3.5 text-right text-xs text-[#5C574D]">
                          {c.email}
                        </td>
                        <td dir="ltr" className="px-4 py-3.5 text-right text-xs text-[#5C574D] tabular-nums">
                          {formatPhoneSpaced(c.whatsapp)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge label={meta.label} tone={meta.tone} />
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#152E47] tabular-nums">
                          {score !== null ? score : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#5C574D]">
                          {formatArabicShortDate(c.createdAt)}
                        </td>
                        <td className="relative px-4 py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId(openMenuId === c.id ? null : c.id)
                            }
                            className="rounded-lg p-1.5 text-[#767268] hover:bg-[#F3EFE3] hover:text-[#152E47]"
                            aria-label="خيارات"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {openMenuId === c.id && (
                            <div className="absolute left-6 top-11 z-30 w-48 rounded-xl border border-[#E5DEC9] bg-white p-1.5 text-right shadow-xl">
                              <button
                                type="button"
                                onClick={() => handleStatusChange(c.id, "APPROVED")}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#236B48] hover:bg-[#EAF4EE]"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>اعتماد وقبول المتقدمة</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyAccessLink(c)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#152E47] hover:bg-[#F5F1E5]"
                              >
                                <Link2 className="h-3.5 w-3.5" />
                                <span>نسخ رابط الامتحان للواتساب</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(c.id, "REJECTED")}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#8B6721] hover:bg-[#FBF4E4]"
                              >
                                <X className="h-3.5 w-3.5" />
                                <span>رفض الطلب</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(c.id)}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#A93838] hover:bg-[#FCECEC]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>حذف السجل</span>
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Card List */}
          <div className="divide-y divide-[#EFEAE0] md:hidden">
            {data?.candidates.map((c) => {
              const meta = CANDIDATE_STATUS_META[c.status];
              return (
                <div key={c.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F3EFE3] text-xs font-bold text-[#152E47]">
                        {getInitials(c.fullName)}
                      </span>
                      <div>
                        <div className="font-bold text-[#152E47]">{c.fullName}</div>
                        <div className="text-[11px] text-[#767268]">{c.email}</div>
                      </div>
                    </div>
                    <StatusBadge label={meta.label} tone={meta.tone} />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C574D]">
                    <span dir="ltr" className="tabular-nums">
                      {c.whatsapp}
                    </span>
                    <span>التسجيل: {formatArabicShortDate(c.createdAt)}</span>
                    <span className="font-bold text-[#152E47]">
                      الدرجة: {c.latestAttempt?.status === "GRADED" ? c.latestAttempt.totalScore : "—"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {c.status === "NEW" && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(c.id, "APPROVED")}
                          className="rounded-lg border border-[#CBE3D5] bg-[#EAF4EE] px-3 py-1.5 text-[11px] font-semibold text-[#236B48]"
                        >
                          قبول
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(c.id, "REJECTED")}
                          className="rounded-lg border border-[#F2CECE] bg-[#FCECEC] px-3 py-1.5 text-[11px] font-semibold text-[#A93838]"
                        >
                          رفض
                        </button>
                      </>
                    )}
                    {c.status === "APPROVED" && (
                      <button
                        type="button"
                        onClick={() => handleCopyAccessLink(c)}
                        className="rounded-lg border border-[#E5DFD0] bg-[#FCFCF4] px-3 py-1.5 text-[11px] font-semibold text-[#152E47]"
                      >
                        نسخ رابط الامتحان
                      </button>
                    )}
                    {c.latestAttempt && (
                      <a
                        href={`/results/${c.latestAttempt.id}`}
                        className="rounded-lg border border-[#E5DFD0] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#152E47]"
                      >
                        عرض النتيجة
                      </a>
                    )}
                    {c.certificateSerial && (
                      <a
                        href={`/certificate/${c.certificateSerial}`}
                        className="rounded-lg border border-[#E3D3B4] bg-[#FEF8EC] px-3 py-1.5 text-[11px] font-semibold text-[#8B6B32]"
                      >
                        عرض الشهادة
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pagination Footer matching Screenshot 6 */}
        {data && (
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#767268]">
            <div className="tabular-nums">
              عرض {startItem}-{endItem} من {data.pagination.total} متقدمة
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="bayan-btn-outline flex items-center gap-1 px-3 py-1.5 text-xs disabled:opacity-45"
              >
                <ChevronRight className="h-3.5 w-3.5" />
                <span>السابق</span>
              </button>

              {Array.from({ length: data.pagination.totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`h-8 w-8 rounded-lg border text-xs font-bold tabular-nums transition ${
                    n === page
                      ? "border-[#153149] bg-[#153149] text-white"
                      : "border-[#E6E0D2] bg-white text-[#5C574D] hover:bg-[#FAF7EE]"
                  }`}
                >
                  {n}
                </button>
              ))}

              <button
                type="button"
                disabled={page >= data.pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(data.pagination.totalPages, p + 1))
                }
                className="bayan-btn-outline flex items-center gap-1 px-3 py-1.5 text-xs disabled:opacity-45"
              >
                <span>التالي</span>
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Candidate Modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="إضافة متقدمة جديدة"
        subtitle="إضافة متقدمة مباشرة إلى قائمة الدفعة الرابعة مع توليد رقم ملف ورابط امتحان"
      >
        <form onSubmit={handleAddCandidate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
              الاسم الكامل
            </label>
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="مثال: سلمى عبد الله"
              className="bayan-input"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                البريد الإلكتروني
              </label>
              <input
                type="email"
                dir="ltr"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="name@mail.com"
                className="bayan-input text-left"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                رقم الموبايل / الواتساب
              </label>
              <input
                type="tel"
                dir="ltr"
                required
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="010xxxxxxxx"
                className="bayan-input text-left"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                المؤهل الدراسي
              </label>
              <input
                type="text"
                value={newQual}
                onChange={(e) => setNewQual(e.target.value)}
                className="bayan-input"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                الدولة / المدينة
              </label>
              <input
                type="text"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                className="bayan-input"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
              الحالة الأولية
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as "APPROVED" | "NEW")}
              className="bayan-input"
            >
              <option value="APPROVED">مقبول (جاهزة لدخول الامتحان)</option>
              <option value="NEW">جديد (قيد المراجعة)</option>
            </select>
          </div>
          <div className="flex gap-2.5 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="bayan-btn-navy flex-1 py-3 text-sm"
            >
              {saving ? "جاري الحفظ..." : "إضافة المتقدمة"}
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="bayan-btn-outline px-5 py-3 text-sm"
            >
              إلغاء
            </button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
}
