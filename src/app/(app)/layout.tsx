import React from "react";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { ensureCandidateProfile } from "@/lib/exam";
import { BottomNav } from "@/components/ui/BottomNav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  if (user.role === "CANDIDATE") {
    await ensureCandidateProfile(user.id);
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: "var(--bg)", color: "var(--ink)" }}
    >
      {children}
      <BottomNav />
    </div>
  );
}
