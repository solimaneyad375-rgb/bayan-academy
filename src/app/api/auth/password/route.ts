import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  attachSessionCookie,
  hashPassword,
  requireUser,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { getClientIp, passwordChangeSchema } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser();
    if (!user) {
      return NextResponse.json({ error: "يجب تسجيل الدخول أولًا." }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const parsed = passwordChangeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "البيانات غير صالحة" },
        { status: 400 }
      );
    }

    const check = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
    if (!check.valid) {
      return NextResponse.json(
        { error: "كلمة السر الحالية غير صحيحة." },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(parsed.data.newPassword);
    // Increment sessionVersion to revoke all previous sessions on other devices
    const updated = await db.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newHash,
        sessionVersion: { increment: 1 },
      },
    });

    await db.auditLog.create({
      data: {
        userId: user.id,
        action: "PASSWORD_CHANGE",
        phone: user.phone,
        ipAddress: getClientIp(request),
        outcome: "SUCCESS_SESSIONS_REVOKED",
      },
    });

    const newToken = await signSessionToken({
      id: updated.id,
      role: updated.role,
      sessionVersion: updated.sessionVersion,
    });

    const res = NextResponse.json({
      ok: true,
      message: "تم تغيير كلمة السر بنجاح وتحديث جلستك الحالية.",
    });
    return attachSessionCookie(res, newToken);
  } catch (error) {
    console.error("[PASSWORD CHANGE ERROR]", error);
    return NextResponse.json({ error: "تعذر تغيير كلمة السر." }, { status: 500 });
  }
}
