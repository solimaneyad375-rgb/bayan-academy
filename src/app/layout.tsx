import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Alexandria, Amiri, El_Messiri } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";

const elMessiri = El_Messiri({
  subsets: ["arabic", "latin"],
  weight: ["600", "700"],
  display: "swap",
  variable: "--font-display",
});

const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-body",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400"],
  display: "swap",
  preload: false,
  variable: "--font-cert",
});

export const metadata: Metadata = {
  title: "أكاديمية بيان | تأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها",
  description:
    "منصّة أكاديمية بيان لتأهيل معلمي ومعلمات اللغة العربية لغير الناطقين بها — التسجيل، ثم امتحان التأهيل، ثم الشهادة المعتمدة.",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const THEME_INIT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )theme=(light|dark)(?:;|$)/);var t=m?m[1]:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);document.documentElement.style.colorScheme=t;}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieTheme = cookieStore.get("theme")?.value;
  const serverTheme =
    cookieTheme === "light" || cookieTheme === "dark" ? cookieTheme : undefined;

  return (
    <html
      lang="ar"
      dir="rtl"
      data-theme={serverTheme}
      style={serverTheme ? { colorScheme: serverTheme } : undefined}
      className={`${elMessiri.variable} ${alexandria.variable} ${amiri.variable}`}
      suppressHydrationWarning
    >
      <head>
        {!serverTheme ? (
          <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        ) : null}
      </head>
      <body className="min-h-screen antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
