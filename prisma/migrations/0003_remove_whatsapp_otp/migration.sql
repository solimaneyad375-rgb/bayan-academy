-- Remove WhatsApp OTP & pending verification schema artifacts
UPDATE "User" SET "status" = 'ACTIVE' WHERE "status"::text = 'PENDING_VERIFICATION';

DELETE FROM "RateLimitCounter" WHERE "key" LIKE 'otp_%';

DROP TABLE IF EXISTS "OtpCode" CASCADE;
DROP TYPE IF EXISTS "OtpPurpose";

ALTER TABLE "User" DROP COLUMN IF EXISTS "phoneVerifiedAt";

ALTER TABLE "User" ALTER COLUMN "status" DROP DEFAULT;
CREATE TYPE "UserStatus_new" AS ENUM ('ACTIVE', 'SUSPENDED');
ALTER TABLE "User"
  ALTER COLUMN "status" TYPE "UserStatus_new"
  USING ("status"::text::"UserStatus_new");
DROP TYPE "UserStatus";
ALTER TYPE "UserStatus_new" RENAME TO "UserStatus";
ALTER TABLE "User" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
