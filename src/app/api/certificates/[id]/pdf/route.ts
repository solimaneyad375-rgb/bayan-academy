import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdminRole, requireUser } from "@/lib/auth";
import {
  generateAndStoreCertificateFiles,
  renderCertificatePdf,
} from "@/lib/certificate";
import { createCertificateSignedUrl } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولًا." }, { status: 401 });
    }

    const { id } = await context.params;
    const cert = await db.certificate.findUnique({
      where: { id },
      include: { candidate: true },
    });

    if (!cert) {
      return NextResponse.json({ error: "الشهادة غير موجودة." }, { status: 404 });
    }

    if (!isAdminRole(user.role) && cert.candidate.userId !== user.id) {
      return NextResponse.json({ error: "غير مصرح لك بعرض هذه الشهادة." }, { status: 403 });
    }

    let current = cert;
    if (!current.filesGeneratedAt || (!current.pdfStorageKey && !current.pdfData)) {
      const updated = await generateAndStoreCertificateFiles(current.id);
      current = { ...current, ...updated };
    }

    if (current.pdfStorageKey) {
      const signedUrl = await createCertificateSignedUrl(
        current.pdfStorageKey,
        120,
        `certificate-${current.serialNumber}.pdf`
      );
      if (signedUrl) {
        return NextResponse.redirect(signedUrl);
      }
    }

    let pdfBuffer: Buffer;
    if (current.pdfData) {
      pdfBuffer = Buffer.from(current.pdfData);
    } else {
      const settings = await db.academySettings.findUnique({ where: { id: "default" } });
      const verifyOrigin =
        process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
        `https://${settings?.verifyBaseUrl || "bayan-academy-psi.vercel.app"}`;

      pdfBuffer = await renderCertificatePdf({
        candidateName: current.candidateName,
        examTitle: current.examTitle,
        scorePercentage: current.scorePercentage,
        issuedAt: current.issuedAt,
        directorName: current.issuedByName,
        directorTitle: current.issuedByTitle,
        partnerName: current.partnerName,
        serialNumber: current.serialNumber,
        verificationCode: current.verificationCode || current.serialNumber,
        verifyOrigin,
      });
    }

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="certificate-${current.serialNumber}.pdf"`,
        "Cache-Control": "private, max-age=120",
      },
    });
  } catch (error) {
    console.error("[CERTIFICATE PDF ERROR]", error);
    return NextResponse.json({ error: "تعذر إنشاء ملف PDF للشهادة." }, { status: 500 });
  }
}
