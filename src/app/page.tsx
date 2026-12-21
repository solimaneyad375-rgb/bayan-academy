"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Info, MessageCircle, ArrowLeft, Lock } from "lucide-react";
import { StudentHeader } from "@/components/layout/StudentHeader";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/ToastProvider";

interface LandingData {
  settings: {
    academyName: string;
    academySubtitle: string;
    partnerName: string;
    partnerTagline: string;
    supportWhatsapp: string;
    currentBatchName: string;
  } | null;
  activeExam: {
    id: string;
    title: string;
    shortTitle: string;
    batchLabel: string;
    durationMinutes: number;
    questionCount: number;
    singleAttemptLocked: boolean;
  } | null;
}

const QUALIFICATIONS = [
  "ليسانس آداب – لغة عربية",
  "بكالوريوس تربية – لغة عربية",
  "بكالوريوس دار العلوم",
  "ليسانس دراسات إسلامية وعربية",
  "ماجستير تعليم العربية لغير الناطقين بها",
  "دبلوم تربوي في تدريس العربية",
  "بكالوريوس / ليسانس تخصص آخر",
  "طالبة جامعية",
];

export default function RegistrationPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [landing, setLanding] = useState<LandingData | null>(null);
  const [supportOpen, setSupportOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [qualification, setQualification] = useState("");
  const [countryCity, setCountryCity] = useState("");
  const [studiedTaflCourse, setStudiedTaflCourse] = useState<"YES" | "NO" | "STUDYING">("YES");
  const [password, setPassword] = useState("");
  const [pledgeAccepted, setPledgeAccepted] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    fileNumber: string;
    accessToken: string;
  } | null>(null);

  useEffect(() => {
    fetch("/api/public/landing")
      .then((r) => r.json())
      .then((data) => setLanding(data))
      .catch(() => {});
  }, []);

  const academyName = landing?.settings?.academyName || "أكاديمية بيان";
  const academySubtitle =
    landing?.settings?.academySubtitle || "لتأهيل معلمات لغير الناطقين باللغة العربية";
  const partnerName = landing?.settings?.partnerName || "British Center for Languages";
  const partnerTagline =
    landing?.settings?.partnerTagline || "Learn. Practice. Communicate. Succeed.";
  const batchLabel = landing?.activeExam?.batchLabel || "الدفعة الرابعة";
  const durationMinutes = landing?.activeExam?.durationMinutes || 60;
  const questionCount = landing?.activeExam?.questionCount || 40;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !whatsapp.trim() || !email.trim() || !qualification || !countryCity.trim()) {
      showToast("يرجى استكمال جميع بيانات التسجيل المطلوبة.", "error");
      return;
    }
    if (password.length < 6) {
      showToast("يرجى إدخال كلمة مرور من 6 أحرف على الأقل.", "error");
      return;
    }
    if (!pledgeAccepted) {
      showToast("يرجى تأكيد الإقرار قبل إرسال طلب التسجيل.", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          whatsapp,
          email,
          qualification,
          countryCity,
          studiedTaflCourse,
          password,
          pledgeAccepted,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "تعذر إرسال الطلب.", "error");
        return;
      }

      setSubmittedResult({
        fileNumber: data.fileNumber,
        accessToken: data.accessToken,
      });
      showToast("تم تسجيل طلبك بنجاح! يمكنك متابعة حالتك من لوحة المتقدمة.");
    } catch {
      showToast("حدث خطأ في الاتصال بالخادم.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F1E5]">
      <StudentHeader
        academyName={academyName}
        academySubtitle={academySubtitle}
        rightLinkText="الدعم"
        onActionClick={() => setSupportOpen(true)}
      />

      {/* Deep Navy Hero Section matching Screenshot 1 */}
      <section className="relative overflow-hidden bg-[#173551] pb-20 pt-9 text-white sm:pt-12">
        {/* Soft subtle radial depth */}
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full opacity-25"
          style={{
            background: "radial-gradient(circle, #304E6A 0%, transparent 70%)",
          }}
        />
        <div className="relative mx-auto max-w-[680px] px-4 text-center sm:px-6">
          <div className="mb-5 flex flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/8 px-4 py-1.5 text-xs font-medium text-white/90">
              <span>بالتعاون مع</span>
              <span dir="ltr" className="font-semibold">
                {partnerName}
              </span>
            </span>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#BA9352]/50 bg-[#BA9352]/15 px-3.5 py-1.5 text-xs font-medium text-[#F6E4C2] transition hover:bg-[#BA9352]/25"
            >
              <Lock className="h-3 w-3" />
              <span>تسجيل الدخول للمسجّلات والإدارة</span>
            </Link>
          </div>

          <h1 className="mx-auto max-w-xl text-[28px] font-bold leading-[1.35] text-white sm:text-[36px]">
            امتحان تأهيل معلمات اللغة العربية لغير الناطقين بها
          </h1>

          <p className="mx-auto mt-3.5 max-w-lg text-sm leading-relaxed text-white/80 sm:text-[15px]">
            امتحان إلكتروني لـ{batchLabel}. سجّلي بياناتك، وهيوصلِك رابط امتحانك الخاص على
            الواتساب بعد اعتماد الطلب.
          </p>

          {/* 3 Stat Cards inside Hero */}
          <div className="mx-auto mt-7 grid max-w-xl grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-2xl border border-white/15 bg-[#304E6A]/60 px-3 py-4 backdrop-blur-sm">
              <div className="text-xl font-bold text-white tabular-nums sm:text-2xl">
                {durationMinutes}
              </div>
              <div className="mt-1 text-xs text-white/75">دقيقة</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-[#304E6A]/60 px-3 py-4 backdrop-blur-sm">
              <div className="text-xl font-bold text-white tabular-nums sm:text-2xl">
                {questionCount}
              </div>
              <div className="mt-1 text-xs text-white/75">سؤالًا</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-[#304E6A]/60 px-3 py-4 backdrop-blur-sm">
              <div className="text-xl font-bold text-white sm:text-2xl">مرة</div>
              <div className="mt-1 text-xs text-white/75">محاولة واحدة</div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Registration Card overlapping Hero */}
      <main className="relative z-10 mx-auto -mt-10 max-w-[600px] px-4 pb-12 sm:px-6">
        <div className="bayan-card p-5 sm:p-8">
          {submittedResult ? (
            <div className="py-4 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF4EE] text-[#236B48]">
                <Check className="h-7 w-7" />
              </div>
              <h2 className="text-xl font-bold text-[#152E47]">
                تم استلام طلب التسجيل بنجاح
              </h2>
              <p className="mt-2 text-sm text-[#767268]">
                رقم ملفك في {batchLabel} هو:
              </p>
              <div
                dir="ltr"
                className="mx-auto mt-3 inline-block rounded-xl border border-[#E5DEC9] bg-[#FEF8EC] px-5 py-2.5 text-lg font-bold text-[#152E47] tabular-nums"
              >
                {submittedResult.fileNumber}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-[#767268]">
                طلبك الآن قيد المراجعة من إدارة الأكاديمية. فور اعتماد الطلب سيصلك رابط
                الامتحان عبر الواتساب، كما يمكنك متابعة حالة طلبك مباشرة من حسابك.
              </p>
              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard")}
                  className="bayan-btn-navy flex flex-1 items-center justify-center gap-2 py-3 text-sm"
                >
                  <span>الانتقال إلى لوحة المتقدمة</span>
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedResult(null);
                    setFullName("");
                    setWhatsapp("");
                    setEmail("");
                    setPassword("");
                  }}
                  className="bayan-btn-outline px-5 py-3 text-sm"
                >
                  تسجيل طلب آخر
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Step 1 Header */}
              <div className="flex items-start gap-3 border-b border-[#EFEAE0] pb-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5F1E5] text-xs font-bold text-[#152E47]">
                  1
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#152E47] sm:text-lg">
                    التسجيل في الامتحان
                  </h2>
                  <p className="text-xs text-[#767268]">دقيقة واحدة وتكوني جاهزة</p>
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                  الاسم الكامل
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="اكتبي اسمك كما هو في البطاقة"
                  className="bayan-input"
                />
              </div>

              {/* WhatsApp + Email */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    رقم الواتساب
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="01xxxxxxxxx"
                    className="bayan-input text-left"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@mail.com"
                    className="bayan-input text-left"
                  />
                </div>
              </div>

              {/* Qualification + Country/City */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    المؤهل الدراسي
                  </label>
                  <select
                    required
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="bayan-input"
                  >
                    <option value="">اختاري من القائمة</option>
                    {QUALIFICATIONS.map((q) => (
                      <option key={q} value={q}>
                        {q}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                    الدولة / المدينة
                  </label>
                  <input
                    type="text"
                    required
                    value={countryCity}
                    onChange={(e) => setCountryCity(e.target.value)}
                    placeholder="مثال: مصر – القاهرة"
                    className="bayan-input"
                  />
                </div>
              </div>

              {/* Studied TAFL radio pills */}
              <div>
                <label className="mb-2 block text-xs font-bold text-[#152E47]">
                  هل درستِ مقررًا في تعليم العربية لغير الناطقين بها؟
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: "YES" as const, label: "نعم" },
                    { value: "NO" as const, label: "لا" },
                    { value: "STUDYING" as const, label: "قيد الدراسة" },
                  ].map((opt) => {
                    const active = studiedTaflCourse === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStudiedTaflCourse(opt.value)}
                        className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "border-[#153149] bg-[#153149] text-white"
                            : "border-[#E3DDD0] bg-white text-[#4A4E48] hover:bg-[#FAF7EE]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Account password */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#152E47]">
                  كلمة المرور (لمتابعة حالة الطلب والدخول للمنصة)
                </label>
                <input
                  type="password"
                  dir="ltr"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="bayan-input text-left"
                />
              </div>

              {/* Pledge Checkbox */}
              <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-xs leading-relaxed text-[#3B424C]">
                <input
                  type="checkbox"
                  checked={pledgeAccepted}
                  onChange={(e) => setPledgeAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#153149] accent-[#153149]"
                />
                <span>
                  أتعهد بأن البيانات صحيحة، وأعلم أن الامتحان{" "}
                  <strong className="text-[#152E47]">بمحاولة واحدة</strong> وأن النتيجة
                  تُعتمد من الأكاديمية.
                </span>
              </label>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="bayan-btn-navy w-full py-3.5 text-sm sm:text-[15px]"
              >
                {submitting ? "جاري إرسال طلب التسجيل..." : "إرسال طلب التسجيل"}
              </button>

              {/* Dashed Ivory Callout */}
              <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-[#D8CFC0] bg-[#FCFAF4] p-3.5 text-xs leading-relaxed text-[#6E695E]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#BA9352]" />
                <span>
                  بعد اعتماد الطلب، بيوصلك رابط امتحانك الخاص على الواتساب. الرابط خاص بك
                  وحدك ولا يصلح لغيرك.
                </span>
              </div>
            </form>
          )}
        </div>

        {/* Partner Co-Branding Card matching Screenshot 1 */}
        <div className="bayan-card mt-5 flex items-center justify-center gap-5 px-6 py-4 sm:gap-8">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <BrandLogo size={50} />
            <span className="text-xs font-bold text-[#152E47]">{academyName}</span>
          </div>
          <span className="text-sm font-medium text-[#9A9386]">×</span>
          <div dir="ltr" className="text-left">
            <div className="text-xs font-bold text-[#152E47] sm:text-sm">
              British Center
            </div>
            <div className="text-xs font-bold text-[#152E47] sm:text-sm">
              for Languages
            </div>
          </div>
        </div>

        {/* Footer matching Screenshot 1 */}
        <footer className="mt-5 text-center text-[11.5px] leading-relaxed text-[#7A746A]">
          <div dir="ltr" className="text-[11px] text-[#9A9386]">
            {partnerTagline}
          </div>
          <p className="mt-2">
            امتحانات الأكاديمية تُعقد بالتعاون مع{" "}
            <span dir="ltr" className="inline-block">
              {partnerName}
            </span>
          </p>
          <p className="mt-0.5">
            عندك سؤال قبل التسجيل؟{" "}
            <button
              type="button"
              onClick={() => setSupportOpen(true)}
              className="font-semibold text-[#152E47] underline decoration-[#BA9352]"
            >
              كلّمينا على الواتساب
            </button>
          </p>
          <p className="mt-1 text-[#8C867A]">
            © 2026 {academyName} – جميع الحقوق محفوظة
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-[11px]">
            <Link href="/login" className="font-semibold text-[#152E47] hover:underline">
              دخول المسجّلات والإدارة
            </Link>
            <span>·</span>
            <Link
              href="/verify/BYN-2026-0418"
              className="font-semibold text-[#152E47] hover:underline"
            >
              التحقق من الشهادات
            </Link>
          </div>
        </footer>
      </main>

      {/* Support Modal */}
      <Modal
        open={supportOpen}
        onClose={() => setSupportOpen(false)}
        title="الدعم الفني والقبول"
        subtitle="فريق أكاديمية بيان جاهز لمساعدتك قبل وأثناء الامتحان"
      >
        <div className="space-y-4 text-sm text-[#3B424C]">
          <div className="rounded-xl border border-[#E5DEC9] bg-[#FEF8EC] p-4">
            <div className="font-bold text-[#152E47]">التواصل عبر الواتساب</div>
            <p className="mt-1 text-xs text-[#767268]">
              للرد على استفسارات التسجيل أو استعادة رابط الامتحان الخاص بك:
            </p>
            <div dir="ltr" className="mt-2 font-bold text-[#152E47] tabular-nums">
              {landing?.settings?.supportWhatsapp || "+201001234567"}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAE4D6] bg-white p-4">
            <div>
              <div className="font-bold text-[#152E47]">مسجّلة بالفعل؟</div>
              <div className="text-xs text-[#767268]">
                ادخلي إلى لوحة المتقدمة لمتابعة طلبك أو بدء الامتحان
              </div>
            </div>
            <Link
              href="/login"
              className="bayan-btn-navy inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>تسجيل الدخول</span>
            </Link>
          </div>
        </div>
      </Modal>
    </div>
  );
}
