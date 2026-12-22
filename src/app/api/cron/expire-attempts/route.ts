import { NextRequest, NextResponse } from "next/server";
import { closeExpiredAttempts } from "@/lib/exam";

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const closed = await closeExpiredAttempts();
  return NextResponse.json({ ok: true, closed });
}
