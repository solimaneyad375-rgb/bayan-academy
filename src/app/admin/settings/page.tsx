"use client";

import React, { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useToast } from "@/components/ui/ToastProvider";

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    academyName: "أكاديمية بيان",
    academySubtitle: "لتأهيل معلمات لغير الناطقين باللغة العربية",
    partnerName: "British Center for Languages",
    partnerTagline: "Learn. Practice. Communicate. Succeed.",
    directorName: "أ. منى الشريف",
    directorTitle: "مديرة الأكاديمية",
    supportWhatsapp: "+201001234567",
    verifyBaseUrl: "verify.bayan-academy.com",
    currentBatchName: "الدفعة الرابعة",
  });

  useEffect(() => {
    fetch("/api/admin/settings")
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          if (json.settings) setForm(json.settings);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (res.ok) {
        showToast(json.message);
      } else {
        showToast(json.error || "تعذر حفظ الإعدادات.", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell breadcrumb="الإعدادات / الهوية المؤسسية" title="بيانات الأكاديمية">
      <div className="mx-auto max-w-2xl">
        <div className="bayan-card p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-4 border-b border-[#EFEAE0] pb-5">
            <BrandLogo size={64} />
            <div>
              <h2 className="text-base font-bold text-[#152E47]">{form.academyName}</h2>
              <p className="text-xs text-[#767268]">
                الشعار الرسمي للأكاديمية محفوظ بنسبة أبعاده الأصلية ويُعرض في الرأس
                والشهادات.
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-[#767268]">جاري التحميل...</div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    اسم الأكاديمية
                  </label>
                  <input
                    type="text"
                    value={form.academyName}
                    onChange={(e) => setForm({ ...form, academyName: e.target.value })}
                    className="bayan-input"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    الدفعة الحالية
                  </label>
                  <input
                    type="text"
                    value={form.currentBatchName}
                    onChange={(e) => setForm({ ...form, currentBatchName: e.target.value })}
                    className="bayan-input"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                  الوصف التعريفي
                </label>
                <input
                  type="text"
                  value={form.academySubtitle}
                  onChange={(e) => setForm({ ...form, academySubtitle: e.target.value })}
                  className="bayan-input"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    اسم مديرة الأكاديمية (في الشهادة)
                  </label>
                  <input
                    type="text"
                    value={form.directorName}
                    onChange={(e) => setForm({ ...form, directorName: e.target.value })}
                    className="bayan-input"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    المسمى الوظيفي
                  </label>
                  <input
                    type="text"
                    value={form.directorTitle}
                    onChange={(e) => setForm({ ...form, directorTitle: e.target.value })}
                    className="bayan-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    الجهة الشريكة
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.partnerName}
                    onChange={(e) => setForm({ ...form, partnerName: e.target.value })}
                    className="bayan-input text-left"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    رقم واتساب الدعم
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.supportWhatsapp}
                    onChange={(e) => setForm({ ...form, supportWhatsapp: e.target.value })}
                    className="bayan-input text-left"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                  نطاق التحقق من الشهادات
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={form.verifyBaseUrl}
                  onChange={(e) => setForm({ ...form, verifyBaseUrl: e.target.value })}
                  className="bayan-input text-left"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="bayan-btn-navy flex w-full items-center justify-center gap-2 py-3 text-sm"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? "جاري الحفظ..." : "حفظ بيانات الأكاديمية"}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
