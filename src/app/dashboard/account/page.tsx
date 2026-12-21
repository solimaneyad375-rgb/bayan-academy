"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Save } from "lucide-react";
import { StudentHeader } from "@/components/layout/StudentHeader";
import { StudentBottomNav } from "@/components/layout/StudentBottomNav";
import { useToast } from "@/components/ui/ToastProvider";

export default function StudentAccountPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [fileNumber, setFileNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCity, setCountryCity] = useState("");
  const [qualification, setQualification] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!res.ok) {
          router.replace("/login");
          return;
        }
        const data = await res.json();
        setFullName(data.user.fullName || "");
        setEmail(data.user.email || "");
        setPhone(data.user.candidateProfile?.whatsapp || data.user.phone || "");
        setFileNumber(data.user.candidateProfile?.fileNumber || "");
        setCountryCity(data.user.candidateProfile?.countryCity || "");
        setQualification(data.user.candidateProfile?.qualification || "");
      })
      .finally(() => setLoading(false));
  }, [router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          countryCity,
          qualification,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || "تعذر حفظ البيانات.", "error");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      showToast("تم حفظ بيانات الحساب بنجاح.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-[#F5F1E5] pb-24 md:pb-12">
      <StudentHeader
        rightLinkText="الرئيسية"
        rightLinkHref="/dashboard"
        showNavPills
        activeTab="account"
      />

      <main className="mx-auto max-w-xl px-4 pt-6 sm:px-6">
        <div className="bayan-card p-6 sm:p-7">
          <div className="mb-5 flex items-center justify-between border-b border-[#EFEAE0] pb-4">
            <div>
              <h1 className="text-lg font-bold text-[#152E47]">إعدادات حسابي</h1>
              {fileNumber && (
                <p className="mt-0.5 text-xs text-[#767268]">
                  رقم الملف:{" "}
                  <span dir="ltr" className="font-semibold text-[#152E47] tabular-nums">
                    {fileNumber}
                  </span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="bayan-btn-outline flex items-center gap-1.5 px-3.5 py-2 text-xs text-[#A93838]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>تسجيل الخروج</span>
            </button>
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-[#767268]">جاري التحميل...</div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                  الاسم الكامل (كما يظهر في الشهادة)
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="bayan-input"
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    disabled
                    value={email}
                    className="bayan-input cursor-not-allowed bg-[#F3EFE3] text-left opacity-75"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    رقم الواتساب
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="bayan-input text-left"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    المؤهل الدراسي
                  </label>
                  <input
                    type="text"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="bayan-input"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    الدولة / المدينة
                  </label>
                  <input
                    type="text"
                    value={countryCity}
                    onChange={(e) => setCountryCity(e.target.value)}
                    className="bayan-input"
                  />
                </div>
              </div>

              <div className="border-t border-[#EFEAE0] pt-4">
                <div className="mb-2.5 text-xs font-bold text-[#152E47]">
                  تغيير كلمة المرور (اختياري)
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="password"
                    dir="ltr"
                    placeholder="كلمة المرور الحالية"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="bayan-input text-left"
                  />
                  <input
                    type="password"
                    dir="ltr"
                    placeholder="كلمة المرور الجديدة"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="bayan-input text-left"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="bayan-btn-navy flex w-full items-center justify-center gap-2 py-3 text-sm"
              >
                <Save className="h-4 w-4" />
                <span>{saving ? "جاري الحفظ..." : "حفظ التعديلات"}</span>
              </button>
            </form>
          )}
        </div>
      </main>

      <StudentBottomNav activeTab="account" />
    </div>
  );
}
