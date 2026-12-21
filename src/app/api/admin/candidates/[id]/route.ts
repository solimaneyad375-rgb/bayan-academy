import { NextResponse } from "next/server";
import crypto from "crypto";
import { CandidateStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageCandidates, getSession } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !canManageCandidates(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();

  const candidate = await prisma.candidateProfile.findUnique({
    where: { id },
    include: { user: true },
  });

  if (!candidate) {
    return NextResponse.json({ error: "المتقدمة غير موجودة" }, { status: 404 });
  }

  const status = body.status as CandidateStatus | undefined;
  const regenerateToken = Boolean(body.regenerateToken);
  const fullName = body.fullName ? String(body.fullName).trim() : undefined;
  const whatsapp = body.whatsapp ? String(body.whatsapp).trim() : undefined;
  const qualification = body.qualification ? String(body.qualification).trim() : undefined;
  const countryCity = body.countryCity ? String(body.countryCity).trim() : undefined;
  const rejectedReason =
    body.rejectedReason !== undefined ? String(body.rejectedReason) : undefined;

  const updated = await prisma.$transaction(async (tx) => {
    if (fullName || whatsapp) {
      await tx.user.update({
        where: { id: candidate.userId },
        data: {
          ...(fullName ? { fullName } : {}),
          ...(whatsapp ? { phone: whatsapp } : {}),
        },
      });
    }

    return tx.candidateProfile.update({
      where: { id },
      data: {
        ...(status ? { status } : {}),
        ...(status === CandidateStatus.APPROVED ? { approvedAt: new Date() } : {}),
        ...(regenerateToken ? { accessToken: crypto.randomBytes(16).toString("hex") } : {}),
        ...(whatsapp ? { whatsapp } : {}),
        ...(qualification ? { qualification } : {}),
        ...(countryCity ? { countryCity } : {}),
        ...(rejectedReason !== undefined ? { rejectedReason } : {}),
      },
      include: { user: { select: { fullName: true, email: true } } },
    });
  });

  return NextResponse.json({ candidate: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !canManageCandidates(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id } = await context.params;
  const candidate = await prisma.candidateProfile.findUnique({ where: { id } });
  if (!candidate) {
    return NextResponse.json({ error: "المتقدمة غير موجودة" }, { status: 404 });
  }

  await prisma.user.delete({ where: { id: candidate.userId } });
  return NextResponse.json({ ok: true });
}
