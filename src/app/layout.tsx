import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const metadata: Metadata = {
  metadataBase: configuredSiteUrl ? new URL(configuredSiteUrl) : undefined,
  title: {
    default: "Vonmed — Book Verified Specialists Across Bangladesh",
    template: "%s | Vonmed",
  },
  description:
    "Book BMDC-verified specialists in Dhaka, Chattogram, Sylhet, Rajshahi and Khulna. Choose a clinic or online slot, pay securely with SSLCommerz, and manage every consultation from one place.",
  applicationName: "Vonmed",
  keywords: [
    "Vonmed",
    "telehealth Bangladesh",
    "book doctor Dhaka",
    "verified specialists Bangladesh",
    "online doctor consultation",
    "clinic appointment",
    "SSLCommerz",
  ],
  authors: [{ name: "Vonmed" }],
  creator: "Vonmed",
  publisher: "Vonmed",
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Vonmed",
    title: "Vonmed — Next-Gen Telehealth & Specialist Care Booking",
    description:
      "Find verified specialists across Bangladesh, pick a slot that fits your day, and consult online or in person.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vonmed — Next-Gen Telehealth & Specialist Care Booking",
    description:
      "Book BMDC-verified specialists across Bangladesh with secure payments and digital prescriptions.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6FAF9" },
    { media: "(prefers-color-scheme: dark)", color: "#071317" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${plusJakartaSans.variable}`}
    >
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <a
          href="#main-content"
          className="sr-only z-[200] rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to main content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
