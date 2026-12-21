import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const token = String(body.token || "").trim();
    if (!token) {
      return NextResponse.json({ error: "رابط الدخول غير مكتمل." }, { status: 400 });
    }

    const profile = await prisma.candidateProfile.findUnique({
      where: { accessToken: token },
      include: { user: true },
    });

    if (!profile || !profile.user.isActive) {
      return NextResponse.json(
        { error: "الرابط غير صالح أو تم إيقافه من الإدارة." },
        { status: 404 }
      );
    }

    await setSessionCookie({
      userId: profile.user.id,
      email: profile.user.email,
      fullName: profile.user.fullName,
      role: profile.user.role,
      candidateId: profile.id,
    });

    return NextResponse.json({
      ok: true,
      fullName: profile.user.fullName,
      status: profile.status,
      redirectTo: "/dashboard",
    });
  } catch (err) {
    console.error("Token auth error:", err);
    return NextResponse.json({ error: "تعذر التحقق من الرابط." }, { status: 500 });
  }
}
