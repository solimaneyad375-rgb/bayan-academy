import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { issueCertificateForAttempt } from "@/lib/certificate";
import { db } from "@/lib/db";

const issueSchema = z.object({
  attemptId: z.string().min(1),
  reissue: z.boolean().optional(),
});

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = issueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
  }

  try {
    const cert = await issueCertificateForAttempt(parsed.data.attemptId, {
      forceNewRevision: Boolean(parsed.data.reissue),
    });

    if (!cert) {
      return NextResponse.json(
        { error: "لا يمكن إصدار شهادة إلا لمحاولة ناجحة ومكتملة." },
        { status: 400 }
      );
    }

    await db.auditLog.create({
      data: {
        userId: admin.id,
        action: parsed.data.reissue ? "ADMIN_REISSUE_CERT" : "ADMIN_ISSUE_CERT",
        outcome: "SUCCESS",
        metadataJson: JSON.stringify({ certificateId: cert.id, revision: cert.revision }),
      },
    });

    return NextResponse.json({ ok: true, certificateId: cert.id, revision: cert.revision });
  } catch (error) {
    console.error("[ADMIN ISSUE CERT ERROR]", error);
    return NextResponse.json({ error: "تعذر إصدار الشهادة." }, { status: 500 });
  }
}
