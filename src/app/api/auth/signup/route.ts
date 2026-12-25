import { NextRequest, NextResponse } from "next/server";
import { CandidateStatus, UserRole, UserStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { attachSessionCookie, getHomeRouteForRole, hashPassword, signSessionToken } from "@/lib/auth";
import { generateNextFileNumber } from "@/lib/exam";
import { checkAndIncrementRateLimit } from "@/lib/rate-limit";
import { getClientIp, signupSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ipAddress = getClientIp(request);

    const [rate, body] = await Promise.all([
      checkAndIncrementRateLimit(`signup_ip:${ipAddress}`, 10, 60 * 60),
      request.json().catch(() => null),
    ]);

    if (!rate.allowed) {
      return NextResponse.json(
        { error: "محاولات تسجيل متكررة. يرجى الانتظار قليلًا ثم المحاولة مجددًا." },
        { status: 429 }
      );
    }

    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "البيانات غير صالحة";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { fullName, phone, password } = parsed.data;

    const [existing, passwordHash, fileNumber, settings] = await Promise.all([
      db.user.findUnique({ where: { phone }, select: { id: true } }),
      hashPassword(password),
      generateNextFileNumber(),
      db.academySettings.findUnique({
        where: { id: "default" },
        select: { currentBatchName: true },
      }),
    ]);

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

    const user = await db.user.create({
      data: {
        fullName,
        phone,
        passwordHash,
        role: UserRole.CANDIDATE,
        status: UserStatus.ACTIVE,
        isActive: true,
        candidateProfile: {
          create: {
            fileNumber,
            batchName: settings?.currentBatchName || "الدفعة الحالية",
            whatsapp: phone,
            status: CandidateStatus.APPROVED,
            pledgeAccepted: true,
            approvedAt: new Date(),
          },
        },
      },
      select: {
        id: true,
        fullName: true,
        phone: true,
        role: true,
        sessionVersion: true,
      },
    });

    const [token] = await Promise.all([
      signSessionToken({
        id: user.id,
        role: user.role,
        sessionVersion: user.sessionVersion,
      }),
      db.auditLog.create({
        data: {
          userId: user.id,
          action: "SIGNUP",
          phone,
          ipAddress,
          outcome: "SUCCESS",
        },
      }),
    ]);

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
