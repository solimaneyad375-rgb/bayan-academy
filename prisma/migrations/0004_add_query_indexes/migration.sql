-- Add missing foreign key indexes for fast lookups
CREATE INDEX IF NOT EXISTS "AuditLog_userId_idx" ON "AuditLog"("userId");
CREATE INDEX IF NOT EXISTS "AttemptAnswer_questionId_idx" ON "AttemptAnswer"("questionId");
CREATE INDEX IF NOT EXISTS "Certificate_candidateId_idx" ON "Certificate"("candidateId");
CREATE INDEX IF NOT EXISTS "Certificate_examId_idx" ON "Certificate"("examId");
