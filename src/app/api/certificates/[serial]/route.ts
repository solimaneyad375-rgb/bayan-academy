import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  context: { params: Promise<{ serial: string }> }
) {
  const { serial } = await context.params;
  const normalizedSerial = decodeURIComponent(serial).trim();

  const [certificate, settings] = await Promise.all([
    prisma.certificate.findUnique({
      where: { serialNumber: normalizedSerial },
      include: {
        candidate: {
          select: { fileNumber: true, countryCity: true },
        },
        exam: {
          select: { title: true, batchLabel: true },
        },
      },
    }),
    prisma.academySettings.findUnique({ where: { id: "default" } }),
  ]);

  if (!certificate) {
    return NextResponse.json({ error: "لم يتم العثور على شهادة بهذا الرقم." }, { status: 404 });
  }

  return NextResponse.json({ certificate, settings });
}
