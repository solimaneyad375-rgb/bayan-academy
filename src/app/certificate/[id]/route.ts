import { NextRequest, NextResponse } from "next/server";
import { CertificateStatus } from "@prisma/client";
import { getSessionUser, isAdminRole } from "@/lib/auth";
import { db } from "@/lib/db";
import { renderSelfContainedCertificateHtml } from "@/lib/certificate-template";
import { QUESTION_BANK_TOTAL } from "@/lib/score-format";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const codeParam = request.nextUrl.searchParams.get("code")?.trim();

  const cert = await db.certificate.findFirst({
    where: {
      OR: [{ id }, { serialNumber: id }, { verificationCode: id }],
    },
    include: {
      candidate: { select: { userId: true } },
      attempt: {
        select: {
          correctCount: true,
          totalQuestions: true,
          totalScore: true,
        },
      },
    },
  });

  if (!cert) {
    return new NextResponse("Certificate not found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const user = await getSessionUser();
  const isOwnerOrAdmin = Boolean(
    user && (isAdminRole(user.role) || cert.candidate.userId === user.id)
  );
  const hasValidVerificationCode = Boolean(
    codeParam &&
      cert.verificationCode &&
      codeParam.toUpperCase() === cert.verificationCode.toUpperCase()
  );

  // Never put an impassable login wall in front of the student who earned it
  // or a verified holder; only block unauthorized cross-student guessing.
  if (!isOwnerOrAdmin && !hasValidVerificationCode && id === cert.id) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `/certificate/${cert.id}`);
    return NextResponse.redirect(loginUrl);
  }

  if (cert.status === CertificateStatus.REVOKED && !isAdminRole(user?.role ?? "")) {
    return new NextResponse("Certificate has been revoked", {
      status: 403,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const score =
    cert.attempt?.correctCount !== undefined && cert.attempt?.correctCount !== null
      ? cert.attempt.correctCount
      : Math.round(cert.scorePercentage);
  const total = cert.attempt?.totalQuestions || QUESTION_BANK_TOTAL;

  const html = renderSelfContainedCertificateHtml({
    studentName: cert.candidateName,
    score,
    total,
    certificateNumber: cert.serialNumber,
  });

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
    },
  });
}
