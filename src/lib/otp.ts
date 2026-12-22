import crypto from "crypto";
import { OtpPurpose } from "@prisma/client";
import { db } from "./db";
import { checkAndIncrementRateLimit } from "./rate-limit";
import { sendOtp } from "./whatsapp";

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;
const FAILED_OTP_ALERT_THRESHOLD = 10;

function getOtpSecret(): string {
  return (
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === "production"
      ? (() => {
          throw new Error("JWT_SECRET must be set in production");
        })()
      : "bayan-academy-ephemeral-local-dev-only")
  );
}

export function generateOtpCode(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function hashOtp(phone: string, code: string): string {
  return crypto
    .createHmac("sha256", getOtpSecret())
    .update(`${phone}:${code}`)
    .digest("hex");
}

export function verifyOtpHash(phone: string, code: string, storedHash: string): boolean {
  const computed = Buffer.from(hashOtp(phone, code), "hex");
  const expected = Buffer.from(storedHash, "hex");
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

export async function enforceOtpSendRateLimit(phone: string, ipAddress: string) {
  const [phoneWindow, ipWindow] = await Promise.all([
    checkAndIncrementRateLimit(`otp_phone:${phone}`, 3, 60 * 60), // 3 per hour per phone
    checkAndIncrementRateLimit(`otp_ip:${ipAddress}`, 10, 24 * 60 * 60), // 10 per day per IP
  ]);

  if (!phoneWindow.allowed) {
    return {
      allowed: false as const,
      reason: "تم تجاوز الحد المسموح به لإرسال الأكواد لهذا الرقم (3 مرات في الساعة). حاولي لاحقًا.",
    };
  }
  if (!ipWindow.allowed) {
    return {
      allowed: false as const,
      reason: "تم تجاوز الحد اليومي لطلبات التحقق من هذا الجهاز.",
    };
  }

  return { allowed: true as const };
}

export async function createAndSendOtp({
  phone,
  userId,
  purpose,
  ipAddress,
}: {
  phone: string;
  userId: string | null;
  purpose: OtpPurpose;
  ipAddress: string;
}) {
  const code = generateOtpCode();
  const codeHash = hashOtp(phone, code);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

  // Invalidate older unused OTPs for this phone so only the latest code works
  await db.otpCode.updateMany({
    where: {
      phone,
      usedAt: null,
      voidedAt: null,
    },
    data: { voidedAt: now },
  });

  await db.otpCode.create({
    data: {
      phone,
      userId,
      purpose,
      codeHash,
      expiresAt,
      ipAddress,
    },
  });

  const delivery = await sendOtp(phone, code);
  return {
    expiresAt,
    sentAt: now,
    provider: delivery.provider,
    devCode: process.env.NODE_ENV !== "production" ? delivery.devCode : undefined,
  };
}

export async function verifyOtpSubmission({
  phone,
  code,
  ipAddress,
}: {
  phone: string;
  code: string;
  ipAddress: string;
}) {
  const now = new Date();

  const latest = await db.otpCode.findFirst({
    where: {
      phone,
      usedAt: null,
      voidedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  // Always compute a dummy hash so timing doesn't distinguish missing phone vs wrong code
  if (!latest) {
    verifyOtpHash(phone, code, "0".repeat(64));
    await db.auditLog.create({
      data: {
        action: "OTP_VERIFY",
        phone,
        ipAddress,
        outcome: "MISSING_OR_VOID",
      },
    });
    return {
      ok: false as const,
      code: "NO_ACTIVE_CODE" as const,
      message: "الكود غير صحيح. جرّبي تاني أو اطلبي كودًا جديدًا.",
    };
  }

  if (latest.expiresAt <= now) {
    await db.otpCode.update({
      where: { id: latest.id },
      data: { voidedAt: now },
    });
    await db.auditLog.create({
      data: {
        userId: latest.userId,
        action: "OTP_VERIFY",
        phone,
        ipAddress,
        outcome: "EXPIRED",
      },
    });
    return {
      ok: false as const,
      code: "EXPIRED" as const,
      message: "انتهت صلاحية الكود. اطلبي كودًا جديدًا.",
    };
  }

  if (latest.attempts >= MAX_VERIFY_ATTEMPTS) {
    await db.otpCode.update({
      where: { id: latest.id },
      data: { voidedAt: now },
    });
    return {
      ok: false as const,
      code: "VOIDED" as const,
      message: "تم استنفاد محاولات التحقق. اطلبي كودًا جديدًا.",
    };
  }

  const matched = verifyOtpHash(phone, code, latest.codeHash);

  if (!matched) {
    const nextAttempts = latest.attempts + 1;
    // Spec section 4 item 4: "at most 5 verification attempts. On the sixth wrong attempt the code is void"
    const shouldVoid = nextAttempts >= MAX_VERIFY_ATTEMPTS;

    await db.otpCode.update({
      where: { id: latest.id },
      data: {
        attempts: nextAttempts,
        ...(shouldVoid ? { voidedAt: now } : {}),
      },
    });

    await db.auditLog.create({
      data: {
        userId: latest.userId,
        action: "OTP_VERIFY",
        phone,
        ipAddress,
        outcome: shouldVoid ? "INVALID_VOIDED" : "INVALID",
      },
    });

    // Alert threshold check on failed OTP attempts
    const failedWindow = await checkAndIncrementRateLimit(
      `otp_fail_alert:${phone}`,
      FAILED_OTP_ALERT_THRESHOLD,
      60 * 60
    );
    if (!failedWindow.allowed) {
      await db.auditLog.create({
        data: {
          userId: latest.userId,
          action: "OTP_ALERT_THRESHOLD",
          phone,
          ipAddress,
          outcome: "THRESHOLD_EXCEEDED",
          metadataJson: JSON.stringify({ count: failedWindow.count }),
        },
      });
    }

    return {
      ok: false as const,
      code: shouldVoid ? ("VOIDED" as const) : ("INVALID" as const),
      message: shouldVoid
        ? "تم إدخال كود خاطئ 5 مرات وتم إبطال الكود. اطلبي كودًا جديدًا."
        : "الكود غير صحيح. جرّبي تاني أو اطلبي كودًا جديدًا.",
    };
  }

  // Mark OTP used atomically (prevents concurrent reuse)
  const updated = await db.otpCode.updateMany({
    where: {
      id: latest.id,
      usedAt: null,
      voidedAt: null,
    },
    data: { usedAt: now },
  });

  if (updated.count === 0) {
    return {
      ok: false as const,
      code: "ALREADY_USED" as const,
      message: "تم استخدام هذا الكود مسبقًا. اطلبي كودًا جديدًا.",
    };
  }

  await db.auditLog.create({
    data: {
      userId: latest.userId,
      action: "OTP_VERIFY",
      phone,
      ipAddress,
      outcome: "SUCCESS",
    },
  });

  return {
    ok: true as const,
    otpId: latest.id,
    userId: latest.userId,
    purpose: latest.purpose,
  };
}
