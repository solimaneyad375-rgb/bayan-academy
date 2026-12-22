import { z } from "zod";

const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const EASTERN_ARABIC_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function normalizeDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(EASTERN_ARABIC_DIGITS.indexOf(d)));
}

/**
 * Validates and normalizes an Egyptian mobile phone number:
 * Must be 01 followed by 9 digits (optionally with +20 / 20 / 0020 prefix)
 * Normalises to E.164 (+201XXXXXXXXX).
 */
export function normalizeEgyptPhone(raw: string): string | null {
  const digitsOnly = normalizeDigits(raw).replace(/[\s\-().+]/g, "");

  if (/^01[0-9]{9}$/.test(digitsOnly)) {
    return `+20${digitsOnly.slice(1)}`;
  }
  if (/^201[0-9]{9}$/.test(digitsOnly)) {
    return `+${digitsOnly}`;
  }
  if (/^00201[0-9]{9}$/.test(digitsOnly)) {
    return `+${digitsOnly.slice(2)}`;
  }
  return null;
}

export function maskPhone(e164: string): string {
  const local = e164.startsWith("+20") ? `0${e164.slice(3)}` : e164;
  if (local.length >= 11) {
    return `${local.slice(0, 3)} •••• ${local.slice(-4)}`;
  }
  return local;
}

export function formatLocalEgyptPhone(e164OrLocal: string | null | undefined): string {
  if (!e164OrLocal) return "—";
  if (e164OrLocal.startsWith("+20") && e164OrLocal.length === 13) {
    const local = `0${e164OrLocal.slice(3)}`;
    return `${local.slice(0, 3)} ${local.slice(3)}`;
  }
  return e164OrLocal;
}

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "رقم الموبايل مطلوب")
  .transform((val) => normalizeEgyptPhone(val))
  .refine((val): val is string => val !== null, {
    message: "أدخلي رقم موبايل مصري صحيح يبدأ بـ 01 ومكون من 11 رقمًا",
  });

export const passwordSchema = z
  .string()
  .min(8, "كلمة السر يجب ألا تقل عن 8 أحرف")
  .max(128, "كلمة السر طويلة جدًا")
  .refine((val) => /[0-9٠-٩]/.test(val) && /[a-zA-Z\u0600-\u06FF]/.test(val), {
    message: "كلمة السر يجب أن تحتوي على حروف وأرقام (8 أحرف على الأقل)",
  });

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "الاسم بالكامل مطلوب (3 أحرف على الأقل)")
    .max(120, "الاسم طويل جدًا"),
  phone: phoneSchema,
  password: passwordSchema,
  consent: z.literal(true, {
    message: "يجب الموافقة على شروط الاستخدام وسياسة الخصوصية",
  }),
});

export const otpVerifySchema = z.object({
  phone: phoneSchema,
  code: z
    .string()
    .trim()
    .transform((v) => normalizeDigits(v).replace(/\s+/g, ""))
    .refine((v) => /^[0-9]{6}$/.test(v), {
      message: "كود التحقق يجب أن يتكون من 6 أرقام",
    }),
  purpose: z.enum(["SIGNUP", "LOGIN"]).optional(),
});

export const otpResendSchema = z.object({
  phone: phoneSchema,
  purpose: z.enum(["SIGNUP", "LOGIN"]).optional(),
});

export const loginSchema = z.object({
  phoneOrEmail: z.string().trim().min(3, "أدخلي رقم الموبايل أو البريد الإلكتروني"),
  password: z.string().min(1, "كلمة السر مطلوبة"),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "كلمة السر الحالية مطلوبة"),
  newPassword: passwordSchema,
});

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}
