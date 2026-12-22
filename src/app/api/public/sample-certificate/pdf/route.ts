import { NextResponse } from "next/server";
import { renderCertificatePdf } from "@/lib/certificate";

export const runtime = "nodejs";

export async function GET() {
  try {
    const verifyOrigin =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
      "https://bayan-academy-psi.vercel.app";

    const pdfBuffer = await renderCertificatePdf({
      candidateName: "سارة عبد الرحمن محمد",
      examTitle: "امتحان تأهيل معلمات اللغة العربية — الدفعة الرابعة",
      scorePercentage: 92,
      issuedAt: new Date("2026-12-21T12:00:00Z"),
      directorName: "أ. منى الشريف",
      directorTitle: "مديرة الأكاديمية",
      partnerName: "المركز البريطاني للغات",
      serialNumber: "BYN-2026-0412",
      verificationCode: "326X3XYB6AA2",
      verifyOrigin,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="certificate-BYN-2026-0412.pdf"',
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("[SAMPLE PDF ERROR]", error);
    return NextResponse.json({ error: "تعذر تجهيز ملف الشهادة." }, { status: 500 });
  }
}
