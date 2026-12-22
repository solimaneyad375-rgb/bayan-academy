import { NextRequest, NextResponse } from "next/server";
import { ThemePreference } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

const themeSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = themeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "قيمة المظهر غير صالحة" }, { status: 400 });
  }

  const theme = parsed.data.theme;
  const user = await getSessionUser().catch(() => null);
  if (user) {
    const pref =
      theme === "light"
        ? ThemePreference.LIGHT
        : theme === "dark"
          ? ThemePreference.DARK
          : ThemePreference.SYSTEM;
    await db.user.update({
      where: { id: user.id },
      data: { themePreference: pref },
    });
  }

  const res = NextResponse.json({ ok: true, theme });
  if (theme === "system") {
    res.cookies.set("theme", "", {
      path: "/",
      maxAge: 0,
      sameSite: "lax",
    });
  } else {
    res.cookies.set("theme", theme, {
      path: "/",
      maxAge: 365 * 24 * 60 * 60,
      sameSite: "lax",
      httpOnly: false,
    });
  }
  return res;
}
