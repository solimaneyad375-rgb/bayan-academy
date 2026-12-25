import { NextRequest, NextResponse } from "next/server";
import { UserRole, UserStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { attachSessionCookie, getHomeRouteForRole, hashPassword, signSessionToken } from "@/lib/auth";
import { ensureCandidateProfile } from "@/lib/exam";
import { checkAndIncrementRateLimit } from "@/lib/rate-limit";
import { getClientIp, signupSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ipAddress = getClientIp(request);

    // Simple per-IP account-creation rate limit
    const rate = await checkAndIncrementRateLimit(`signup_ip:${ipAddress}`, 10, 60 * 60);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "محاولات تسجيل متكررة. يرجى الانتظار قليلًا ثم المحاولة مجددًا." },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "البيانات غير صالحة";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { fullName, phone, password } = parsed.data;

    const existing = await db.user.findUnique({ where: { phone } });
    if (existing) {
      await db.auditLog.create({
        data: {
          userId: existing.id,
          action: "SIGNUP",
          phone,
          ipAddress,
          outcome: "DUPLICATE_PHONE",
        },
      });
      return NextResponse.json(
        {
          error: "رقم الموبايل مسجل بالفعل. يمكنك تسجيل الدخول مباشرة.",
          loginHref: "/login",
        },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const user = await db.user.create({
      data: {
        fullName,
        phone,
        passwordHash,
        role: UserRole.CANDIDATE,
        status: UserStatus.ACTIVE,
        isActive: true,
      },
    });

    await ensureCandidateProfile(user.id);

    const token = await signSessionToken({
      id: user.id,
      role: user.role,
      sessionVersion: user.sessionVersion,
    });

    await db.auditLog.create({
      data: {
        userId: user.id,
        action: "SIGNUP",
        phone,
        ipAddress,
        outcome: "SUCCESS",
      },
    });

    const response = NextResponse.json({
      ok: true,
      redirectTo: getHomeRouteForRole(user.role),
      user: {
        id: user.id,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
      },
    });

    return attachSessionCookie(response, token);
  } catch (error) {
    console.error("[SIGNUP ERROR]", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء إنشاء الحساب. يرجى المحاولة لاحقًا." },
      { status: 500 }
    );
  }
}
