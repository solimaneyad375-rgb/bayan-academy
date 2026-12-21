"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { StudentHeader } from "@/components/layout/StudentHeader";
import { BrandLogo } from "@/components/ui/BrandLogo";

export default function AccessTokenPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = params?.token;
    if (!token) return;

    fetch("/api/auth/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "رابط الدخول غير صالح.");
          return;
        }
        router.replace(data.redirectTo || "/dashboard");
      })
      .catch(() => {
        setError("تعذر التحقق من رابط الامتحان.");
      });
  }, [params, router]);

  return (
    <div className="min-h-screen bg-[#F5F1E5]">
      <StudentHeader rightLinkText="تسجيل الدخول" rightLinkHref="/login" />
      <main className="mx-auto max-w-md px-4 py-16">
        <div className="bayan-card p-8 text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <BrandLogo size={64} />
          </div>
          {error ? (
            <>
              <h1 className="text-lg font-bold text-[#A93838]">رابط غير صالح</h1>
              <p className="mt-2 text-sm text-[#767268]">{error}</p>
              <Link
                href="/login"
                className="bayan-btn-navy mt-6 inline-block px-6 py-2.5 text-sm"
              >
                تسجيل الدخول يدويًا
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-lg font-bold text-[#152E47]">
                جاري التحقق من رابطك الخاص...
              </h1>
              <p className="mt-2 text-xs text-[#767268]">
                يتم الآن نقلك بأمان إلى لوحة الامتحان الخاصة بك
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
