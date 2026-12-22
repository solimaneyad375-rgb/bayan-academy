import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getClientIp } from "@/lib/validation";

export async function POST(request: NextRequest) {
  const user = await getSessionUser().catch(() => null);
  if (user) {
    await db.auditLog
      .create({
        data: {
          userId: user.id,
          action: "LOGOUT",
          phone: user.phone,
          ipAddress: getClientIp(request),
          outcome: "SUCCESS",
        },
      })
      .catch(() => null);
  }
  const response = NextResponse.json({ ok: true });
  return clearSessionCookie(response);
}
