import { NextRequest, NextResponse } from "next/server";
import { UserStatus } from "@prisma/client";
import { db } from "@/lib/db";
import {
  attachSessionCookie,
  getHomeRouteForRole,
  signSessionToken,
} from "@/lib/auth";
import { ensureCandidateProfile } from "@/lib/exam";
import { verifyOtpSubmission } from "@/lib/otp";
import { getClientIp, otpVerifySchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const ipAddress = getClientIp(request);
    const body = await request.json().catch(() => null);
    const parsed = otpVerifySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "الكود غير صحيح." },
        { status: 400 }
      );
    }

    const { phone, code } = parsed.data;
    const verification = await verifyOtpSubmission({ phone, code, ipAddress });

    if (!verification.ok) {
      return NextResponse.json(
        { error: verification.message, code: verification.code },
        { status: 400 }
      );
    }

    const userRecord = verification.userId
      ? await db.user.findUnique({ where: { id: verification.userId } })
      : await db.user.findUnique({ where: { phone } });

    if (!userRecord || !userRecord.isActive) {
      return NextResponse.json(
        { error: "تعذر تفعيل الحساب. يرجى التواصل مع الدعم." },
        { status: 404 }
      );
    }

    const now = new Date();
    const activeUser = await db.user.update({
      where: { id: userRecord.id },
      data: {
        status: UserStatus.ACTIVE,
        phoneVerifiedAt: userRecord.phoneVerifiedAt ?? now,
      },
    });

    if (activeUser.role === "CANDIDATE") {
      await ensureCandidateProfile(activeUser.id);
    }

    const token = await signSessionToken({
      id: activeUser.id,
      role: activeUser.role,
      sessionVersion: activeUser.sessionVersion,
    });

    const redirectTo = getHomeRouteForRole(activeUser.role);
    const response = NextResponse.json({
      ok: true,
      redirectTo,
      user: {
        id: activeUser.id,
        fullName: activeUser.fullName,
        phone: activeUser.phone,
        role: activeUser.role,
      },
    });

    return attachSessionCookie(response, token);
  } catch (error) {
    console.error("[OTP VERIFY ERROR]", error);
    return NextResponse.json(
      { error: "حدث خطأ أثناء التحقق من الكود." },
      { status: 500 }
    );
  }
}
