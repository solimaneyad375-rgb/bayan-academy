import fs from "fs";
import path from "path";

let cachedTemplate: string | null = null;
let cachedArtworkBuffer: Buffer | null = null;

function loadCertificateTemplate(): string {
  if (cachedTemplate) return cachedTemplate;
  const templatePath = path.join(process.cwd(), "src", "templates", "certificate.html");
  cachedTemplate = fs.readFileSync(templatePath, "utf8");
  return cachedTemplate;
}

export function getCertificateArtworkJpegBuffer(): Buffer {
  if (cachedArtworkBuffer) return cachedArtworkBuffer;
  const html = loadCertificateTemplate();
  const match = html.match(/url\("data:image\/jpeg;base64,([A-Za-z0-9+/=]+)"\)/);
  if (!match?.[1]) {
    throw new Error("Certificate artwork data URI not found in src/templates/certificate.html");
  }
  cachedArtworkBuffer = Buffer.from(match[1], "base64");
  return cachedArtworkBuffer;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeJsString(value: string): string {
  return JSON.stringify(value)
    .replace(/&/g, "\\u0026")
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export interface CertificateTemplateInput {
  studentName: string;
  score: number;
  total: number;
  certificateNumber: string;
}

export function renderSelfContainedCertificateHtml(input: CertificateTemplateInput): string {
  const safeScore = Math.max(0, Math.round(input.score));
  const safeTotal = Math.max(1, Math.round(input.total));
  const safeName = String(input.studentName || "");
  const safeNumber = String(input.certificateNumber || "");

  let html = loadCertificateTemplate();

  // Replace the bank total constant and CERT object values while preserving
  // exact markup, artwork, CSS, and fitToBox script.
  html = html.replace(
    /const\s+QUESTION_BANK_SIZE\s*=\s*\d+;/,
    `const QUESTION_BANK_SIZE = ${safeTotal};`
  );

  html = html.replace(
    /const\s+CERT\s*=\s*\{[\s\S]*?\};/,
    `const CERT = {
  studentName:       ${escapeJsString(safeName)},
  score:             ${safeScore},
  total:             QUESTION_BANK_SIZE,
  certificateNumber: ${escapeJsString(safeNumber)}
};`
  );

  // Also pre-populate the three spans HTML-escaped so both initial HTML
  // and JS textContent contain safe escaped output.
  html = html
    .replace(
      '<span id="cert-name-value" dir="auto"></span>',
      `<span id="cert-name-value" dir="auto">${escapeHtml(safeName)}</span>`
    )
    .replace(
      '<span id="cert-grade-value"></span>',
      `<span id="cert-grade-value">${escapeHtml(`${safeScore} / ${safeTotal}`)}</span>`
    )
    .replace(
      '<span id="cert-number-value"></span>',
      `<span id="cert-number-value">${escapeHtml(safeNumber)}</span>`
    );

  return html;
}
