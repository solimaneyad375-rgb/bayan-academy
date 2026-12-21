import type { Metadata } from "next";
import "@fontsource/ibm-plex-sans-arabic/400.css";
import "@fontsource/ibm-plex-sans-arabic/500.css";
import "@fontsource/ibm-plex-sans-arabic/600.css";
import "@fontsource/ibm-plex-sans-arabic/700.css";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";

export const metadata: Metadata = {
  title: "أكاديمية بيان | منصة تأهيل معلمات اللغة العربية لغير الناطقين بها",
  description:
    "منصة الاختبارات الإلكترونية والشهادات المعتمدة لأكاديمية بيان لتأهيل معلمات اللغة العربية لغير الناطقين بها.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-[#F5F1E5] text-[#152E47] antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
