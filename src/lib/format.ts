import { CandidateStatus, QuestionType, UserRole } from "@prisma/client";

const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export function formatArabicDate(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "—";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "—";
  const day = d.getDate();
  const month = ARABIC_MONTHS[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatArabicShortDate(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "—";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getDate()} ${ARABIC_MONTHS[d.getMonth()]}`;
}

export function formatArabicDateTime(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "—";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "—";
  let hours = d.getHours();
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const period = hours >= 12 ? "م" : "ص";
  hours = hours % 12 || 12;
  return `${formatArabicDate(d)} · ${String(hours).padStart(2, "0")}:${minutes} ${period}`;
}

export function formatSlashDate(dateInput: Date | string | null | undefined): string {
  if (!dateInput) return "—";
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "—";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y} / ${m} / ${day}`;
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "ب";
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`;
}

export function getFirstName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return parts[0] || fullName;
}

export const CANDIDATE_STATUS_META: Record<
  CandidateStatus,
  { label: string; tone: "success" | "warning" | "neutral" | "danger" }
> = {
  NEW: { label: "جديد", tone: "warning" },
  APPROVED: { label: "مقبول", tone: "neutral" },
  COMPLETED_EXAM: { label: "أدّت الامتحان", tone: "warning" },
  PASSED: { label: "ناجحة", tone: "success" },
  FAILED: { label: "راسبة", tone: "danger" },
  REJECTED: { label: "مرفوض", tone: "danger" },
};

export const QUESTION_TYPE_META: Record<QuestionType, { label: string }> = {
  MCQ: { label: "اختيار من متعدد" },
  TRUE_FALSE: { label: "صح / خطأ" },
  ESSAY: { label: "مقالي" },
};

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "مديرة الأكاديمية",
  EXAMINER: "مصححة ومشرفة امتحانات",
  COORDINATOR: "منسقة القبول",
  CANDIDATE: "متقدمة",
};

export function formatPhoneSpaced(phone: string): string {
  const clean = phone.replace(/\s+/g, "");
  if (clean.length === 11) {
    return `${clean.slice(0, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}`;
  }
  return phone;
}

export function formatMinutesText(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return "—";
  return `${minutes} دقيقة`;
}
