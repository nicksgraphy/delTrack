import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/context/theme-context";
import { TrackingModeProvider } from "@/context/tracking-mode-context";
import { AppHeader } from "@/components/layout/app-header";
import { AppFooter } from "@/components/layout/app-footer";
import { PullToRefresh } from "@/components/layout/pull-to-refresh";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "DelTrack — Every package, right on schedule",
    template: "%s · DelTrack",
  },
  description:
    "Minimal mono consumer package tracking with live GPS route maps and automatic carrier sync.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "DelTrack",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f3f0" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0d" },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("deltrack-theme");var t=(s==="light"||s==="dark")?s:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.dataset.theme=t;document.documentElement.classList.toggle("dark",t==="dark");}catch(e){}})();`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-background text-foreground">
        <ThemeProvider>
          <TrackingModeProvider>
            <TooltipProvider>
              <div className="mx-auto flex min-h-screen max-w-[960px] flex-col px-4 pt-5 pb-10 sm:px-6 sm:pt-7">
                <AppHeader />
                <PullToRefresh>
                  <main className="flex-1">{children}</main>
                </PullToRefresh>
                <AppFooter />
              </div>
              <Toaster position="bottom-right" />
            </TooltipProvider>
          </TrackingModeProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
