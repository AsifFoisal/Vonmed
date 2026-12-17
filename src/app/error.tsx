"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Home,
  LifeBuoy,
  PhoneCall,
  RefreshCw,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

/**
 * Route-level error boundary. Catches unexpected rendering/runtime errors in
 * page segments while keeping the root document alive.
 */
export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Vonmed page error:", error);
  }, [error]);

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
      </header>

      <main
        id="main-content"
        className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 pb-16 pt-4 text-center sm:px-6"
      >
        <span className="inline-flex size-16 items-center justify-center rounded-2xl border border-danger/25 bg-danger/[0.07] text-danger shadow-card">
          <AlertTriangle className="size-7" aria-hidden="true" />
        </span>
        <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-danger">
          Unexpected error
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
          Something went wrong on our side
        </h1>
        <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
          This page ran into an unexpected problem. Your account, bookings and
          payments are safe. Try loading the page again — if it keeps
          happening, our support team can help.
        </p>

        {error.digest ? (
          <p className="mt-4 rounded-lg border border-border/80 bg-surface px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
            Reference: {error.digest}
          </p>
        ) : null}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" size="lg" onClick={reset}>
            <RefreshCw aria-hidden="true" />
            Try again
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">
              <Home aria-hidden="true" />
              Back to homepage
            </Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <Link href="/contact">
              <LifeBuoy aria-hidden="true" />
              Contact support
            </Link>
          </Button>
        </div>

        <div className="mt-10 w-full rounded-2xl border border-amber-500/30 bg-amber-500/[0.07] px-4 py-3.5 text-left text-xs leading-relaxed text-amber-900 dark:text-amber-200">
          <p className="flex items-start gap-2">
            <PhoneCall
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              <span className="font-semibold">
                Medical emergency? Call 999 immediately.
              </span>{" "}
              Don&apos;t rely on this page for urgent care. For booking or
              payment help, reach us at{" "}
              <Link href="/contact" className="font-bold underline underline-offset-2">
                Contact support
              </Link>
              .
            </span>
          </p>
        </div>
      </main>
    </div>
  );
}
