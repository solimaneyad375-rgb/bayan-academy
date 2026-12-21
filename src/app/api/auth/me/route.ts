import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession, hashPassword, verifyPassword } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const [user, settings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        candidateProfile: true,
      },
    }),
    prisma.academySettings.findUnique({ where: { id: "default" } }),
  ]);

  return NextResponse.json({ user, settings });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  const body = await req.json();
  const fullName = body.fullName ? String(body.fullName).trim() : undefined;
  const phone = body.phone ? String(body.phone).trim() : undefined;
  const countryCity = body.countryCity ? String(body.countryCity).trim() : undefined;
  const qualification = body.qualification ? String(body.qualification).trim() : undefined;
  const currentPassword = body.currentPassword ? String(body.currentPassword) : undefined;
  const newPassword = body.newPassword ? String(body.newPassword) : undefined;

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) {
    return NextResponse.json({ error: "الحساب غير موجود" }, { status: 404 });
  }

  let passwordHash: string | undefined;
  if (newPassword) {
    if (!currentPassword || !(await verifyPassword(currentPassword, user.passwordHash))) {
      return NextResponse.json({ error: "كلمة المرور الحالية غير صحيحة." }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "كلمة المرور الجديدة يجب أن لا تقل عن 6 أحرف." },
        { status: 400 }
      );
    }
    passwordHash = await hashPassword(newPassword);
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: session.userId },
      data: {
        ...(fullName ? { fullName } : {}),
        ...(phone ? { phone } : {}),
        ...(passwordHash ? { passwordHash } : {}),
      },
    });

    if (session.candidateId) {
      await tx.candidateProfile.update({
        where: { id: session.candidateId },
        data: {
          ...(phone ? { whatsapp: phone } : {}),
          ...(countryCity ? { countryCity } : {}),
          ...(qualification ? { qualification } : {}),
        },
      });
    }
  });

  return NextResponse.json({ message: "تم تحديث البيانات بنجاح" });
}
