import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Home,
  LifeBuoy,
  PhoneCall,
  SearchX,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { SUPPORT } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Page Not Found",
  description:
    "The page you were looking for couldn't be found on Vonmed. Browse verified specialists, return home or contact support.",
  robots: { index: false, follow: false },
};

const HELPFUL_LINKS = [
  {
    href: "/doctors",
    label: "Find a doctor",
    description: "Browse BMDC-verified specialists by department and city.",
    icon: Stethoscope,
  },
  {
    href: "/ai-assistant",
    label: "Ask Vonmed AI",
    description: "Describe symptoms and get guidance on which specialist to see.",
    icon: Sparkles,
  },
  {
    href: "/contact",
    label: "Contact support",
    description: "Our Dhaka team replies to booking and payment questions.",
    icon: LifeBuoy,
  },
] as const;

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-background">
      <div
        className="hero-mesh pointer-events-none absolute inset-0 opacity-70"
        aria-hidden="true"
      />
      <header className="relative mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-6 sm:px-6">
        <Link
          href="/"
          aria-label="Vonmed home"
          className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <Logo />
        </Link>
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft aria-hidden="true" />
            Back to home
          </Link>
        </Button>
      </header>

      <main
        id="main-content"
        className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 pb-16 pt-4 sm:px-6"
      >
        <div className="mx-auto w-full max-w-2xl text-center">
          <span className="inline-flex size-16 items-center justify-center rounded-2xl border border-border bg-surface text-primary shadow-card">
            <SearchX className="size-7" aria-hidden="true" />
          </span>
          <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-primary">
            Error 404
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            We couldn&apos;t find that page
          </h1>
          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            The link may be mistyped, or the page may have moved. A doctor
            profile that isn&apos;t approved yet also stays hidden from public
            search. Let&apos;s get you back to care.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/">
                <Home aria-hidden="true" />
                Go to homepage
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/doctors">
                <Stethoscope aria-hidden="true" />
                Browse doctors
              </Link>
            </Button>
          </div>
        </div>

        <section
          aria-labelledby="not-found-links-heading"
          className="mx-auto mt-12 w-full max-w-3xl"
        >
          <h2
            id="not-found-links-heading"
            className="text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
          >
            Popular destinations
          </h2>
          <ul className="mt-4 grid auto-rows-fr gap-3 sm:grid-cols-3">
            {HELPFUL_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href} className="flex">
                  <Link
                    href={item.href}
                    className="group flex h-full w-full flex-col rounded-2xl border border-border bg-surface p-4 text-left shadow-card outline-none transition-colors hover:border-primary/35 hover:bg-primary/[0.03] focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <span
                      className="inline-flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"
                      aria-hidden="true"
                    >
                      <Icon className="size-[18px]" />
                    </span>
                    <span className="mt-3 text-sm font-bold text-foreground group-hover:text-primary">
                      {item.label}
                    </span>
                    <span className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="mx-auto mt-10 w-full max-w-2xl rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] px-4 py-3.5 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
          <p className="flex items-start gap-2">
            <PhoneCall
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              <span className="font-semibold">
                In a medical emergency, don&apos;t wait on a webpage.
              </span>{" "}
              Call{" "}
              <a
                href="tel:999"
                className="font-bold underline underline-offset-2"
              >
                {SUPPORT.emergency}
              </a>{" "}
              for an ambulance or go to the nearest emergency department. For
              help with a booking, call our hotline at{" "}
              <a
                href={SUPPORT.hotlineHref}
                className="font-bold underline underline-offset-2"
              >
                {SUPPORT.hotline}
              </a>
              .
            </span>
          </p>
        </div>
      </main>
    </div>
  );
}
