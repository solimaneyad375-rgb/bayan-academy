import crypto from "crypto";
import fs from "fs";
import path from "path";
import React from "react";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import {
  Document,
  Font,
  Image as PdfImage,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { CertificateStatus } from "@prisma/client";
import { db } from "./db";
import { uploadCertificateAsset } from "./storage";
import { formatCertificateScore } from "./score-format";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/**
 * Generates an unguessable 12-character RFC-4648 base32 verification code.
 */
export function generateVerificationCode(): string {
  const bytes = crypto.randomBytes(12);
  let out = "";
  for (let i = 0; i < 12; i++) {
    out += BASE32_ALPHABET[bytes[i]! % 32];
  }
  return out;
}

export async function generateNextSerialNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `BC-${year}-`;
  const existing = await db.certificate.findMany({
    where: { serialNumber: { startsWith: prefix } },
    select: { serialNumber: true },
  });

  let maxNum = 0;
  for (const row of existing) {
    const parsed = Number.parseInt(row.serialNumber.slice(prefix.length), 10);
    if (Number.isInteger(parsed) && parsed > maxNum) {
      maxNum = parsed;
    }
  }

  return `${prefix}${String(maxNum + 1).padStart(6, "0")}`;
}

function getFontPath(filename: string): string {
  return path.join(process.cwd(), "public", "fonts", filename);
}

function getLogoDataUri(): string {
  const logoPath = path.join(process.cwd(), "public", "logo.png");
  const buf = fs.readFileSync(logoPath);
  return `data:image/png;base64,${buf.toString("base64")}`;
}

let fontsRegistered = false;
function ensurePdfFontsRegistered() {
  if (fontsRegistered) return;
  Font.register({
    family: "Amiri",
    src: getFontPath("Amiri-Regular.ttf"),
  });
  const elMessiriPath = getFontPath("ElMessiri.ttf");
  const alexandriaPath = getFontPath("Alexandria.ttf");
  Font.register({
    family: "ElMessiri",
    src: fs.existsSync(elMessiriPath) ? elMessiriPath : getFontPath("Amiri-Regular.ttf"),
  });
  Font.register({
    family: "Alexandria",
    src: fs.existsSync(alexandriaPath) ? alexandriaPath : getFontPath("Amiri-Regular.ttf"),
  });
  fontsRegistered = true;
}

function formatArabicDate(date: Date): string {
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export interface CertificateRenderData {
  candidateName: string;
  examTitle: string;
  scorePercentage: number;
  issuedAt: Date;
  directorName: string;
  directorTitle: string;
  partnerName: string;
  serialNumber: string;
  verificationCode: string;
  verifyOrigin: string;
}

const pdfStyles = StyleSheet.create({
  page: {
    backgroundColor: "#FBF6E9",
    padding: 24,
    fontFamily: "Amiri",
    color: "#14202B",
  },
  outerBorder: {
    flex: 1,
    border: "2pt solid #C09351",
    padding: 6,
  },
  innerBorder: {
    flex: 1,
    border: "1pt solid #C09351",
    backgroundColor: "#FFFFFF",
    paddingVertical: 28,
    paddingHorizontal: 48,
    alignItems: "center",
    justifyContent: "space-between",
  },
  logo: {
    width: 78,
    height: 78,
    objectFit: "contain",
  },
  academyTitle: {
    fontFamily: "ElMessiri",
    fontSize: 22,
    color: "#16324F",
    marginTop: 6,
    textAlign: "center",
  },
  academySub: {
    fontFamily: "Alexandria",
    fontSize: 11,
    color: "#6E6A5E",
    marginTop: 2,
    textAlign: "center",
  },
  introLine: {
    fontFamily: "Amiri",
    fontSize: 18,
    color: "#4A5460",
    marginTop: 14,
    textAlign: "center",
  },
  candidateName: {
    fontFamily: "Amiri",
    fontSize: 36,
    color: "#0E1F30",
    marginTop: 6,
    marginBottom: 8,
    textAlign: "center",
  },
  goldRule: {
    width: 140,
    height: 2,
    backgroundColor: "#C09351",
    marginBottom: 12,
  },
  bodySentence: {
    fontFamily: "Amiri",
    fontSize: 16,
    lineHeight: 1.7,
    color: "#14202B",
    textAlign: "center",
    maxWidth: 580,
  },
  dateText: {
    fontFamily: "Alexandria",
    fontSize: 12,
    color: "#4A5460",
    marginTop: 10,
    textAlign: "center",
  },
  sigRow: {
    width: "100%",
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 18,
    paddingHorizontal: 30,
  },
  sigBlock: {
    width: 210,
    alignItems: "center",
  },
  sigLine: {
    width: 150,
    height: 1,
    backgroundColor: "#D6CBB2",
    marginBottom: 6,
  },
  sigTitle: {
    fontFamily: "Alexandria",
    fontSize: 11,
    color: "#16324F",
    textAlign: "center",
  },
  sigSub: {
    fontFamily: "Alexandria",
    fontSize: 9.5,
    color: "#6E6A5E",
    textAlign: "center",
  },
  sealBox: {
    width: 78,
    height: 78,
    borderRadius: 39,
    border: "1.5pt dashed #C09351",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FBF6E9",
  },
  sealText: {
    fontFamily: "ElMessiri",
    fontSize: 10,
    color: "#8A6A2F",
    textAlign: "center",
  },
  footerMeta: {
    width: "100%",
    borderTop: "1pt solid #E7E0CE",
    paddingTop: 10,
    marginTop: 12,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerText: {
    fontFamily: "Alexandria",
    fontSize: 9,
    color: "#6E6A5E",
  },
});

export async function renderCertificatePdf(data: CertificateRenderData): Promise<Buffer> {
  ensurePdfFontsRegistered();
  const logoSrc = getLogoDataUri();
  const formattedDate = formatArabicDate(data.issuedAt);
  const scoreLabel = formatCertificateScore({
    scorePercentage: data.scorePercentage,
    serialNumber: data.serialNumber,
  });

  const doc = React.createElement(
    Document,
    {
      title: `شهادة إتمام - ${data.candidateName}`,
      author: "أكاديمية بيان",
    },
    React.createElement(
      Page,
      { size: "A4", orientation: "landscape", style: pdfStyles.page },
      React.createElement(
        View,
        { style: pdfStyles.outerBorder },
        React.createElement(
          View,
          { style: pdfStyles.innerBorder },
          React.createElement(
            View,
            { style: { alignItems: "center" } },
            React.createElement(PdfImage, { src: logoSrc, style: pdfStyles.logo }),
            React.createElement(Text, { style: pdfStyles.academyTitle }, "أكاديمية بيان"),
            React.createElement(
              Text,
              { style: pdfStyles.academySub },
              "لتأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها"
            )
          ),
          React.createElement(
            View,
            { style: { alignItems: "center" } },
            React.createElement(Text, { style: pdfStyles.introLine }, "تشهد بأن"),
            React.createElement(Text, { style: pdfStyles.candidateName }, data.candidateName),
            React.createElement(View, { style: pdfStyles.goldRule }),
            React.createElement(
              Text,
              { style: pdfStyles.bodySentence },
              `قد أتمّت بنجاح «${data.examTitle}» بدرجة ${scoreLabel} وفق معايير التقييم المعتمدة لدى الأكاديمية.`
            ),
            React.createElement(Text, { style: pdfStyles.dateText }, `صدر في ${formattedDate}`)
          ),
          React.createElement(
            View,
            { style: { width: "100%" } },
            React.createElement(
              View,
              { style: pdfStyles.sigRow },
              React.createElement(
                View,
                { style: pdfStyles.sigBlock },
                React.createElement(View, { style: pdfStyles.sigLine }),
                React.createElement(Text, { style: pdfStyles.sigTitle }, data.directorName),
                React.createElement(Text, { style: pdfStyles.sigSub }, data.directorTitle)
              ),
              React.createElement(
                View,
                { style: pdfStyles.sealBox },
                React.createElement(Text, { style: pdfStyles.sealText }, "شهادة\nمعتمدة")
              ),
              React.createElement(
                View,
                { style: pdfStyles.sigBlock },
                React.createElement(View, { style: pdfStyles.sigLine }),
                React.createElement(Text, { style: pdfStyles.sigTitle }, data.partnerName),
                React.createElement(Text, { style: pdfStyles.sigSub }, "الشريك الأكاديمي")
              )
            ),
            React.createElement(
              View,
              { style: pdfStyles.footerMeta },
              React.createElement(
                Text,
                { style: pdfStyles.footerText },
                `الرقم التسلسلي: ${data.serialNumber}  ·  كود التحقق: ${data.verificationCode}`
              ),
              React.createElement(
                Text,
                { style: pdfStyles.footerText },
                `${data.verifyOrigin}/c/${data.verificationCode}`
              )
            )
          )
        )
      )
    )
  );

  const out = await renderToBuffer(doc);
  return Buffer.from(out);
}

export async function renderCertificatePng(data: CertificateRenderData): Promise<Buffer> {
  const logoSrc = getLogoDataUri();
  const formattedDate = formatArabicDate(data.issuedAt);
  const scoreLabel = formatCertificateScore({
    scorePercentage: data.scorePercentage,
    serialNumber: data.serialNumber,
  });

  const amiriBuf = fs.readFileSync(getFontPath("Amiri-Regular.ttf"));
  const elMessiriPath = fs.existsSync(getFontPath("ElMessiri.ttf"))
    ? getFontPath("ElMessiri.ttf")
    : getFontPath("Amiri-Regular.ttf");
  const alexandriaPath = fs.existsSync(getFontPath("Alexandria.ttf"))
    ? getFontPath("Alexandria.ttf")
    : getFontPath("Amiri-Regular.ttf");

  const elMessiriBuf = fs.readFileSync(elMessiriPath);
  const alexandriaBuf = fs.readFileSync(alexandriaPath);

  const width = 2000;
  const height = 1414;

  const element = React.createElement(
    "div",
    {
      style: {
        width: "2000px",
        height: "1414px",
        boxSizing: "border-box",
        backgroundColor: "#FBF6E9",
        padding: "42px",
        display: "flex",
        direction: "rtl",
        fontFamily: "Amiri",
      },
    },
    React.createElement(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          border: "4px solid #C09351",
          padding: "12px",
          display: "flex",
        },
      },
      React.createElement(
        "div",
        {
          style: {
            width: "100%",
            height: "100%",
            boxSizing: "border-box",
            border: "2px solid #C09351",
            backgroundColor: "#FFFFFF",
            padding: "40px 84px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
          },
        },
        // Header with Logo
        React.createElement(
          "div",
          { style: { display: "flex", flexDirection: "column", alignItems: "center" } },
          React.createElement("img", {
            src: logoSrc,
            width: 140,
            height: 140,
            style: { objectFit: "contain" },
          }),
          React.createElement(
            "div",
            {
              style: {
                fontFamily: "ElMessiri",
                fontSize: "48px",
                color: "#16324F",
                marginTop: "10px",
              },
            },
            "أكاديمية بيان"
          ),
          React.createElement(
            "div",
            {
              style: {
                fontFamily: "Alexandria",
                fontSize: "22px",
                color: "#6E6A5E",
                marginTop: "4px",
              },
            },
            "لتأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها"
          )
        ),
        // Body
        React.createElement(
          "div",
          { style: { display: "flex", flexDirection: "column", alignItems: "center" } },
          React.createElement(
            "div",
            { style: { fontFamily: "Amiri", fontSize: "34px", color: "#4A5460" } },
            "تشهد بأن"
          ),
          React.createElement(
            "div",
            {
              style: {
                fontFamily: "Amiri",
                fontSize: "78px",
                color: "#0E1F30",
                marginTop: "4px",
                marginBottom: "12px",
              },
            },
            data.candidateName
          ),
          React.createElement("div", {
            style: { width: "260px", height: "4px", backgroundColor: "#C09351", marginBottom: "22px" },
          }),
          React.createElement(
            "div",
            {
              style: {
                fontFamily: "Amiri",
                fontSize: "32px",
                color: "#14202B",
                textAlign: "center",
                maxWidth: "1400px",
                lineHeight: 1.5,
              },
            },
            `قد أتمّت بنجاح «${data.examTitle}» بدرجة ${scoreLabel} وفق معايير التقييم المعتمدة لدى الأكاديمية.`
          ),
          React.createElement(
            "div",
            {
              style: {
                fontFamily: "Alexandria",
                fontSize: "22px",
                color: "#4A5460",
                marginTop: "14px",
              },
            },
            `صدر في ${formattedDate}`
          )
        ),
        // Signatures & Verification
        React.createElement(
          "div",
          { style: { width: "100%", display: "flex", flexDirection: "column" } },
          React.createElement(
            "div",
            {
              style: {
                width: "100%",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                padding: "0 40px",
              },
            },
            React.createElement(
              "div",
              { style: { display: "flex", flexDirection: "column", alignItems: "center", width: "400px" } },
              React.createElement("div", {
                style: { width: "260px", height: "2px", backgroundColor: "#D6CBB2", marginBottom: "10px" },
              }),
              React.createElement(
                "div",
                { style: { fontFamily: "Alexandria", fontSize: "24px", color: "#16324F" } },
                data.directorName
              ),
              React.createElement(
                "div",
                { style: { fontFamily: "Alexandria", fontSize: "18px", color: "#6E6A5E", marginTop: "4px" } },
                data.directorTitle
              )
            ),
            React.createElement(
              "div",
              {
                style: {
                  width: "126px",
                  height: "126px",
                  borderRadius: "63px",
                  border: "3px dashed #C09351",
                  backgroundColor: "#FBF6E9",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: "ElMessiri",
                  fontSize: "22px",
                  color: "#8A6A2F",
                },
              },
              "معتمدة"
            ),
            React.createElement(
              "div",
              { style: { display: "flex", flexDirection: "column", alignItems: "center", width: "400px" } },
              React.createElement("div", {
                style: { width: "260px", height: "2px", backgroundColor: "#D6CBB2", marginBottom: "10px" },
              }),
              React.createElement(
                "div",
                { style: { fontFamily: "Alexandria", fontSize: "24px", color: "#16324F" } },
                data.partnerName
              ),
              React.createElement(
                "div",
                { style: { fontFamily: "Alexandria", fontSize: "18px", color: "#6E6A5E", marginTop: "4px" } },
                "الشريك الأكاديمي"
              )
            )
          ),
          React.createElement(
            "div",
            {
              style: {
                width: "100%",
                borderTop: "2px solid #E7E0CE",
                marginTop: "22px",
                paddingTop: "14px",
                display: "flex",
                justifyContent: "space-between",
                fontFamily: "Alexandria",
                fontSize: "18px",
                color: "#6E6A5E",
              },
            },
            React.createElement("div", null, `${data.serialNumber}  ·  ${data.verificationCode}`),
            React.createElement("div", null, `${data.verifyOrigin}/c/${data.verificationCode}`)
          )
        )
      )
    )
  );

  const svg = await satori(element, {
    width,
    height,
    fonts: [
      { name: "Amiri", data: amiriBuf, weight: 400, style: "normal" },
      { name: "ElMessiri", data: elMessiriBuf, weight: 600, style: "normal" },
      { name: "Alexandria", data: alexandriaBuf, weight: 400, style: "normal" },
    ],
  });

  const resvg = new Resvg(svg, { fitTo: { mode: "width", value: 2000 } });
  return Buffer.from(resvg.render().asPng());
}

export async function generateAndStoreCertificateFiles(certificateId: string) {
  const cert = await db.certificate.findUnique({ where: { id: certificateId } });
  if (!cert) throw new Error("Certificate not found");

  const settings = await db.academySettings.findUnique({ where: { id: "default" } });
  const verifyOrigin =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    `https://${settings?.verifyBaseUrl || "bayan-academy-psi.vercel.app"}`;

  const verificationCode = cert.verificationCode || generateVerificationCode();

  const renderData: CertificateRenderData = {
    candidateName: cert.candidateName,
    examTitle: cert.examTitle,
    scorePercentage: cert.scorePercentage,
    issuedAt: cert.issuedAt,
    directorName: cert.issuedByName,
    directorTitle: cert.issuedByTitle,
    partnerName: cert.partnerName,
    serialNumber: cert.serialNumber,
    verificationCode,
    verifyOrigin,
  };

  const [pdfBuffer, pngBuffer] = await Promise.all([
    renderCertificatePdf(renderData),
    renderCertificatePng(renderData),
  ]);

  const pdfKey = `${cert.id}/${cert.serialNumber}-rev${cert.revision}.pdf`;
  const pngKey = `${cert.id}/${cert.serialNumber}-rev${cert.revision}.png`;

  const [storedPdfKey, storedPngKey] = await Promise.all([
    uploadCertificateAsset({
      key: pdfKey,
      bytes: pdfBuffer,
      contentType: "application/pdf",
    }),
    uploadCertificateAsset({
      key: pngKey,
      bytes: pngBuffer,
      contentType: "image/png",
    }),
  ]);

  return db.certificate.update({
    where: { id: cert.id },
    data: {
      verificationCode,
      pdfStorageKey: storedPdfKey,
      pngStorageKey: storedPngKey,
      // Keep bytea backup only if external bucket key isn't available yet, or always null if uploaded to Storage
      pdfData: storedPdfKey ? null : new Uint8Array(pdfBuffer),
      pngData: storedPngKey ? null : new Uint8Array(pngBuffer),
      filesGeneratedAt: new Date(),
    },
  });
}

export async function issueCertificateForAttempt(
  attemptId: string,
  options?: { forceNewRevision?: boolean; generateFiles?: boolean }
) {
  const attempt = await db.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: true,
      candidate: { include: { user: true } },
      certificates: { orderBy: { revision: "desc" } },
    },
  });

  if (!attempt || attempt.passed !== true) {
    return null;
  }

  const latestCert = attempt.certificates[0];
  if (latestCert && !options?.forceNewRevision) {
    return latestCert;
  }

  if (!options?.forceNewRevision) {
    const existingForStudent = await db.certificate.findFirst({
      where: {
        candidateId: attempt.candidateId,
        examId: attempt.examId,
        status: CertificateStatus.ISSUED,
      },
      orderBy: { issuedAt: "desc" },
    });
    if (existingForStudent) {
      return existingForStudent;
    }
  }

  const settings = await db.academySettings.findUnique({
    where: { id: "default" },
    select: { directorName: true, directorTitle: true, partnerName: true },
  });
  const verificationCode = generateVerificationCode();
  const nextRevision = (latestCert?.revision ?? 0) + 1;

  let created: Awaited<ReturnType<typeof db.certificate.create>> | null = null;
  for (let attemptIdx = 0; attemptIdx < 5; attemptIdx++) {
    const serialNumber = await generateNextSerialNumber();
    try {
      created = await db.certificate.create({
        data: {
          serialNumber,
          verificationCode,
          revision: nextRevision,
          candidateId: attempt.candidateId,
          attemptId: attempt.id,
          examId: attempt.examId,
          candidateName: attempt.candidate.user.fullName,
          examTitle: attempt.exam.title,
          batchLabel: attempt.exam.batchLabel,
          scorePercentage: attempt.totalScore,
          issuedAt: new Date(),
          issuedByName: settings?.directorName || "أ. منى الشريف",
          issuedByTitle: settings?.directorTitle || "مديرة الأكاديمية",
          partnerName: settings?.partnerName || "المركز البريطاني للغات",
          status: CertificateStatus.ISSUED,
        },
      });
      break;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "P2002" && attemptIdx < 4) {
        continue;
      }
      throw err;
    }
  }

  if (!created) {
    throw new Error("تعذر توليد رقم شهادة فريد.");
  }

  if (options?.generateFiles === false) {
    return created;
  }

  try {
    return await generateAndStoreCertificateFiles(created.id);
  } catch (err) {
    console.error("[CERT STORAGE WARN]", err);
    return created;
  }
}
