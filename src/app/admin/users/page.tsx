"use client";

import React, { useEffect, useState } from "react";
import { Plus, ShieldCheck } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";
import { getInitials, ROLE_LABELS } from "@/lib/format";

interface StaffRow {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: "SUPER_ADMIN" | "EXAMINER" | "COORDINATOR" | "CANDIDATE";
  isActive: boolean;
}

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<StaffRow[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"EXAMINER" | "COORDINATOR" | "SUPER_ADMIN">("EXAMINER");
  const [password, setPassword] = useState("");

  const loadUsers = async () => {
    const res = await fetch("/api/admin/users");
    if (!res.ok) {
      const json = await res.json();
      setErrorMsg(json.error || "غير مصرح بالوصول.");
      return;
    }
    const json = await res.json();
    setUsers(json.users || []);
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, email, phone, role, password }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error || "تعذر إضافة العضو.", "error");
      return;
    }
    showToast(json.message);
    setAddOpen(false);
    setFullName("");
    setEmail("");
    setPhone("");
    loadUsers();
  };

  const toggleActive = async (u: StaffRow) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    const json = await res.json();
    if (res.ok) {
      showToast("تم تحديث حالة الحساب.");
      loadUsers();
    } else {
      showToast(json.error || "تعذر التحديث.", "error");
    }
  };

  return (
    <AdminShell
      breadcrumb="الإعدادات / الصلاحيات"
      title="المستخدمون والصلاحيات"
      actions={
        !errorMsg ? (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="bayan-btn-navy flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>إضافة عضو إدارة</span>
          </button>
        ) : undefined
      }
    >
      {errorMsg ? (
        <div className="bayan-card p-10 text-center">
          <ShieldCheck className="mx-auto h-9 w-9 text-[#BA9352]" />
          <div className="mt-3 text-sm font-bold text-[#152E47]">{errorMsg}</div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="bayan-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead className="border-b border-[#EFEAE0] bg-[#FAF8F2] text-xs font-semibold text-[#767268]">
                  <tr>
                    <th className="px-5 py-3.5">الاسم</th>
                    <th className="px-4 py-3.5">البريد الإلكتروني</th>
                    <th className="px-4 py-3.5">الصلاحية</th>
                    <th className="px-4 py-3.5">الحالة</th>
                    <th className="px-4 py-3.5">الإجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE0]">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FCFBF6]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3EFE3] text-xs font-bold text-[#152E47]">
                            {getInitials(u.fullName)}
                          </span>
                          <span className="font-bold text-[#152E47]">{u.fullName}</span>
                        </div>
                      </td>
                      <td dir="ltr" className="px-4 py-3.5 text-right text-xs text-[#5C574D]">
                        {u.email}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          label={ROLE_LABELS[u.role]}
                          tone={u.role === "SUPER_ADMIN" ? "gold" : "navy"}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          label={u.isActive ? "مفعّل" : "موقوف"}
                          tone={u.isActive ? "success" : "danger"}
                        />
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => toggleActive(u)}
                          className="rounded-lg border border-[#E5DFD0] bg-white px-3 py-1.5 text-xs font-semibold text-[#152E47] hover:bg-[#FAF7EE]"
                        >
                          {u.isActive ? "تعطيل" : "تفعيل"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E5DEC9] bg-[#FAF6EA] p-4 text-xs leading-relaxed text-[#5F5A50]">
            <strong>مصفوفة الصلاحيات:</strong> مديرة الأكاديمية تتحكم كاملًا في الإعدادات
            والشهادات والمستخدمين؛ المصححة تدير الامتحانات وتصحح الأسئلة المقالية؛ منسقة
            القبول تراجع طلبات المتقدمات وتعتمدها.
          </div>
        </div>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="إضافة عضو لفريق الإدارة"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
              الاسم الكامل
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="bayan-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              dir="ltr"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bayan-input text-left"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                الدور الوظيفي
              </label>
              <select
                value={role}
                onChange={(e) =>
                  setRole(e.target.value as "EXAMINER" | "COORDINATOR" | "SUPER_ADMIN")
                }
                className="bayan-input text-xs"
              >
                <option value="EXAMINER">مصححة ومشرفة امتحانات</option>
                <option value="COORDINATOR">منسقة القبول</option>
                <option value="SUPER_ADMIN">مديرة الأكاديمية</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                كلمة المرور
              </label>
              <input
                type="password"
                dir="ltr"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bayan-input text-left"
              />
            </div>
          </div>
          <button type="submit" className="bayan-btn-navy w-full py-3 text-sm">
            إنشاء الحساب
          </button>
        </form>
      </Modal>
    </AdminShell>
  );
}
