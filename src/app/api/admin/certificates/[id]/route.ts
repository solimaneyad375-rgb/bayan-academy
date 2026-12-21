import { NextResponse } from "next/server";
import { CertificateStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageUsersAndSettings, getSession } from "@/lib/auth";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session || !canManageUsersAndSettings(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await req.json();
  const status = body.status as CertificateStatus;

  const updated = await prisma.certificate.update({
    where: { id },
    data: { status },
  });

  return NextResponse.json({ certificate: updated });
}
