import { NextRequest, NextResponse } from "next/server";
import { UserStatus } from "@prisma/client";
import { db } from "@/lib/db";
import {
  attachSessionCookie,
  getHomeRouteForRole,
  hashPassword,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { checkAndIncrementRateLimit } from "@/lib/rate-limit";
import {
  getClientIp,
  loginSchema,
  normalizeEgyptPhone,
} from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ipAddress = getClientIp(request);
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "البيانات غير مكتملة" },
        { status: 400 }
      );
    }

    const rate = await checkAndIncrementRateLimit(`login_ip:${ipAddress}`, 25, 15 * 60);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "محاولات دخول متكررة. يرجى الانتظار قليلًا ثم المحاولة مجددًا." },
        { status: 429 }
      );
    }

    const rawIdentifier = parsed.data.phoneOrEmail.trim();
    const normalizedPhone = normalizeEgyptPhone(rawIdentifier);
    const lowered = rawIdentifier.toLowerCase();

    let user = null;
    if (normalizedPhone) {
      user = await db.user.findUnique({ where: { phone: normalizedPhone } });
    }
    if (!user) {
      user = await db.user.findUnique({ where: { username: lowered } });
    }
    if (!user) {
      user = await db.user.findFirst({ where: { email: lowered } });
    }

    if (!user || !user.isActive || user.status === UserStatus.SUSPENDED) {
      await db.auditLog.create({
        data: {
          action: "LOGIN",
          phone: normalizedPhone || lowered,
          ipAddress,
          outcome: "USER_NOT_FOUND",
        },
      });
      return NextResponse.json(
        { error: "بيانات الدخول غير صحيحة." },
        { status: 401 }
      );
    }

    const pwResult = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!pwResult.valid) {
      await db.auditLog.create({
        data: {
          userId: user.id,
          action: "LOGIN",
          phone: user.phone,
          ipAddress,
          outcome: "INVALID_PASSWORD",
        },
      });
      return NextResponse.json(
        { error: "رقم الموبايل أو كلمة السر غير صحيحة." },
        { status: 401 }
      );
    }

    // Transparently upgrade bcryptjs hashes to argon2id
    if (pwResult.needsRehash) {
      const upgradedHash = await hashPassword(parsed.data.password);
      await db.user.update({
        where: { id: user.id },
        data: { passwordHash: upgradedHash },
      });
    }

    const token = await signSessionToken({
      id: user.id,
      role: user.role,
      sessionVersion: user.sessionVersion,
    });

    await db.auditLog.create({
      data: {
        userId: user.id,
        action: "LOGIN",
        phone: user.phone,
        ipAddress,
        outcome: "SUCCESS",
      },
    });

    const redirectTo = getHomeRouteForRole(user.role);
    const response = NextResponse.json({
      ok: true,
      redirectTo,
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
      },
    });

    return attachSessionCookie(response, token);
  } catch (error) {
    console.error("[LOGIN ERROR]", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء تسجيل الدخول." },
      { status: 500 }
    );
  }
}
