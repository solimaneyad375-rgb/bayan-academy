import { NextResponse } from "next/server";
import crypto from "crypto";
import { UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageUsersAndSettings, getSession, hashPassword, STAFF_ROLES } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session || !canManageUsersAndSettings(session.role)) {
    return NextResponse.json({ error: "إدارة المستخدمين متاحة لمديرة الأكاديمية فقط." }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    where: { role: { in: STAFF_ROLES } },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ users });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !canManageUsersAndSettings(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = await req.json();
  const fullName = String(body.fullName || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const phone = String(body.phone || "").trim();
  const role = (body.role as UserRole) || UserRole.EXAMINER;
  const password = String(body.password || "").trim() || crypto.randomBytes(12).toString("base64url");

  if (!fullName || !email || !STAFF_ROLES.includes(role)) {
    return NextResponse.json({ error: "يرجى إدخال بيانات العضو وصلاحية صحيحة." }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "البريد الإلكتروني مستخدم بالفعل." }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      fullName,
      email,
      phone,
      passwordHash: await hashPassword(password),
      role,
      isActive: true,
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ user, message: "تم إضافة حساب الإدارة بنجاح." }, { status: 201 });
}

export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session || !canManageUsersAndSettings(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = await req.json();
  const userId = String(body.id || "");
  if (!userId) {
    return NextResponse.json({ error: "معرف المستخدم مطلوب" }, { status: 400 });
  }

  if (userId === session.userId && body.isActive === false) {
    return NextResponse.json({ error: "لا يمكنك تعطيل حسابك الحالي." }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(body.role && STAFF_ROLES.includes(body.role) ? { role: body.role as UserRole } : {}),
      ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ user: updated });
}
