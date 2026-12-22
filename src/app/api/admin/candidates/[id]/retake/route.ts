import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const retakeSchema = z.object({
  examId: z.string().min(1),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = retakeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  const latestAttempt = await db.examAttempt.findFirst({
    where: { candidateId: id, examId: parsed.data.examId },
    orderBy: { createdAt: "desc" },
  });

  if (!latestAttempt) {
    return NextResponse.json(
      { error: "لا توجد محاولة سابقة لفتح إعادة محاولة لها." },
      { status: 404 }
    );
  }

  await db.examAttempt.update({
    where: { id: latestAttempt.id },
    data: { retakeAllowed: true },
  });

  await db.auditLog.create({
    data: {
      userId: admin.id,
      action: "ADMIN_OPEN_RETAKE",
      outcome: "SUCCESS",
      metadataJson: JSON.stringify({ candidateId: id, examId: parsed.data.examId }),
    },
  });

  return NextResponse.json({ ok: true });
}
