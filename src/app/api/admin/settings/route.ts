import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { canManageUsersAndSettings, getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || !canManageUsersAndSettings(session.role)) {
    return NextResponse.json(
      { error: "إعدادات الأكاديمية متاحة لمديرة الأكاديمية فقط." },
      { status: 403 }
    );
  }

  const settings = await prisma.academySettings.findUnique({ where: { id: "default" } });
  return NextResponse.json({ settings });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !canManageUsersAndSettings(session.role)) {
    return NextResponse.json({ error: "تعديل بيانات الأكاديمية متاح لمديرة الأكاديمية فقط." }, { status: 403 });
  }

  const body = await req.json();
  const updated = await prisma.academySettings.upsert({
    where: { id: "default" },
    update: {
      ...(body.academyName !== undefined ? { academyName: String(body.academyName).trim() } : {}),
      ...(body.academySubtitle !== undefined ? { academySubtitle: String(body.academySubtitle).trim() } : {}),
      ...(body.partnerName !== undefined ? { partnerName: String(body.partnerName).trim() } : {}),
      ...(body.partnerTagline !== undefined ? { partnerTagline: String(body.partnerTagline).trim() } : {}),
      ...(body.directorName !== undefined ? { directorName: String(body.directorName).trim() } : {}),
      ...(body.directorTitle !== undefined ? { directorTitle: String(body.directorTitle).trim() } : {}),
      ...(body.supportWhatsapp !== undefined ? { supportWhatsapp: String(body.supportWhatsapp).trim() } : {}),
      ...(body.verifyBaseUrl !== undefined ? { verifyBaseUrl: String(body.verifyBaseUrl).trim() } : {}),
      ...(body.currentBatchName !== undefined ? { currentBatchName: String(body.currentBatchName).trim() } : {}),
    },
    create: {
      id: "default",
      academyName: String(body.academyName || "أكاديمية بيان"),
    },
  });

  return NextResponse.json({ settings: updated, message: "تم حفظ بيانات الأكاديمية بنجاح." });
}
