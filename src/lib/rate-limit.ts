import { db } from "./db";

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  remaining: number;
  resetAt: Date;
}

/**
 * Atomic Postgres-backed sliding/fixed window counter in RateLimitCounter.
 */
export async function checkAndIncrementRateLimit(
  key: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const now = new Date();
  const nextWindowEnd = new Date(now.getTime() + windowSeconds * 1000);

  const rows = await db.$queryRaw<Array<{ count: number; windowEndsAt: Date }>>`
    INSERT INTO "RateLimitCounter" ("key", "count", "windowEndsAt", "updatedAt")
    VALUES (${key}, 1, ${nextWindowEnd}, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE
        WHEN "RateLimitCounter"."windowEndsAt" <= ${now} THEN 1
        ELSE "RateLimitCounter"."count" + 1
      END,
      "windowEndsAt" = CASE
        WHEN "RateLimitCounter"."windowEndsAt" <= ${now} THEN ${nextWindowEnd}
        ELSE "RateLimitCounter"."windowEndsAt"
      END,
      "updatedAt" = ${now}
    RETURNING "count", "windowEndsAt";
  `;

  const row = rows[0];
  const count = row ? Number(row.count) : 1;
  const resetAt = row?.windowEndsAt ? new Date(row.windowEndsAt) : nextWindowEnd;
  const allowed = count <= limit;

  return {
    allowed,
    count,
    remaining: Math.max(0, limit - count),
    resetAt,
  };
}

export async function getRateLimitStatus(key: string, limit: number): Promise<RateLimitResult> {
  const now = new Date();
  const row = await db.rateLimitCounter.findUnique({ where: { key } });
  if (!row || row.windowEndsAt <= now) {
    return {
      allowed: true,
      count: 0,
      remaining: limit,
      resetAt: new Date(now.getTime() + 60 * 1000),
    };
  }
  return {
    allowed: row.count < limit,
    count: row.count,
    remaining: Math.max(0, limit - row.count),
    resetAt: row.windowEndsAt,
  };
}
