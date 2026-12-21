import { NextResponse } from "next/server";
import crypto from "crypto";
import { CandidateStatus, ExamStatus, StudiedTafl, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { generateNextFileNumber } from "@/lib/scoring";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const fullName = String(body.fullName || "").trim();
    const whatsapp = String(body.whatsapp || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const qualification = String(body.qualification || "").trim();
    const countryCity = String(body.countryCity || "").trim();
    const studiedRaw = String(body.studiedTaflCourse || "NO");
    const password = String(body.password || "").trim();
    const pledgeAccepted = Boolean(body.pledgeAccepted);

    if (!fullName || !whatsapp || !email || !qualification || !countryCity) {
      return NextResponse.json(
        { error: "يرجى استكمال جميع الحقول المطلوبة." },
        { status: 400 }
      );
    }

    if (!pledgeAccepted) {
      return NextResponse.json(
        { error: "يجب الإقرار بصحة البيانات وبشروط المحاولة الواحدة." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "يرجى إدخال كلمة مرور لا تقل عن 6 أحرف لمتابعة طلبك." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "البريد الإلكتروني مسجل مسبقًا. يمكنك تسجيل الدخول مباشرة." },
        { status: 409 }
      );
    }

    const activeExam =
      (await prisma.exam.findFirst({
        where: { status: ExamStatus.PUBLISHED },
        orderBy: { publishedAt: "desc" },
      })) ?? (await prisma.exam.findFirst({ orderBy: { createdAt: "desc" } }));

    if (!activeExam) {
      return NextResponse.json(
        { error: "لا يوجد امتحان متاح للتسجيل حاليًا." },
        { status: 400 }
      );
    }

    const studiedMap: Record<string, StudiedTafl> = {
      YES: StudiedTafl.YES,
      NO: StudiedTafl.NO,
      STUDYING: StudiedTafl.STUDYING,
    };

    const passwordHash = await hashPassword(password);
    const fileNumber = await generateNextFileNumber();
    const accessToken = crypto.randomBytes(16).toString("hex");

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          fullName,
          email,
          phone: whatsapp,
          passwordHash,
          role: UserRole.CANDIDATE,
          isActive: true,
        },
      });

      const profile = await tx.candidateProfile.create({
        data: {
          userId: user.id,
          examId: activeExam.id,
          fileNumber,
          batchName: activeExam.batchLabel,
          whatsapp,
          qualification,
          countryCity,
          studiedTaflCourse: studiedMap[studiedRaw] ?? StudiedTafl.NO,
          pledgeAccepted: true,
          status: CandidateStatus.NEW,
          accessToken,
        },
      });

      return { user, profile };
    });

    await setSessionCookie({
      userId: created.user.id,
      email: created.user.email,
      fullName: created.user.fullName,
      role: created.user.role,
      candidateId: created.profile.id,
    });

    return NextResponse.json(
      {
        message: "تم إرسال طلب التسجيل بنجاح",
        fileNumber: created.profile.fileNumber,
        candidateId: created.profile.id,
        accessToken: created.profile.accessToken,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Registration error:", err);
    return NextResponse.json(
      { error: "حدث خطأ غير متوقع أثناء إرسال طلب التسجيل." },
      { status: 500 }
    );
  }
}
