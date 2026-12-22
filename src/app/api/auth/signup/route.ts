import { NextRequest, NextResponse } from "next/server";
import { OtpPurpose, UserRole, UserStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { createAndSendOtp, enforceOtpSendRateLimit } from "@/lib/otp";
import { getClientIp, maskPhone, signupSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ipAddress = getClientIp(request);
    const body = await request.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "البيانات غير صالحة";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { fullName, phone, password } = parsed.data;

    const existing = await db.user.findUnique({ where: { phone } });

    if (existing && existing.status === UserStatus.ACTIVE) {
      await db.auditLog.create({
        data: {
          userId: existing.id,
          action: "SIGNUP",
          phone,
          ipAddress,
          outcome: "DUPLICATE_ACTIVE",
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

    const rate = await enforceOtpSendRateLimit(phone, ipAddress);
    if (!rate.allowed) {
      return NextResponse.json({ error: rate.reason }, { status: 429 });
    }

    const passwordHash = await hashPassword(password);

    const user = existing
      ? await db.user.update({
          where: { id: existing.id },
          data: {
            fullName,
            passwordHash,
            status: UserStatus.PENDING_VERIFICATION,
          },
        })
      : await db.user.create({
          data: {
            fullName,
            phone,
            passwordHash,
            role: UserRole.CANDIDATE,
            status: UserStatus.PENDING_VERIFICATION,
            isActive: true,
          },
        });

    const otpResult = await createAndSendOtp({
      phone,
      userId: user.id,
      purpose: OtpPurpose.SIGNUP,
      ipAddress,
    });

    await db.auditLog.create({
      data: {
        userId: user.id,
        action: "SIGNUP",
        phone,
        ipAddress,
        outcome: "OTP_SENT",
      },
    });

    return NextResponse.json({
      ok: true,
      phone,
      maskedPhone: maskPhone(phone),
      sentAt: otpResult.sentAt.toISOString(),
      ...(otpResult.devCode ? { devCode: otpResult.devCode } : {}),
    });
  } catch (error) {
    console.error("[SIGNUP ERROR]", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء إنشاء الحساب. يرجى المحاولة لاحقًا." },
      { status: 500 }
    );
  }
}
