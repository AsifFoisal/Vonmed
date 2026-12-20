import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/providers/theme-provider";
import { QueryProvider } from "@/providers/query-provider";
import { AuthProvider } from "@/providers/auth-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SiteBootLoader } from "@/components/brand/site-boot-loader";
import { AiAssistantWidget } from "@/components/ai/ai-assistant-widget";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: {
    default: "Vonmed — Next-Gen Telehealth & Specialist Care Booking Platform",
    template: "%s | Vonmed",
  },
  description:
    "Book BMDC-verified Bangladeshi specialists online or in-person with live time slots, instant Stripe Checkout, AI triage guidance, and digital prescriptions.",
  openGraph: {
    title: "Vonmed — Next-Gen Telehealth & Specialist Care",
    description:
      "Verified specialist consultations, instant slot scheduling, and digital health records across Bangladesh.",
    type: "website",
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#E3EFFC" },
    { media: "(prefers-color-scheme: dark)", color: "#080D17" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jakarta.variable}`}
    >
      <body className="min-h-screen bg-background text-foreground antialiased">
        <SiteBootLoader />
        <ThemeProvider>
          <QueryProvider>
            <AuthProvider>
              <TooltipProvider delayDuration={200}>
                {children}
                <AiAssistantWidget />
                <Toaster richColors position="top-right" closeButton />
              </TooltipProvider>
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
