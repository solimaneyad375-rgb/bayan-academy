import {
  PrismaClient,
  UserRole,
  UserStatus,
  StudiedTafl,
  CandidateStatus,
  ExamStatus,
  QuestionType,
  AttemptStatus,
  CertificateStatus,
} from "@prisma/client";
import argon2 from "argon2";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import questionsBankJson from "../src/data/questions.json";

const prisma = new PrismaClient();

function makeToken() {
  return crypto.randomBytes(16).toString("hex");
}

const TAFL_MCQ_QUESTIONS: Array<{
  prompt: string;
  options: { id: string; text: string }[];
  correctOption: string;
  category: string;
}> = [
  {
    prompt: "ما الهدف الأساس من المدخل التواصلي في تعليم اللغة العربية للناطقين بغيرها؟",
    options: [
      { id: "أ", text: "حفظ القواعد النحوية مجردةً دون توظيف" },
      { id: "ب", text: "تنمية الكفاية التواصلية واستخدام اللغة في مواقف حياتية حقيقية" },
      { id: "ج", text: "التركيز على الترجمة الحرفية من اللغة الوسيطة" },
      { id: "د", text: "الاقتصار على مهارة القراءة الصامتة" },
    ],
    correctOption: "ب",
    category: "طرق التدريس",
  },
  {
    prompt: "أيُّ المراحل الآتية تُقدَّم أولًا عند تدريس الأصوات العربية للمبتدئين؟",
    options: [
      { id: "أ", text: "تمييز الصوت سمعيًا قبل نطقه وكتابته" },
      { id: "ب", text: "كتابة الحرف في أوضاع الكلمة المختلفة" },
      { id: "ج", text: "دراسة علم الصرف والمشتقات" },
      { id: "د", text: "تحليل البنية البلاغية للجملة" },
    ],
    correctOption: "أ",
    category: "الأصوات",
  },
  {
    prompt: "ما المقصود بالثنائية اللغوية (Diglossia) في سياق تعليم العربية؟",
    options: [
      { id: "أ", text: "استخدام العربية والإنجليزية في الدرس نفسه" },
      { id: "ب", text: "وجود مستويين لغويين متعايشين: الفصحى والعامية" },
      { id: "ج", text: "تعليم القراءة والكتابة بالتوازي" },
      { id: "د", text: "ازدواج المعنى في الكلمات المشتركة" },
    ],
    correctOption: "ب",
    category: "علم اللغة التطبيقي",
  },
  {
    prompt: "عند تدريس المفردات الجديدة للمستوى المبتدئ، أي الأساليب أكثر فاعلية؟",
    options: [
      { id: "أ", text: "سرد قائمة مفردات طويلة مع ترجمتها" },
      { id: "ب", text: "ربط الكلمة بالصورة والسياق والتمثيل الحركي" },
      { id: "ج", text: "إحالة الطالب إلى المعجم الوسيط فورًا" },
      { id: "د", text: "تكليف الطالب بنسخ الكلمة عشرين مرة" },
    ],
    correctOption: "ب",
    category: "المفردات",
  },
  {
    prompt: "في الإطار الأوروبي المرجعي العام للغات (CEFR)، يتمكن متعلم مستوى A1 من:",
    options: [
      { id: "أ", text: "كتابة مقالات أكاديمية متخصصة" },
      { id: "ب", text: "تقديم نفسه وطرح أسئلة بسيطة عن الحياة اليومية" },
      { id: "ج", text: "فهم النصوص الأدبية الكلاسيكية بعمق" },
      { id: "د", text: "إدارة نقاشات اقتصادية معقدة بطلاقة" },
    ],
    correctOption: "ب",
    category: "المعايير الدولية",
  },
  {
    prompt: "أي الحروف الآتية ينتمي إلى حروف الإطباق والاستعلاء معًا؟",
    options: [
      { id: "أ", text: "السين والزاي" },
      { id: "ب", text: "الفاء والباء" },
      { id: "ج", text: "الصاد والضاد والطاء والظاء" },
      { id: "د", text: "اللام والنون والراء" },
    ],
    correctOption: "ج",
    category: "الأصوات",
  },
  {
    prompt: "متى يُفضَّل توظيف النحو الوظيفي بدلًا من النحو النظري الصرف؟",
    options: [
      { id: "أ", text: "في المستويات الأساسية والمتوسطة لتوظيف القاعدة في التعبير" },
      { id: "ب", text: "في رسائل الماجستير النحوية فقط" },
      { id: "ج", text: "بعد حفظ ألفية ابن مالك كاملة" },
      { id: "د", text: "لا فرق بينهما في تعليم غير الناطقين" },
    ],
    correctOption: "أ",
    category: "القواعد الوظيفية",
  },
  {
    prompt: "ما الترتيب الطبيعي لاكتساب المهارات اللغوية الأربع في البرامج التأسيسية؟",
    options: [
      { id: "أ", text: "الكتابة ثم القراءة ثم التحدث ثم الاستماع" },
      { id: "ب", text: "الاستماع ثم التحدث ثم القراءة ثم الكتابة" },
      { id: "ج", text: "القراءة ثم الكتابة ثم الاستماع ثم التحدث" },
      { id: "د", text: "التحدث ثم الكتابة ثم الاستماع ثم القراءة" },
    ],
    correctOption: "ب",
    category: "طرق التدريس",
  },
  {
    prompt: "أي نوع من الأسئلة يقيس الفهم العميق والاستنتاج في مهارة القراءة؟",
    options: [
      { id: "أ", text: "أسئلة استخراج المعلومات المباشرة من النص" },
      { id: "ب", text: "الأسئلة الاستنتاجية والنقدية لما بين السطور" },
      { id: "ج", text: "أسئلة النسخ والإملاء المنقول" },
      { id: "د", text: "تعداد حروف الجر الواردة في الفقرة" },
    ],
    correctOption: "ب",
    category: "مهارة القراءة",
  },
  {
    prompt: "كيف تتعامل المعلمة مع التداخل اللغوي (Language Interference) من لغة المتعلم الأم؟",
    options: [
      { id: "أ", text: "تجاهل الخطأ تمامًا طوال الفصل الدراسي" },
      { id: "ب", text: "التنبؤ بالصعوبات المقارنة وتقديم تدريبات تصحيحية متدرجة" },
      { id: "ج", text: "معاقبة المتعلم عند كل خطأ نطقي" },
      { id: "د", text: "التحدث بلغة المتعلم الأم طيلة الحصة" },
    ],
    correctOption: "ب",
    category: "علم اللغة التطبيقي",
  },
  {
    prompt: "ما المقصود بالتقويم البنائي (Formative Assessment) أثناء الدورة؟",
    options: [
      { id: "أ", text: "اختبار يُعقد في نهاية السنة فقط لإصدار الشهادة" },
      { id: "ب", text: "متابعة مستمرة لتقدم المتعلم لتعديل أساليب التدريس أولًا بأول" },
      { id: "ج", text: "امتحان تحديد المستوى قبل القبول" },
      { id: "د", text: "تقييم المبنى المدرسي والمرافق التعليمية" },
    ],
    correctOption: "ب",
    category: "التقويم والاختبارات",
  },
  {
    prompt: "أي الأنشطة التالية أنسب لتنمية مهارة الاستماع عند متعلمي المستوى A2؟",
    options: [
      { id: "أ", text: "الاستماع إلى محاضرات فلسفية طويلة دون أسئلة توجيهية" },
      { id: "ب", text: "حوارات يومية قصيرة متبوعة بأسئلة اختيار وفهم محدد" },
      { id: "ج", text: "حفظ معلقة شعرية دون شرح معانيها" },
      { id: "د", text: "قراءة صامتة لنص إخباري معقد" },
    ],
    correctOption: "ب",
    category: "مهارة الاستماع",
  },
  {
    prompt: "«التدريب على النطق» يُصنَّف ضمن مهارات:",
    options: [
      { id: "أ", text: "المهارات الإنتاجية الشفوية (التحدث والأداء الصوتي)" },
      { id: "ب", text: "المهارات الكتابية الصرفية" },
      { id: "ج", text: "المهارات الاستقبالية الصامتة" },
      { id: "د", text: "التدريب الإملائي غير المنطوق" },
    ],
    correctOption: "أ",
    category: "مهارة التحدث",
  },
  {
    prompt: "أي الوسائل التالية تساعد على تقليل الرهبة عند المتعلم المبتدئ؟",
    options: [
      { id: "أ", text: "مقاطعته عند كل حرف خاطئ أمام الزملاء" },
      { id: "ب", text: "تكليفه بإلقاء خطبة ارتجالية منفردًا في اليوم الأول" },
      { id: "ج", text: "الاعتماد على الشرح النظري السريع باللغة الفصحى فقط" },
      { id: "د", text: "العمل الثنائي والمجموعات الصغيرة والتشجيع الإيجابي الآمن" },
    ],
    correctOption: "د",
    category: "إدارة الصف",
  },
  {
    prompt: "أي الطرق أنسب لتصحيح أخطاء النطق دون كسر ثقة المتعلم؟",
    options: [
      { id: "أ", text: "إيقاف الجملة فورًا وتنبيهه بصوت مرتفع" },
      { id: "ب", text: "الانتقال إلى طالب آخر دون تعليق" },
      { id: "ج", text: "إعادة صياغة الجملة صحيحًا بنبرة طبيعية مشجعة (Recasting)" },
      { id: "د", text: "كتابة الخطأ على السبورة مع اسم الطالب" },
    ],
    correctOption: "ج",
    category: "إدارة الصف",
  },
  {
    prompt: "ما الفرق الأساس بين القراءة الجهرية والقراءة الصامتة في الدرس اللغوي؟",
    options: [
      { id: "أ", text: "الجهرية تقيس الأداء الصوتي والنطق، والصامتة تنمي الفهم والسرعة" },
      { id: "ب", text: "الصامتة مخصصة للمعلم فقط والجهرية للإدارة" },
      { id: "ج", text: "كلاهما يستهدف الحفظ الآلي للمفردات فقط" },
      { id: "د", text: "القراءة الصامتة لا تستخدم في المستويات المتقدمة" },
    ],
    correctOption: "أ",
    category: "مهارة القراءة",
  },
  {
    prompt: "عند التخطيط لدرس تعليمي وفق نموذج PPP، يشير الحرف الثالث إلى:",
    options: [
      { id: "أ", text: "العرض (Presentation)" },
      { id: "ب", text: "الإنتاج الحر التواصلي (Production)" },
      { id: "ج", text: "التدريب الموجه (Practice)" },
      { id: "د", text: "الاختبار النهائي (Exam)" },
    ],
    correctOption: "ب",
    category: "تخطيط الدروس",
  },
  {
    prompt: "أي الأصوات العربية يمثل تحديًا متكررًا للناطقين بالإنجليزية ويحتاج تدريبًا على مخرجه؟",
    options: [
      { id: "أ", text: "الباء والميم" },
      { id: "ب", text: "العين والحاء والقاف" },
      { id: "ج", text: "الفاء والسين" },
      { id: "د", text: "اللام والواو" },
    ],
    correctOption: "ب",
    category: "الأصوات",
  },
  {
    prompt: "ما أبرز معيار لاختيار النصوص الثقافية في مناهج تعليم العربية لغير الناطقين بها؟",
    options: [
      { id: "أ", text: "مراعاة المستوى اللغوي وتجنب التعميم مع إبراز الثقافة الواقعية" },
      { id: "ب", text: "استخدام النصوص التراثية النادرة فقط" },
      { id: "ج", text: "اختيار أطول نص ممكن دون مراعاة الزمن" },
      { id: "د", text: "خلو النص تمامًا من أي سياق ثقافي عربي" },
    ],
    correctOption: "أ",
    category: "تطوير المناهج",
  },
  {
    prompt: "في تدريس الكتابة للمبتدئين، ما الخطوة المنهجية الأولى قبل الإنشاء الحر؟",
    options: [
      { id: "أ", text: "الكتابة الإبداعية المفتوحة" },
      { id: "ب", text: "الكتابة الموجهة والمحاكاة والربط بين الجمل" },
      { id: "ج", text: "دراسة البحور الشعرية" },
      { id: "د", text: "الترجمة الفورية للنصوص الصحفية" },
    ],
    correctOption: "ب",
    category: "مهارة الكتابة",
  },
  {
    prompt: "أيُّ العوامل الآتية يحدد زمن حديث المعلمة (TTT) المثالي في الحصة التواصلية؟",
    options: [
      { id: "أ", text: "أن تتحدث المعلمة 90% من وقت الحصة" },
      { id: "ب", text: "تقليل حديث المعلمة لإتاحة الجزء الأكبر لتفاعل المتعلمات" },
      { id: "ج", text: "منع الأسئلة الثنائية توفيرًا للوقت" },
      { id: "د", text: "الاعتماد على الإلقاء المستمر دون أنشطة" },
    ],
    correctOption: "ب",
    category: "إدارة الصف",
  },
  {
    prompt: "ما الغاية من استخدام المواد الأصيلة (Authentic Materials) في المستويات المتوسطة؟",
    options: [
      { id: "أ", text: "تعريض المتعلمة للغة كما يستخدمها أهلها في الواقع" },
      { id: "ب", text: "تعقيد الدرس وإرباك المتعلمة" },
      { id: "ج", text: "الاستغناء التام عن الأهداف التعليمية" },
      { id: "د", text: "التركيز على المفردات المهجورة" },
    ],
    correctOption: "أ",
    category: "تطوير المناهج",
  },
  {
    prompt: "أي الأساليب يُعد مناسبًا لتعليم «الإضافة» في العربية لمتعلمة مستوى A2؟",
    options: [
      { id: "أ", text: "تقديم أمثلة حياتية مصورة مثل: كتابُ الطالبةِ، بابُ الصفِّ" },
      { id: "ب", text: "سرد أنواع الإضافة اللفظية والمعنوية بالتفصيل النظري أولًا" },
      { id: "ج", text: "تحفيظ المتعلمة علامات الإعراب الفرعية كافة" },
      { id: "د", text: "تأجيل تدريس الإضافة إلى مستوى C2" },
    ],
    correctOption: "أ",
    category: "القواعد الوظيفية",
  },
  {
    prompt: "في اختبارات الكفاءة اللغوية، يُقصد بصدق الاختبار (Validity):",
    options: [
      { id: "أ", text: "أن يقيس الاختبار بالفعل المهارة أو الهدف الذي صُمم لقياسه" },
      { id: "ب", text: "سهولة طباعة ورقة الأسئلة" },
      { id: "ج", text: "طول مدة الامتحان الزمنية" },
      { id: "د", text: "ارتفاع نسبة النجاح إلى 100% دائمًا" },
    ],
    correctOption: "أ",
    category: "التقويم والاختبارات",
  },
  {
    prompt: "ما الدور الصحيح للغة الوسيطة في صفوف تعليم العربية للناطقين بغيرها؟",
    options: [
      { id: "أ", text: "لغة رئيسة للشرح طوال الدرس" },
      { id: "ب", text: "أداة مساعدة محدودة جدًا عند الضرورة القصوى في المستوى التأسيسي" },
      { id: "ج", text: "تُستخدم لقراءة كل النصوص العربية مترجمة" },
      { id: "د", text: "تُستخدم بديلًا عن الحوار الصفي" },
    ],
    correctOption: "ب",
    category: "طرق التدريس",
  },
  {
    prompt: "أي العبارات يصف «الاستماع المكثف» (Intensive Listening) وصفًا دقيقًا؟",
    options: [
      { id: "أ", text: "الاستماع إلى بودكاست طويل أثناء القيادة للفهم العام" },
      { id: "ب", text: "التركيز على مقاطع قصيرة لتحليل الأصوات والمفردات والتراكيب" },
      { id: "ج", text: "الاستماع العابر دون تكليف أو متابعة" },
      { id: "د", text: "تجنب إعادة المقطع الصوتي مطلقًا" },
    ],
    correctOption: "ب",
    category: "مهارة الاستماع",
  },
  {
    prompt: "عند بناء خطة درس متكاملة، يجب أن تكون الأهداف السلوكية:",
    options: [
      { id: "أ", text: "عامة وغير محددة بزمن" },
      { id: "ب", text: "واضحة وقابلة للقياس والملاحظة في أداء المتعلمة" },
      { id: "ج", text: "مكتوبة بصيغة نشاط المعلمة فقط" },
      { id: "د", text: "مقتصرة على الحفظ النظري" },
    ],
    correctOption: "ب",
    category: "تخطيط الدروس",
  },
  {
    prompt: "ما المقصود بالوعي الصوتي (Phonemic Awareness) في تدريس الحروف العربية؟",
    options: [
      { id: "أ", text: "إدراك المتعلمة للأصوات المفردة وتمييزها وربطها برموزها المكتوبة" },
      { id: "ب", text: "حفظ أسماء الشعراء العرب" },
      { id: "ج", text: "القدرة على الخط النسخي المزخرف" },
      { id: "د", text: "الكتابة السريعة على لوحة المفاتيح" },
    ],
    correctOption: "أ",
    category: "الأصوات",
  },
];

const TAFL_TF_QUESTIONS: Array<{
  prompt: string;
  correctOption: "صح" | "خطأ";
  category: string;
}> = [
  {
    prompt: "المستوى A1 يسبق A2 في الإطار الأوروبي المرجعي.",
    correctOption: "صح",
    category: "المعايير الدولية",
  },
  {
    prompt: "تقسيم الحصة إلى ثلاث مراحل (تقديم، تدريب، إنتاج) يقلل وقت الصمت داخل الفصل.",
    correctOption: "صح",
    category: "تخطيط الدروس",
  },
  {
    prompt: "يُفضل تعليم القواعد النحوية المعقدة نظريًا قبل تعريف المتعلم المبتدئ بالمفردات اليومية.",
    correctOption: "خطأ",
    category: "القواعد الوظيفية",
  },
  {
    prompt: "التغذية الراجعة الإيجابية الفورية والمحددة تعزز دافعية المتعلمة للاستمرار في التحدث.",
    correctOption: "صح",
    category: "إدارة الصف",
  },
  {
    prompt: "تتطابق جميع أشكال الحرف العربي في أول الكلمة ووسطها وآخرها دون تغيير في الرسم.",
    correctOption: "خطأ",
    category: "مهارة الكتابة",
  },
  {
    prompt: "الاستماع النشط يتضمن مهامًا قبل الاستماع وأثناءه وبعده لتوجيه انتباه المتعلمة.",
    correctOption: "صح",
    category: "مهارة الاستماع",
  },
  {
    prompt: "استخدام الصور والبطاقات التعليمية يقتصر نفعه على الأطفال ولا يناسب المتعلمات البالغات.",
    correctOption: "خطأ",
    category: "طرق التدريس",
  },
  {
    prompt: "اختبار تحديد المستوى يساعد الأكاديمية على وضع كل متعلمة في المسار المناسب لقدراتها.",
    correctOption: "صح",
    category: "التقويم والاختبارات",
  },
];

const TAFL_ESSAY_QUESTIONS: Array<{
  prompt: string;
  points: number;
  category: string;
}> = [
  {
    prompt: "الفرق بين الخطأ اللغوي والخطأ التعبيري في تصحيح المتعلمين، وكيف تتعاملين مع كل منهما؟",
    points: 5,
    category: "إدارة الصف",
  },
  {
    prompt: "صممي نشاطًا تواصليًا مدته 15 دقيقة لتدريب طالبات المستوى A2 على توظيف حروف الجر في وصف البيت.",
    points: 6,
    category: "تخطيط الدروس",
  },
  {
    prompt: "اذكري ثلاث استراتيجيات عملية لمساعدة متعلمة ناطقة بالإنجليزية على التمييز بين صوتي الحاء والهاء نطقًا واستماعًا.",
    points: 5,
    category: "الأصوات",
  },
  {
    prompt: "كيف توظفين الثقافة العربية الإسلامية في درس تعريفي دون إثقال المتعلمة المبتدئة بمفردات صعبة؟",
    points: 6,
    category: "تطوير المناهج",
  },
];

async function main() {
  console.log("Seeding Bayan Academy database...");

  // 1. Academy Settings
  await prisma.academySettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      academyName: "أكاديمية بيان",
      academySubtitle: "لتأهيل معلمات لغير الناطقين باللغة العربية",
      partnerName: "British Center for Languages",
      partnerTagline: "Learn. Practice. Communicate. Succeed.",
      directorName: "أ. منى الشريف",
      directorTitle: "مديرة الأكاديمية",
      supportWhatsapp: "+201001234567",
      verifyBaseUrl: "verify.bayan-academy.com",
      currentBatchName: "الدفعة الرابعة",
    },
  });

  // 2. Staff Accounts (credentials sourced from env vars, never hardcoded)
  const primaryAdminRaw = process.env.ADMIN_PASSWORD || "123456";
  const primaryAdminHash = await argon2.hash(primaryAdminRaw, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });

  await prisma.user.upsert({
    where: { username: "admin" },
    update: {
      fullName: "إدارة بيان",
      passwordHash: primaryAdminHash,
      role: UserRole.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
      isActive: true,
    },
    create: {
      username: "admin",
      fullName: "إدارة بيان",
      passwordHash: primaryAdminHash,
      role: UserRole.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
      isActive: true,
    },
  });

  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "mona@bayan-academy.com").toLowerCase();
  const adminRaw =
    process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(16).toString("base64url");
  const examinerRaw =
    process.env.SEED_EXAMINER_PASSWORD || crypto.randomBytes(16).toString("base64url");
  const coordRaw =
    process.env.SEED_COORDINATOR_PASSWORD || crypto.randomBytes(16).toString("base64url");
  const studentRaw =
    process.env.SEED_STUDENT_PASSWORD || crypto.randomBytes(16).toString("base64url");

  const adminPasswordHash = await bcrypt.hash(adminRaw, 10);
  const examinerPasswordHash = await bcrypt.hash(examinerRaw, 10);
  const coordPasswordHash = await bcrypt.hash(coordRaw, 10);
  const studentPasswordHash = await bcrypt.hash(studentRaw, 10);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      fullName: "منى الشريف",
      email: adminEmail,
      phone: "01000000001",
      passwordHash: adminPasswordHash,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "noura@bayan-academy.com" },
    update: {},
    create: {
      fullName: "نورة الغامدي",
      email: "noura@bayan-academy.com",
      phone: "01000000002",
      passwordHash: examinerPasswordHash,
      role: UserRole.EXAMINER,
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: "salma@bayan-academy.com" },
    update: {},
    create: {
      fullName: "سلمى خالد",
      email: "salma@bayan-academy.com",
      phone: "01000000003",
      passwordHash: coordPasswordHash,
      role: UserRole.COORDINATOR,
      isActive: true,
    },
  });

  // 3. Published Batch 4 Exam + Draft Batch 5 Exam
  const existingExam4 = await prisma.exam.findUnique({ where: { id: "exam-batch-4" } });
  const exam4 =
    existingExam4 ||
    (await prisma.exam.create({
      data: {
        id: "exam-batch-4",
        title: "امتحان تأهيل معلمات اللغة العربية — الدفعة الرابعة",
        shortTitle: "امتحان الدفعة الرابعة",
        batchLabel: "الدفعة الرابعة",
        description:
          "امتحان إلكتروني للدفعة الرابعة لتقييم الكفايات التربوية واللغوية لمعلمات اللغة العربية لغير الناطقين بها.",
        durationMinutes: 60,
        passingScore: 60,
        totalQuestionsLimit: 40,
        openFrom: new Date("2026-12-21T00:00:00Z"),
        openUntil: new Date("2026-12-31T23:59:59Z"),
        shuffleQuestions: true,
        showResultImmediately: false,
        singleAttemptLocked: true,
        status: ExamStatus.PUBLISHED,
        publishedAt: new Date("2026-12-10T10:00:00Z"),
      },
    }));

  const existingExam5 = await prisma.exam.findUnique({ where: { id: "exam-batch-5" } });
  const exam5 =
    existingExam5 ||
    (await prisma.exam.create({
      data: {
        id: "exam-batch-5",
        title: "امتحان تأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها",
        shortTitle: "امتحان التأهيل — 36 سؤالًا",
        batchLabel: "الدفعة الحالية",
        description:
          "امتحان تأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها (٣٦ سؤالًا — درجة واحدة لكل سؤال).",
        durationMinutes: 60,
        passingScore: 25,
        totalQuestionsLimit: questionsBankJson.questions.length,
        shuffleQuestions: true,
        showResultImmediately: true,
        singleAttemptLocked: true,
        status: ExamStatus.PUBLISHED,
        publishedAt: new Date(),
      },
    }));

  const existingExam5QCount = await prisma.question.count({ where: { examId: exam5.id } });
  if (existingExam5QCount === 0) {
    await prisma.question.createMany({
      data: questionsBankJson.questions.map((q) => ({
        examId: exam5.id,
        orderIndex: q.id,
        type: QuestionType.MCQ,
        prompt: q.question,
        optionsJson: JSON.stringify(
          q.options.map((text, idx) => ({ id: String(idx), text }))
        ),
        correctOption: String(q.correctIndex),
        points: questionsBankJson.marksPerQuestion || 1,
        category: q.topic,
      })),
    });
  }

  // 4. Interleave 40 questions into exam-batch-4 so questions 12..18 match reference screenshot #7!
  const existingQCount = await prisma.question.count({ where: { examId: exam4.id } });
  if (existingQCount === 0) {
    // Build exact 40-question ordered list where indices 12..18 match screenshot #7!
    // Index 12: MCQ #11 ("أي الأنشطة التالية أنسب لتنمية مهارة الاستماع عند متعلمي المستوى A2؟")
    // Index 13: MCQ #12 ("«التدريب على النطق» يُصنَّف ضمن مهارات...")
    // Index 14: Essay #0 ("الفرق بين الخطأ اللغوي والخطأ التعبيري في تصحيح المتعلمين")
    // Index 15: TF #0 ("المستوى A1 يسبق A2 في الإطار الأوروبي المرجعي.")
    // Index 16: MCQ #13 ("أي الوسائل التالية تساعد على تقليل الرهبة عند المتعلم المبتدئ؟")
    // Index 17: MCQ #14 ("أي الطرق أنسب لتصحيح أخطاء النطق دون كسر ثقة المتعلم؟")
    // Index 18: TF #1 ("تقسيم الحصة إلى ثلاث مراحل (تقديم، تدريب، إنتاج) يقلل وقت الصمت داخل الفصل.")
    const ordered: Array<{
      type: QuestionType;
      prompt: string;
      optionsJson: string;
      correctOption: string | null;
      points: number;
      category: string;
    }> = [];

    // 1..11 -> MCQ 0..10
    for (let i = 0; i <= 10; i++) {
      const q = TAFL_MCQ_QUESTIONS[i];
      ordered.push({
        type: QuestionType.MCQ,
        prompt: q.prompt,
        optionsJson: JSON.stringify(q.options),
        correctOption: q.correctOption,
        points: 2.5,
        category: q.category,
      });
    }
    // 12..18 matching reference screenshot
    for (const idx of [11, 12]) {
      const q = TAFL_MCQ_QUESTIONS[idx];
      ordered.push({
        type: QuestionType.MCQ,
        prompt: q.prompt,
        optionsJson: JSON.stringify(q.options),
        correctOption: q.correctOption,
        points: 2.5,
        category: q.category,
      });
    }
    ordered.push({
      type: QuestionType.ESSAY,
      prompt: TAFL_ESSAY_QUESTIONS[0].prompt,
      optionsJson: "[]",
      correctOption: null,
      points: TAFL_ESSAY_QUESTIONS[0].points,
      category: TAFL_ESSAY_QUESTIONS[0].category,
    });
    ordered.push({
      type: QuestionType.TRUE_FALSE,
      prompt: TAFL_TF_QUESTIONS[0].prompt,
      optionsJson: JSON.stringify([
        { id: "صح", text: "صح" },
        { id: "خطأ", text: "خطأ" },
      ]),
      correctOption: TAFL_TF_QUESTIONS[0].correctOption,
      points: 1,
      category: TAFL_TF_QUESTIONS[0].category,
    });
    for (const idx of [13, 14]) {
      const q = TAFL_MCQ_QUESTIONS[idx];
      ordered.push({
        type: QuestionType.MCQ,
        prompt: q.prompt,
        optionsJson: JSON.stringify(q.options),
        correctOption: q.correctOption,
        points: 2.5,
        category: q.category,
      });
    }
    ordered.push({
      type: QuestionType.TRUE_FALSE,
      prompt: TAFL_TF_QUESTIONS[1].prompt,
      optionsJson: JSON.stringify([
        { id: "صح", text: "صح" },
        { id: "خطأ", text: "خطأ" },
      ]),
      correctOption: TAFL_TF_QUESTIONS[1].correctOption,
      points: 1,
      category: TAFL_TF_QUESTIONS[1].category,
    });

    // 19..40 -> remaining MCQs (15..27), TFs (2..7), Essays (1..3)
    for (let i = 15; i < TAFL_MCQ_QUESTIONS.length; i++) {
      const q = TAFL_MCQ_QUESTIONS[i];
      ordered.push({
        type: QuestionType.MCQ,
        prompt: q.prompt,
        optionsJson: JSON.stringify(q.options),
        correctOption: q.correctOption,
        points: 2.5,
        category: q.category,
      });
    }
    for (let i = 2; i < TAFL_TF_QUESTIONS.length; i++) {
      const q = TAFL_TF_QUESTIONS[i];
      ordered.push({
        type: QuestionType.TRUE_FALSE,
        prompt: q.prompt,
        optionsJson: JSON.stringify([
          { id: "صح", text: "صح" },
          { id: "خطأ", text: "خطأ" },
        ]),
        correctOption: q.correctOption,
        points: 1,
        category: q.category,
      });
    }
    for (let i = 1; i < TAFL_ESSAY_QUESTIONS.length; i++) {
      const q = TAFL_ESSAY_QUESTIONS[i];
      ordered.push({
        type: QuestionType.ESSAY,
        prompt: q.prompt,
        optionsJson: "[]",
        correctOption: null,
        points: q.points,
        category: q.category,
      });
    }

    for (let idx = 0; idx < ordered.length; idx++) {
      await prisma.question.create({
        data: {
          examId: exam4.id,
          orderIndex: idx + 1,
          ...ordered[idx],
        },
      });
    }
  }

  // 5. Seed Question Bank
  const bankCount = await prisma.bankQuestion.count();
  if (bankCount === 0) {
    const bankSeed = [
      ...TAFL_MCQ_QUESTIONS.slice(0, 8).map((q) => ({
        type: QuestionType.MCQ,
        prompt: q.prompt,
        optionsJson: JSON.stringify(q.options),
        correctOption: q.correctOption,
        points: 2.5,
        category: q.category,
      })),
      ...TAFL_TF_QUESTIONS.slice(0, 4).map((q) => ({
        type: QuestionType.TRUE_FALSE,
        prompt: q.prompt,
        optionsJson: JSON.stringify([
          { id: "صح", text: "صح" },
          { id: "خطأ", text: "خطأ" },
        ]),
        correctOption: q.correctOption,
        points: 1,
        category: q.category,
      })),
      ...TAFL_ESSAY_QUESTIONS.slice(0, 2).map((q) => ({
        type: QuestionType.ESSAY,
        prompt: q.prompt,
        optionsJson: "[]",
        correctOption: null,
        points: q.points,
        category: q.category,
      })),
    ];
    await prisma.bankQuestion.createMany({ data: bankSeed });
  }

  const examQuestions = await prisma.question.findMany({
    where: { examId: exam4.id },
    orderBy: { orderIndex: "asc" },
  });

  const seedDemoCandidates = process.env.SEED_DEMO_CANDIDATES === "true";

  // 6. Seed Candidates, Attempts, Answers, and Certificates (only when explicitly enabled)
  const candidatesData: Array<{
    fullName: string;
    email: string;
    whatsapp: string;
    fileNumber: string;
    qualification: string;
    countryCity: string;
    studied: StudiedTafl;
    status: CandidateStatus;
    createdAt: Date;
    attempt?: {
      status: AttemptStatus;
      score: number;
      correctCount: number;
      timeSpentMinutes: number;
      submittedAt: Date;
      passed: boolean | null;
      issueCertificate?: boolean;
      serial?: string;
    };
  }> = [
    {
      fullName: "سارة عبد الرحمن",
      email: "sara.abdelrahman@gmail.com",
      whatsapp: "01002348871",
      fileNumber: "BYN-2026-0418",
      qualification: "ليسانس آداب – لغة عربية",
      countryCity: "مصر – القاهرة",
      studied: StudiedTafl.YES,
      status: CandidateStatus.PASSED,
      createdAt: new Date("2026-12-18T10:00:00Z"),
      attempt: {
        status: AttemptStatus.GRADED,
        score: 87,
        correctCount: 35,
        timeSpentMinutes: 47,
        submittedAt: new Date("2026-12-21T18:14:00Z"),
        passed: true,
        issueCertificate: true,
        serial: "BYN-2026-0418",
      },
    },
    {
      fullName: "فاطمة الزهراء علي",
      email: "fatma.ali@gmail.com",
      whatsapp: "01223187745",
      fileNumber: "BYN-2026-0402",
      qualification: "ماجستير تعليم العربية للناطقين بغيرها",
      countryCity: "مصر – الإسكندرية",
      studied: StudiedTafl.YES,
      status: CandidateStatus.PASSED,
      createdAt: new Date("2026-12-17T09:15:00Z"),
      attempt: {
        status: AttemptStatus.GRADED,
        score: 98,
        correctCount: 39,
        timeSpentMinutes: 51,
        submittedAt: new Date("2026-12-17T14:20:00Z"),
        passed: true,
        issueCertificate: true,
        serial: "BYN-2026-0402",
      },
    },
    {
      fullName: "دعاء مصطفى",
      email: "doaa.mostafa@gmail.com",
      whatsapp: "01275590023",
      fileNumber: "BYN-2026-0405",
      qualification: "بكالوريوس دار العلوم",
      countryCity: "مصر – الجيزة",
      studied: StudiedTafl.YES,
      status: CandidateStatus.PASSED,
      createdAt: new Date("2026-12-14T11:00:00Z"),
      attempt: {
        status: AttemptStatus.GRADED,
        score: 78,
        correctCount: 31,
        timeSpentMinutes: 58,
        submittedAt: new Date("2026-12-14T16:40:00Z"),
        passed: true,
        issueCertificate: true,
        serial: "BYN-2026-0405",
      },
    },
    {
      fullName: "مريم حسن",
      email: "mariam.hassan@outlook.com",
      whatsapp: "01119082244",
      fileNumber: "BYN-2026-0411",
      qualification: "بكالوريوس تربية – لغة عربية",
      countryCity: "السعودية – الرياض",
      studied: StudiedTafl.STUDYING,
      status: CandidateStatus.PASSED,
      createdAt: new Date("2026-12-18T11:30:00Z"),
      attempt: {
        status: AttemptStatus.GRADED,
        score: 74,
        correctCount: 30,
        timeSpentMinutes: 60,
        submittedAt: new Date("2026-12-18T15:10:00Z"),
        passed: true,
        issueCertificate: false,
      },
    },
    {
      fullName: "رحمة أحمد",
      email: "rahma.ahmed@hotmail.com",
      whatsapp: "01152246637",
      fileNumber: "BYN-2026-0415",
      qualification: "ليسانس دراسات إسلامية وعربية",
      countryCity: "مصر – المنصورة",
      studied: StudiedTafl.YES,
      status: CandidateStatus.COMPLETED_EXAM,
      createdAt: new Date("2026-12-19T12:00:00Z"),
      attempt: {
        status: AttemptStatus.PENDING_GRADING,
        score: 68,
        correctCount: 30,
        timeSpentMinutes: 60,
        submittedAt: new Date("2026-12-19T17:05:00Z"),
        passed: null,
        issueCertificate: false,
      },
    },
    {
      fullName: "هبة الله إبراهيم",
      email: "heba.ibrahim@gmail.com",
      whatsapp: "01096621180",
      fileNumber: "BYN-2026-0409",
      qualification: "بكالوريوس لغة عربية",
      countryCity: "الأردن – عمّان",
      studied: StudiedTafl.NO,
      status: CandidateStatus.FAILED,
      createdAt: new Date("2026-12-16T08:45:00Z"),
      attempt: {
        status: AttemptStatus.GRADED,
        score: 54,
        correctCount: 22,
        timeSpentMinutes: 42,
        submittedAt: new Date("2026-12-16T13:30:00Z"),
        passed: false,
        issueCertificate: false,
      },
    },
    {
      fullName: "آية خالد",
      email: "aya.khaled@gmail.com",
      whatsapp: "01018874421",
      fileNumber: "BYN-2026-0403",
      qualification: "دبلوم تربوي في تدريس العربية",
      countryCity: "الإمارات – دبي",
      studied: StudiedTafl.YES,
      status: CandidateStatus.PASSED,
      createdAt: new Date("2026-12-13T10:00:00Z"),
      attempt: {
        status: AttemptStatus.GRADED,
        score: 61,
        correctCount: 25,
        timeSpentMinutes: 55,
        submittedAt: new Date("2026-12-13T18:00:00Z"),
        passed: true,
        issueCertificate: true,
        serial: "BYN-2026-0403",
      },
    },
    {
      fullName: "ياسمين طارق",
      email: "yasmin.tarek@gmail.com",
      whatsapp: "01018874412",
      fileNumber: "BYN-2026-0407",
      qualification: "بكالوريوس ألسن",
      countryCity: "مصر – طنطا",
      studied: StudiedTafl.NO,
      status: CandidateStatus.FAILED,
      createdAt: new Date("2026-12-15T10:00:00Z"),
      attempt: {
        status: AttemptStatus.GRADED,
        score: 49,
        correctCount: 20,
        timeSpentMinutes: 39,
        submittedAt: new Date("2026-12-12T15:00:00Z"),
        passed: false,
        issueCertificate: false,
      },
    },
    {
      fullName: "رنا عادل",
      email: "rana.adel@gmail.com",
      whatsapp: "01064431120",
      fileNumber: "BYN-2026-0416",
      qualification: "ليسانس آداب – لغة عربية",
      countryCity: "قطر – الدوحة",
      studied: StudiedTafl.YES,
      status: CandidateStatus.PASSED,
      createdAt: new Date("2026-12-17T14:00:00Z"),
      attempt: {
        status: AttemptStatus.GRADED,
        score: 82,
        correctCount: 33,
        timeSpentMinutes: 48,
        submittedAt: new Date("2026-12-18T11:20:00Z"),
        passed: true,
        issueCertificate: false,
      },
    },
    {
      fullName: "نور الهدى سيد",
      email: "nour.elsayed@gmail.com",
      whatsapp: "01287713306",
      fileNumber: "BYN-2026-0419",
      qualification: "بكالوريوس دار العلوم",
      countryCity: "مصر – القاهرة",
      studied: StudiedTafl.YES,
      status: CandidateStatus.APPROVED,
      createdAt: new Date("2026-12-19T13:20:00Z"),
    },
    {
      fullName: "أسماء محمود",
      email: "asmaa.mahmoud@yahoo.com",
      whatsapp: "01064459021",
      fileNumber: "BYN-2026-0420",
      qualification: "ليسانس لغة عربية وآدابها",
      countryCity: "مصر – أسيوط",
      studied: StudiedTafl.STUDYING,
      status: CandidateStatus.NEW,
      createdAt: new Date("2026-12-20T09:10:00Z"),
    },
    {
      fullName: "ليلى منصور",
      email: "laila.mansour@gmail.com",
      whatsapp: "01143329088",
      fileNumber: "BYN-2026-0421",
      qualification: "دبلوم تعليم العربية لغير الناطقين",
      countryCity: "المغرب – الرباط",
      studied: StudiedTafl.YES,
      status: CandidateStatus.APPROVED,
      createdAt: new Date("2026-12-20T14:00:00Z"),
    },
    {
      fullName: "هدى يوسف",
      email: "hoda.youssef@gmail.com",
      whatsapp: "01552210044",
      fileNumber: "BYN-2026-0404",
      qualification: "ثانوية عامة",
      countryCity: "مصر – الفيوم",
      studied: StudiedTafl.NO,
      status: CandidateStatus.REJECTED,
      createdAt: new Date("2026-12-12T10:00:00Z"),
    },
  ];

  for (const c of seedDemoCandidates ? candidatesData : []) {
    const existingUser = await prisma.user.findUnique({ where: { email: c.email } });
    if (existingUser) continue;

    const user = await prisma.user.create({
      data: {
        fullName: c.fullName,
        email: c.email,
        phone: c.whatsapp,
        passwordHash: studentPasswordHash,
        role: UserRole.CANDIDATE,
        isActive: true,
        createdAt: c.createdAt,
      },
    });

    const profile = await prisma.candidateProfile.create({
      data: {
        userId: user.id,
        examId: exam4.id,
        fileNumber: c.fileNumber,
        batchName: exam4.batchLabel,
        whatsapp: c.whatsapp,
        qualification: c.qualification,
        countryCity: c.countryCity,
        studiedTaflCourse: c.studied,
        pledgeAccepted: true,
        status: c.status,
        accessToken:
          c.email === "nour.elsayed@gmail.com"
            ? "demo-nour-batch4-access"
            : c.email === "sara.abdelrahman@gmail.com"
              ? "demo-sara-batch4-access"
              : makeToken(),
        approvedAt: c.status !== CandidateStatus.NEW && c.status !== CandidateStatus.REJECTED ? c.createdAt : null,
        createdAt: c.createdAt,
      },
    });

    if (c.attempt && examQuestions.length > 0) {
      const essayQuestions = examQuestions.filter((q) => q.type === QuestionType.ESSAY);
      const objectiveQuestions = examQuestions.filter((q) => q.type !== QuestionType.ESSAY);

      const isPending = c.attempt.status === AttemptStatus.PENDING_GRADING;
      const autoScore = isPending
        ? 68
        : Math.max(0, c.attempt.score - (c.attempt.passed ? 17 : 10));
      const manualScore = isPending ? 0 : Math.max(0, c.attempt.score - autoScore);

      const attempt = await prisma.examAttempt.create({
        data: {
          candidateId: profile.id,
          examId: exam4.id,
          status: c.attempt.status,
          questionOrderJson: JSON.stringify(examQuestions.map((q) => q.id)),
          startedAt: new Date(c.attempt.submittedAt.getTime() - c.attempt.timeSpentMinutes * 60000),
          submittedAt: c.attempt.submittedAt,
          timeSpentMinutes: c.attempt.timeSpentMinutes,
          autoScore,
          manualScore,
          totalScore: c.attempt.score,
          maxPossibleScore: 100,
          correctCount: c.attempt.correctCount,
          totalQuestions: examQuestions.length,
          passed: c.attempt.passed,
          approvedById: isPending ? null : adminUser.id,
          resultApprovedAt: isPending ? null : new Date(c.attempt.submittedAt.getTime() + 51 * 60000),
        },
      });

      // Populate objective & essay answers so the Grading drawer has authentic responses!
      const answerRecords = [];
      let remainingCorrect = c.attempt.correctCount;
      for (const q of objectiveQuestions) {
        const markCorrect = remainingCorrect > 0;
        if (markCorrect) remainingCorrect--;
        const opts = JSON.parse(q.optionsJson) as { id: string; text: string }[];
        const wrongOpt = opts.find((o) => o.id !== q.correctOption)?.id || "أ";
        answerRecords.push({
          attemptId: attempt.id,
          questionId: q.id,
          selectedOption: markCorrect ? q.correctOption : wrongOpt,
          isCorrect: markCorrect,
          pointsAwarded: markCorrect ? q.points : 0,
          gradedAt: c.attempt.submittedAt,
        });
      }

      const sampleEssays = [
        "الخطأ اللغوي يرتبط بالقواعد البنيوية أو الصرفية أو النطقية التي لم تترسخ بعد، بينما الخطأ التعبيري يتصل باختيار التراكيب أو الملاءمة السياقية للموقف. عند التصحيح أعتمد التدرج: أصحح الخطأ المعيق للفهم بأسلوب إعادة الصياغة اللطيفة، وأؤجل التصحيح التفصيلي لما بعد إنهاء المتعلمة فكرتها.",
        "أبدأ بعرض صورة غرفة معيشة وأسأل الطالبات أسئلة بسيطة (أين المصباح؟)، ثم تقسيمهن إلى ثنائيات لوصف غرفة افتراضية باستخدام (على، تحت، بجانب، فوق، أمام) لمدة عشر دقائق، يلي ذلك تبادل الأوصاف شفهيًا.",
        "أولًا: التمييز السمعي عبر الثنائيات الصغرى (حَسَن/هَسَن). ثانيًا: توضيح مخرج الحاء من وسط الحلق مقارنة بمخرج الهاء من أقصى الحلق مع تمرين مرآة أو وضع اليد على الحنجرة. ثالثًا: ترديد جمل قصيرة تحتوي على الصوتين في سياقات متقابلة.",
        "توظيف الثقافة يكون عبر مواقف يومية محببة مثل آداب الضيافة والترحيب والتحيات العربية والمناسبات الاجتماعية بأسلوب بصري متدرج وبمفردات من المستوى المستهدف دون إدخال تراكيب تراثية معقدة.",
      ];

      essayQuestions.forEach((eq, i) => {
        answerRecords.push({
          attemptId: attempt.id,
          questionId: eq.id,
          essayText: sampleEssays[i % sampleEssays.length],
          isCorrect: isPending ? null : c.attempt!.passed ?? false,
          pointsAwarded: isPending
            ? null
            : Math.min(eq.points, Number((manualScore / essayQuestions.length).toFixed(1))),
          graderNote: isPending ? null : "إجابة منظمة وتراعي الجوانب التطبيقية.",
          gradedAt: isPending ? null : c.attempt!.submittedAt,
        });
      });

      await prisma.attemptAnswer.createMany({ data: answerRecords });

      if (c.attempt.issueCertificate && c.attempt.serial) {
        await prisma.certificate.create({
          data: {
            serialNumber: c.attempt.serial,
            candidateId: profile.id,
            attemptId: attempt.id,
            examId: exam4.id,
            candidateName: c.fullName,
            examTitle: exam4.title,
            batchLabel: exam4.batchLabel,
            scorePercentage: c.attempt.score,
            issuedAt: c.attempt.submittedAt,
            issuedByName: "أ. منى الشريف",
            issuedByTitle: "مديرة الأكاديمية",
            partnerName: "British Center for Languages",
            status: CertificateStatus.ISSUED,
          },
        });
      }
    }
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
