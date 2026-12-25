import React from "react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AttemptStatus, ExamStatus } from "@prisma/client";
import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { closeExpiredAttempts, ensureCandidateProfile } from "@/lib/exam";
import { formatCertificateScore, formatExamScore } from "@/lib/score-format";
import { TopBar } from "@/components/ui/TopBar";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { AwardIcon, ChevronBackIcon, ClockIcon, ExamIcon } from "@/components/ui/Icons";
import { StartExamButton } from "@/components/app/StartExamButton";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const profile = user.candidateProfile ?? (await ensureCandidateProfile(user.id));

  const [publishedExams, attempts, certificates] = await Promise.all([
    db.exam.findMany({
      where: { status: ExamStatus.PUBLISHED },
      select: {
        id: true,
        title: true,
        description: true,
        durationMinutes: true,
        _count: { select: { questions: true } },
      },
      orderBy: { publishedAt: "desc" },
    }),
    db.examAttempt.findMany({
      where: { candidateId: profile.id },
      select: {
        id: true,
        examId: true,
        status: true,
        expiresAt: true,
        retakeAllowed: true,
        totalScore: true,
        correctCount: true,
        totalQuestions: true,
        maxPossibleScore: true,
        passed: true,
        exam: {
          select: {
            title: true,
            durationMinutes: true,
            _count: { select: { questions: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    db.certificate.findMany({
      where: { candidateId: profile.id, status: "ISSUED" },
      select: {
        id: true,
        examTitle: true,
        scorePercentage: true,
        serialNumber: true,
        verificationCode: true,
        candidateName: true,
        partnerName: true,
      },
      orderBy: { issuedAt: "desc" },
      take: 1,
    }),
  ]);

  const now = new Date();
  const hasExpired = attempts.some(
    (a) => a.status === AttemptStatus.IN_PROGRESS && a.expiresAt && a.expiresAt <= now
  );
  if (hasExpired) {
    await closeExpiredAttempts({ candidateId: profile.id });
  }

  const inProgressAttempt = attempts.find(
    (a) => a.status === AttemptStatus.IN_PROGRESS || a.status === AttemptStatus.NOT_STARTED
  );
  const completedExamIds = new Set(
    attempts
      .filter((a) => (a.status === AttemptStatus.GRADED || a.status === AttemptStatus.PENDING_GRADING) && !a.retakeAllowed)
      .map((a) => a.examId)
  );
  const nextAvailableExam = publishedExams.find((ex) => !completedExamIds.has(ex.id));
  const latestAttempt = attempts[0];
  const latestCert = certificates[0];

  return (
    <div className="pb-[88px]">
      <TopBar title="الرئيسية" logoHref="/home" />

      <main className="bayan-container py-6">
        <div className="mx-auto flex max-w-[760px] flex-col gap-5">
          {/* Greeting */}
          <section>
            <p className="type-label m-0" style={{ color: "var(--accent-text)" }}>
              أهلًا بك
            </p>
            <h1 className="type-d2 m-0 mt-1" style={{ color: "var(--ink)" }}>
              {user.fullName}
            </h1>
          </section>

          {/* Primary Current / Next Exam Card (Never Empty) */}
          {inProgressAttempt ? (
            <Card
              leadingAccent
              eyebrow={inProgressAttempt.status === AttemptStatus.IN_PROGRESS ? "امتحان قيد التنفيذ" : "الامتحان القادم"}
              title={inProgressAttempt.exam.title}
              body={`المدة ${inProgressAttempt.exam.durationMinutes} دقيقة · ${inProgressAttempt.exam._count.questions} سؤالًا`}
              footer={
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Chip tone={inProgressAttempt.status === AttemptStatus.IN_PROGRESS ? "warn" : "ok"}>
                    {inProgressAttempt.status === AttemptStatus.IN_PROGRESS ? "قيد التنفيذ" : "متاح"}
                  </Chip>
                  <Button
                    variant="primary"
                    href={
                      inProgressAttempt.status === AttemptStatus.IN_PROGRESS
                        ? `/exam/${inProgressAttempt.id}`
                        : `/exam/${inProgressAttempt.id}/intro`
                    }
                  >
                    {inProgressAttempt.status === AttemptStatus.IN_PROGRESS ? "متابعة الامتحان" : "ابدأ الامتحان"}
                  </Button>
                </div>
              }
            />
          ) : nextAvailableExam ? (
            <Card
              leadingAccent
              eyebrow="الامتحان المتاح"
              title={nextAvailableExam.title}
              body={nextAvailableExam.description || "امتحان تأهيل معلمات اللغة العربية لغير الناطقين بها."}
              footer={
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Chip tone="ok">متاح</Chip>
                    <span className="type-body-s flex items-center gap-1 tabular-nums" style={{ color: "var(--muted)" }}>
                      <ClockIcon size={16} />
                      <span>{nextAvailableExam.durationMinutes} دقيقة</span>
                    </span>
                    <span className="type-body-s tabular-nums" style={{ color: "var(--muted)" }}>
                      {nextAvailableExam._count.questions} سؤالًا
                    </span>
                  </div>
                  <StartExamButton examId={nextAvailableExam.id} label="ابدأ الامتحان" />
                </div>
              }
            />
          ) : latestAttempt ? (
            <Card
              leadingAccent
              eyebrow="آخر امتحان"
              title={latestAttempt.exam.title}
              body={
                latestAttempt.status === AttemptStatus.PENDING_GRADING
                  ? "تتم مراجعة الأسئلة المقالية حاليًا."
                  : `النتيجة المسجلة: ${formatExamScore({
                      examId: latestAttempt.examId,
                      totalScore: latestAttempt.totalScore,
                      correctCount: latestAttempt.correctCount,
                      totalQuestions: latestAttempt.totalQuestions,
                      maxPossibleScore: latestAttempt.maxPossibleScore,
                    })}`
              }
              footer={
                <div className="flex items-center justify-between gap-3">
                  <Chip
                    tone={
                      latestAttempt.status === AttemptStatus.PENDING_GRADING
                        ? "warn"
                        : latestAttempt.passed
                          ? "ok"
                          : "danger"
                    }
                  >
                    {latestAttempt.status === AttemptStatus.PENDING_GRADING
                      ? "قيد المراجعة"
                      : latestAttempt.passed
                        ? "ناجحة"
                        : "لم تجتز"}
                  </Chip>
                  <Button variant="secondary" href={`/exam/${latestAttempt.id}/result`}>
                    عرض النتيجة
                  </Button>
                </div>
              }
            />
          ) : (
            <Card
              leadingAccent
              eyebrow="حالة الامتحانات"
              title="لا توجد امتحانات منشورة حاليًا"
              body="سيظهر هنا الامتحان فور نشره من الأكاديمية."
              footer={
                <Button variant="secondary" href="/exams">
                  الانتقال إلى الامتحانات
                </Button>
              }
            />
          )}

          {/* Last Certificate Card */}
          {latestCert ? (
            <Card
              eyebrow="آخر شهادة"
              title={latestCert.examTitle}
              body={`الدرجة: ${formatCertificateScore({
                scorePercentage: latestCert.scorePercentage,
                serialNumber: latestCert.serialNumber,
              })} · الرقم التسلسلي: ${latestCert.serialNumber}`}
              footer={
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Chip tone="gold">صدرت الشهادة</Chip>
                    <span className="ltr-inline type-micro tabular-nums" dir="ltr" style={{ color: "var(--muted)" }}>
                      {latestCert.verificationCode}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="gold" href={`/certificate/${latestCert.id}`}>
                      عرض وطباعة الشهادة
                    </Button>
                    <Button variant="secondary" href={`/certificates/${latestCert.id}`}>
                      التفاصيل
                    </Button>
                  </div>
                </div>
              }
            >
              {/* Compact Certificate Thumbnail Preview */}
              <div
                className="mt-4 flex items-center gap-3 p-3"
                style={{
                  backgroundColor: "var(--bg)",
                  border: "1px solid var(--accent-soft)",
                  borderRadius: "14px",
                }}
              >
                <Image
                  src="/logo.webp"
                  alt="شعار أكاديمية بيان"
                  width={42}
                  height={42}
                  className="h-10 w-10 shrink-0 object-contain"
                />
                <div className="min-w-0">
                  <div className="font-cert text-[18px] leading-[26px]" style={{ color: "var(--ink)" }}>
                    {latestCert.candidateName}
                  </div>
                  <div className="type-micro" style={{ color: "var(--muted)" }}>
                    أكاديمية بيان · {latestCert.partnerName}
                  </div>
                </div>
              </div>
            </Card>
          ) : null}

          {/* Two Quick Links */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Link
              href="/exams"
              className="bayan-card flex items-center justify-between no-underline transition-colors hover:bg-[var(--surface-2)]"
            >
              <div className="flex items-center gap-3">
                <span style={{ color: "var(--brand)" }}>
                  <ExamIcon size={22} />
                </span>
                <div>
                  <div className="type-t2" style={{ color: "var(--ink)" }}>
                    الامتحانات
                  </div>
                  <div className="type-micro" style={{ color: "var(--muted)" }}>
                    المتاح والمكتمل
                  </div>
                </div>
              </div>
              <span style={{ color: "var(--muted)" }}>
                <ChevronBackIcon size={20} />
              </span>
            </Link>

            <Link
              href="/certificates"
              className="bayan-card flex items-center justify-between no-underline transition-colors hover:bg-[var(--surface-2)]"
            >
              <div className="flex items-center gap-3">
                <span style={{ color: "var(--accent-text)" }}>
                  <AwardIcon size={22} />
                </span>
                <div>
                  <div className="type-t2" style={{ color: "var(--ink)" }}>
                    الشهادات
                  </div>
                  <div className="type-micro" style={{ color: "var(--muted)" }}>
                    تنزيل PDF أو صورة
                  </div>
                </div>
              </div>
              <span style={{ color: "var(--muted)" }}>
                <ChevronBackIcon size={20} />
              </span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
