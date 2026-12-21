import { NextResponse } from "next/server";
import crypto from "crypto";
import * as XLSX from "xlsx";
import { CandidateStatus, ExamStatus, StudiedTafl, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { canManageCandidates, getSession, hashPassword } from "@/lib/auth";
import { generateNextFileNumber } from "@/lib/scoring";

export async function POST(req: Request) {
  const session = await getSession();
  if (!session || !canManageCandidates(session.role)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "يرجى اختيار ملف Excel أو CSV" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const workbook = XLSX.read(buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

    if (rows.length === 0) {
      return NextResponse.json({ error: "الملف فارغ ولا يحتوي على صفوف." }, { status: 400 });
    }

    const targetExam =
      (await prisma.exam.findFirst({ where: { status: ExamStatus.PUBLISHED } })) ??
      (await prisma.exam.findFirst());

    if (!targetExam) {
      return NextResponse.json({ error: "لا يوجد امتحان متاح للربط." }, { status: 400 });
    }

    const defaultHash = await hashPassword(crypto.randomBytes(12).toString("base64url"));
    let createdCount = 0;
    let skippedCount = 0;

    for (const row of rows) {
      const fullName = String(
        row["الاسم"] ?? row["الاسم الكامل"] ?? row["fullName"] ?? row["name"] ?? ""
      ).trim();
      const email = String(
        row["البريد الإلكتروني"] ?? row["البريد"] ?? row["email"] ?? ""
      )
        .trim()
        .toLowerCase();
      const whatsapp = String(
        row["الموبايل"] ?? row["الواتساب"] ?? row["phone"] ?? row["whatsapp"] ?? ""
      ).trim();
      const qualification = String(
        row["المؤهل الدراسي"] ?? row["qualification"] ?? "بكالوريوس"
      ).trim();
      const countryCity = String(
        row["الدولة / المدينة"] ?? row["countryCity"] ?? "مصر – القاهرة"
      ).trim();

      if (!fullName || !email || !whatsapp) {
        skippedCount++;
        continue;
      }

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        skippedCount++;
        continue;
      }

      const fileNumber = await generateNextFileNumber();
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            fullName,
            email,
            phone: whatsapp,
            passwordHash: defaultHash,
            role: UserRole.CANDIDATE,
            isActive: true,
          },
        });
        await tx.candidateProfile.create({
          data: {
            userId: user.id,
            examId: targetExam.id,
            fileNumber,
            batchName: targetExam.batchLabel,
            whatsapp,
            qualification,
            countryCity,
            studiedTaflCourse: StudiedTafl.YES,
            pledgeAccepted: true,
            status: CandidateStatus.APPROVED,
            accessToken: crypto.randomBytes(16).toString("hex"),
            approvedAt: new Date(),
          },
        });
      });
      createdCount++;
    }

    return NextResponse.json({
      message: `تم استيراد ${createdCount} متقدمة بنجاح${skippedCount > 0 ? ` (وتخطي ${skippedCount} صف مكرر أو ناقص)` : ""}.`,
      createdCount,
      skippedCount,
    });
  } catch (err) {
    console.error("Candidate import error:", err);
    return NextResponse.json({ error: "تعذر قراءة ملف Excel." }, { status: 500 });
  }
}
