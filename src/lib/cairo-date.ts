const CAIRO_TZ = "Africa/Cairo";

function getCairoParts(date: Date): { year: number; month: number; day: number } {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAIRO_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const year = Number(parts.find((p) => p.type === "year")?.value ?? 1970);
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 1);
  const day = Number(parts.find((p) => p.type === "day")?.value ?? 1);
  return { year, month, day };
}

function getTimeZoneOffsetMs(date: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const hour = get("hour") === 24 ? 0 : get("hour");
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), hour, get("minute"), get("second"));
  return asUtc - date.getTime();
}

function cairoMidnightToUtc(year: number, month: number, day: number): Date {
  const utcGuess = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  const offset1 = getTimeZoneOffsetMs(utcGuess, CAIRO_TZ);
  const adjusted = new Date(utcGuess.getTime() - offset1);
  const offset2 = getTimeZoneOffsetMs(adjusted, CAIRO_TZ);
  if (offset2 !== offset1) {
    return new Date(utcGuess.getTime() - offset2);
  }
  return adjusted;
}

export function getCairoDayRange(reference: Date = new Date()): {
  start: Date;
  end: Date;
  label: string;
} {
  const { year, month, day } = getCairoParts(reference);
  const start = cairoMidnightToUtc(year, month, day);
  const nextUtcDate = new Date(Date.UTC(year, month - 1, day + 1));
  const end = cairoMidnightToUtc(
    nextUtcDate.getUTCFullYear(),
    nextUtcDate.getUTCMonth() + 1,
    nextUtcDate.getUTCDate()
  );
  const label = new Intl.DateTimeFormat("ar-EG", {
    timeZone: CAIRO_TZ,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(reference);

  return { start, end, label };
}

export function getCairoRollingRange(days: number, reference: Date = new Date()): {
  start: Date;
  end: Date;
} {
  const { year, month, day } = getCairoParts(reference);
  const startUtcDate = new Date(Date.UTC(year, month - 1, day - (days - 1)));
  const start = cairoMidnightToUtc(
    startUtcDate.getUTCFullYear(),
    startUtcDate.getUTCMonth() + 1,
    startUtcDate.getUTCDate()
  );
  const nextUtcDate = new Date(Date.UTC(year, month - 1, day + 1));
  const end = cairoMidnightToUtc(
    nextUtcDate.getUTCFullYear(),
    nextUtcDate.getUTCMonth() + 1,
    nextUtcDate.getUTCDate()
  );
  return { start, end };
}

export type DateFilterKey = "all" | "today" | "7d" | "30d";

export function resolveDateFilterRange(key: string | undefined): {
  filterKey: DateFilterKey;
  range: { gte: Date; lt: Date } | null;
} {
  if (key === "today") {
    const { start, end } = getCairoDayRange();
    return { filterKey: "today", range: { gte: start, lt: end } };
  }
  if (key === "7d") {
    const { start, end } = getCairoRollingRange(7);
    return { filterKey: "7d", range: { gte: start, lt: end } };
  }
  if (key === "30d") {
    const { start, end } = getCairoRollingRange(30);
    return { filterKey: "30d", range: { gte: start, lt: end } };
  }
  return { filterKey: "all", range: null };
}

export function formatArabicCandidateCount(count: number): string {
  if (count === 0) return "لا توجد حسابات مطابقة";
  if (count === 1) return "متقدم واحد";
  if (count === 2) return "متقدمان";
  if (count >= 3 && count <= 10) return `${count} متقدمين`;
  return `${count} متقدمًا`;
}
