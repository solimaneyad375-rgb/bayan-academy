import { NextResponse } from "next/server";
import { getCertificateArtworkJpegBuffer } from "@/lib/certificate-template";

export const runtime = "nodejs";

export async function GET() {
  const bytes = getCertificateArtworkJpegBuffer();
  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
