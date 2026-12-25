import fs from "fs";
import path from "path";

let cachedHtml: string | null = null;

function loadCertificateHtml(): string {
  if (cachedHtml) return cachedHtml;
  const htmlPath = path.join(process.cwd(), "src", "templates", "certificate.html");
  cachedHtml = fs.readFileSync(htmlPath, "utf8");
  return cachedHtml;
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

export interface CertificateRenderInput {
  studentName: string;
  score: number;
  total: number;
  certificateNumber: string;
}

export function renderSelfContainedCertificateHtml(input: CertificateRenderInput): string {
  const safeScore = Math.max(0, Math.round(input.score));
  const safeTotal = Math.max(1, Math.round(input.total));
  const safeName = String(input.studentName || "");
  const safeNumber = String(input.certificateNumber || "");

  return loadCertificateHtml()
    .replace(
      /const\s+QUESTION_BANK_SIZE\s*=\s*\d+;/,
      `const QUESTION_BANK_SIZE = ${safeTotal};`
    )
    .replace(
      /const\s+CERT\s*=\s*\{[\s\S]*?\};/,
      `const CERT = {\n  recipientName: ${escapeJsString(safeName)},\n  score: ${safeScore},\n  total: QUESTION_BANK_SIZE,\n  certificateNumber: ${escapeJsString(safeNumber)}\n};`
    )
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
}
