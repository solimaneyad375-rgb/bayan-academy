import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getDashboardRouteForRole,
  isStaffRole,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || body.email || "").trim();
    const password = String(body.password || "");

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "يرجى إدخال البريد الإلكتروني أو رقم الملف وكلمة المرور." },
        { status: 400 }
      );
    }

    let user = await prisma.user.findUnique({
      where: { email: identifier.toLowerCase() },
      include: { candidateProfile: true },
    });

    if (!user) {
      const byFile = await prisma.candidateProfile.findUnique({
        where: { fileNumber: identifier.toUpperCase() },
        include: { user: { include: { candidateProfile: true } } },
      });
      if (byFile) {
        user = byFile.user;
      }
    }

    if (!user) {
      return NextResponse.json(
        { error: "بيانات الدخول غير صحيحة. يرجى التحقق من البريد أو رقم الملف وكلمة المرور." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "بيانات الدخول غير صحيحة. يرجى التحقق من كلمة المرور." },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: "حسابك غير مفعّل حاليًا. يرجى التواصل مع إدارة الأكاديمية." },
        { status: 403 }
      );
    }

    // Role is read strictly from the authenticated database record — never from client input
    await setSessionCookie({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      candidateId: user.candidateProfile?.id,
    });

    return NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        isStaff: isStaffRole(user.role),
      },
      redirectTo: getDashboardRouteForRole(user.role),
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "تعذر إتمام تسجيل الدخول حاليًا." },
      { status: 500 }
    );
  }
}
