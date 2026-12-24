import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Script from "next/script";
import { AiChatWidget } from "@/components/ai-chat-widget";
import { Footer } from "@/components/footer";
import { LearningModeProvider } from "@/components/learning-mode-context";
import { Navbar } from "@/components/navbar";
import { ThemeProvider } from "@/components/theme-provider";
import { getCurrentProfile, getCurrentUser } from "@/lib/supabase/session";
import type { LearningMode } from "@/lib/supabase/database.types";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: {
    default: "Learn It | Understand your computer",
    template: "%s | Learn It",
  },
  metadataBase: process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`)
    : undefined,
  description: "Learn practical computer skills across 54 official lessons, explore hardware in 3D/2D, build compatible PCs, practice OS shortcuts, and troubleshoot with AI.",
  openGraph: { siteName: "Learn It", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  let initialMode: LearningMode = "Learner";
  let authenticated = false;

  try {
    const user = await getCurrentUser();
    if (user) {
      authenticated = true;
      const profile = await getCurrentProfile();
      if (profile?.learning_mode === "Explorer" || profile?.learning_mode === "Learner" || profile?.learning_mode === "Technical") {
        initialMode = profile.learning_mode;
      }
    }
  } catch {
    authenticated = false;
  }

  return (
    <html lang="en" className={geist.variable} suppressHydrationWarning>
      <body>
        <Script id="learn-it-theme-bootstrap" strategy="beforeInteractive">
          {`(() => {
            const key = "learn-it-theme";
            const media = window.matchMedia("(prefers-color-scheme: dark)");
            try {
              const preference = localStorage.getItem(key) || "system";
              const dark = preference === "dark" || (preference === "system" && media.matches);
              document.documentElement.classList.toggle("dark", dark);
              document.documentElement.style.colorScheme = dark ? "dark" : "light";
            } catch {
              document.documentElement.classList.toggle("dark", media.matches);
              document.documentElement.style.colorScheme = media.matches ? "dark" : "light";
            }
          })()`}
        </Script>
        <ThemeProvider>
          <LearningModeProvider initialMode={initialMode} authenticated={authenticated}>
            <Navbar />
            <main>{children}</main>
            <Footer />
            <AiChatWidget />
          </LearningModeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}