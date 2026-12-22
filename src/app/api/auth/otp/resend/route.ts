import { NextRequest, NextResponse } from "next/server";
import { OtpPurpose, UserStatus } from "@prisma/client";
import { db } from "@/lib/db";
import {
  createAndSendOtp,
  enforceOtpSendRateLimit,
  hashOtp,
} from "@/lib/otp";
import { getClientIp, maskPhone, otpResendSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ipAddress = getClientIp(request);
    const body = await request.json().catch(() => null);
    const parsed = otpResendSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "رقم الموبايل غير صحيح." },
        { status: 400 }
      );
    }

    const { phone, purpose = "LOGIN" } = parsed.data;

    const rate = await enforceOtpSendRateLimit(phone, ipAddress);
    if (!rate.allowed) {
      return NextResponse.json({ error: rate.reason }, { status: 429 });
    }

    const user = await db.user.findUnique({ where: { phone } });

    // Constant-time non-revealing behavior when phone doesn't exist
    if (!user || !user.isActive || user.status === UserStatus.SUSPENDED) {
      hashOtp(phone, "000000");
      await db.auditLog.create({
        data: {
          action: "OTP_RESEND",
          phone,
          ipAddress,
          outcome: "NO_ACCOUNT_SILENT",
        },
      });
      return NextResponse.json({
        ok: true,
        maskedPhone: maskPhone(phone),
        sentAt: new Date().toISOString(),
      });
    }

    const otpResult = await createAndSendOtp({
      phone,
      userId: user.id,
      purpose: purpose === "SIGNUP" ? OtpPurpose.SIGNUP : OtpPurpose.LOGIN,
      ipAddress,
    });

    await db.auditLog.create({
      data: {
        userId: user.id,
        action: "OTP_RESEND",
        phone,
        ipAddress,
        outcome: "OTP_SENT",
      },
    });

    return NextResponse.json({
      ok: true,
      maskedPhone: maskPhone(phone),
      sentAt: otpResult.sentAt.toISOString(),
      ...(otpResult.devCode ? { devCode: otpResult.devCode } : {}),
    });
  } catch (error) {
    console.error("[OTP RESEND ERROR]", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء إرسال الكود." },
      { status: 500 }
    );
  }
}
