import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Alexandria, Amiri, El_Messiri } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";

const elMessiri = El_Messiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-display",
});

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-body",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400"],
  display: "swap",
  variable: "--font-cert",
});

export const metadata: Metadata = {
  title: "أكاديمية بيان | تأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها",
  description:
    "منصّة أكاديمية بيان لتأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها — التسجيل، ثم امتحان التأهيل، ثم الشهادة المعتمدة.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

type ThemeMode = "light" | "dark" | "system";

function resolveTheme(raw: string | undefined): ThemeMode {
  if (raw === "light" || raw === "dark" || raw === "system") {
    return raw;
  }
  return "system";
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const theme = resolveTheme(cookieStore.get("bayan_theme")?.value);

  return (
    <html
      lang="ar"
      dir="rtl"
      data-theme={theme}
      className={`${elMessiri.variable} ${alexandria.variable} ${amiri.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
