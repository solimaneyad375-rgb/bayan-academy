-- Additive & non-destructive schema evolution for Bayan Academy Spec v2
-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "UserStatus" AS ENUM ('PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "ThemePreference" AS ENUM ('LIGHT', 'DARK', 'SYSTEM');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "OtpPurpose" AS ENUM ('SIGNUP', 'LOGIN');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- Extend existing enums
ALTER TYPE "QuestionType" ADD VALUE IF NOT EXISTS 'MULTIPLE_SELECT';
ALTER TYPE "AttemptStatus" ADD VALUE IF NOT EXISTS 'NOT_STARTED';

-- Alter User
ALTER TABLE "User" ALTER COLUMN "email" DROP NOT NULL;
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "status" "UserStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
  ADD COLUMN IF NOT EXISTS "phoneVerifiedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "themePreference" "ThemePreference" NOT NULL DEFAULT 'SYSTEM',
  ADD COLUMN IF NOT EXISTS "sessionVersion" INTEGER NOT NULL DEFAULT 1;

-- Backfill existing active users to ACTIVE and normalize Egyptian 01XXXXXXXXX phones to +20
UPDATE "User"
SET "status" = CASE WHEN "isActive" = true THEN 'ACTIVE'::"UserStatus" ELSE 'SUSPENDED'::"UserStatus" END,
    "phoneVerifiedAt" = COALESCE("phoneVerifiedAt", "createdAt");

UPDATE "User"
SET "phone" = '+20' || substring("phone" from 2)
WHERE "phone" ~ '^01[0-9]{9}$';

UPDATE "User"
SET "phone" = NULL
WHERE "phone" IS NOT NULL AND "phone" !~ '^\+[0-9]{8,15}$';

DO $$ BEGIN
  CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

-- Create OtpCode
CREATE TABLE IF NOT EXISTS "OtpCode" (
  "id" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "userId" TEXT,
  "purpose" "OtpPurpose" NOT NULL DEFAULT 'SIGNUP',
  "codeHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "usedAt" TIMESTAMP(3),
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "voidedAt" TIMESTAMP(3),
  "ipAddress" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OtpCode_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "OtpCode_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "OtpCode_phone_createdAt_idx" ON "OtpCode"("phone", "createdAt");
CREATE INDEX IF NOT EXISTS "OtpCode_expiresAt_idx" ON "OtpCode"("expiresAt");

-- Create RateLimitCounter
CREATE TABLE IF NOT EXISTS "RateLimitCounter" (
  "key" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  "windowEndsAt" TIMESTAMP(3) NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RateLimitCounter_pkey" PRIMARY KEY ("key")
);

-- Create AuditLog
CREATE TABLE IF NOT EXISTS "AuditLog" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "action" TEXT NOT NULL,
  "phone" TEXT,
  "ipAddress" TEXT,
  "outcome" TEXT NOT NULL,
  "metadataJson" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "AuditLog_action_createdAt_idx" ON "AuditLog"("action", "createdAt");
CREATE INDEX IF NOT EXISTS "AuditLog_phone_createdAt_idx" ON "AuditLog"("phone", "createdAt");

-- Alter Exam default
ALTER TABLE "Exam" ALTER COLUMN "showResultImmediately" SET DEFAULT true;

-- Alter BankQuestion & Question
ALTER TABLE "BankQuestion" ADD COLUMN IF NOT EXISTS "correctOptionsJson" TEXT;
ALTER TABLE "Question" ADD COLUMN IF NOT EXISTS "correctOptionsJson" TEXT;

-- Alter CandidateProfile (allow lightweight OTP signup without pre-bound exam)
ALTER TABLE "CandidateProfile" ALTER COLUMN "examId" DROP NOT NULL;
ALTER TABLE "CandidateProfile" ALTER COLUMN "whatsapp" DROP NOT NULL;
ALTER TABLE "CandidateProfile" ALTER COLUMN "qualification" DROP NOT NULL;
ALTER TABLE "CandidateProfile" ALTER COLUMN "countryCity" DROP NOT NULL;
ALTER TABLE "CandidateProfile" ALTER COLUMN "accessToken" DROP NOT NULL;
ALTER TABLE "CandidateProfile" ALTER COLUMN "status" SET DEFAULT 'APPROVED';

-- Alter ExamAttempt
ALTER TABLE "ExamAttempt" ALTER COLUMN "startedAt" DROP NOT NULL;
ALTER TABLE "ExamAttempt"
  ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "acknowledgedRulesAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "lastSavedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "activeSessionId" TEXT,
  ADD COLUMN IF NOT EXISTS "activeTabId" TEXT,
  ADD COLUMN IF NOT EXISTS "retakeAllowed" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "ExamAttempt_candidateId_examId_idx" ON "ExamAttempt"("candidateId", "examId");

-- Alter AttemptAnswer
ALTER TABLE "AttemptAnswer" ADD COLUMN IF NOT EXISTS "selectedOptionsJson" TEXT;

-- Alter Certificate (drop unique attemptId to allow revisions, add verificationCode + storage keys)
DROP INDEX IF EXISTS "Certificate_attemptId_key";

ALTER TABLE "Certificate"
  ADD COLUMN IF NOT EXISTS "verificationCode" TEXT,
  ADD COLUMN IF NOT EXISTS "revision" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS "pdfStorageKey" TEXT,
  ADD COLUMN IF NOT EXISTS "pngStorageKey" TEXT,
  ADD COLUMN IF NOT EXISTS "pdfData" BYTEA,
  ADD COLUMN IF NOT EXISTS "pngData" BYTEA,
  ADD COLUMN IF NOT EXISTS "filesGeneratedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "Certificate_attemptId_idx" ON "Certificate"("attemptId");

DO $$ BEGIN
  CREATE UNIQUE INDEX "Certificate_verificationCode_key" ON "Certificate"("verificationCode");
EXCEPTION WHEN duplicate_table OR duplicate_object THEN NULL;
END $$;

-- Backfill verificationCode for existing certificates using non-derivable CSPRNG UUID bytes
UPDATE "Certificate"
SET "verificationCode" = substring(translate(upper(replace(gen_random_uuid()::text, '-', '')), '0189', 'WXYZ'), 1, 12)
WHERE "verificationCode" IS NULL;

-- Update AcademySettings defaults for unified footer phone
UPDATE "AcademySettings"
SET "supportWhatsapp" = '010 38379566',
    "academySubtitle" = 'لتأهيل معلمات اللغة العربية',
    "partnerName" = 'المركز البريطاني للغات'
WHERE "id" = 'default';
