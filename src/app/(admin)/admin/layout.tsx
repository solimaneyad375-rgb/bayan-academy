import React from "react";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { TopBar } from "@/components/ui/TopBar";
import { AdminNav } from "@/components/admin/AdminNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdmin();
  if (!admin) {
    redirect("/login");
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}
    >
      <TopBar title="إدارة بيان" subtitle={admin.fullName} logoHref="/admin" />
      <AdminNav />
      <main className="bayan-container py-6">{children}</main>
    </div>
  );
}
