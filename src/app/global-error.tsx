"use client";

import * as React from "react";
import "./globals.css";

/**
 * Last-resort boundary that replaces the root layout when an error happens
 * there. It must render its own <html> and <body>, and avoids any provider,
 * theme or icon dependencies so it works even if the app shell failed.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Vonmed application error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <main
          id="main-content"
          className="flex min-h-dvh flex-col items-center justify-center px-4 py-16 text-center"
        >
          <div className="w-full max-w-xl rounded-2xl border border-border bg-surface p-6 shadow-lg sm:p-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-danger">
              Vonmed
            </p>
            <h1 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              The app couldn&apos;t start properly
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              A critical error interrupted the page before it could load. Your
              account and bookings are safe. Please try again or reload — if
              the problem continues, come back in a few minutes or contact
              support@vonmed.com.
            </p>
            {error.digest ? (
              <p className="mt-4 inline-block rounded-lg border border-border/80 bg-background px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
                Reference: {error.digest}
              </p>
            ) : null}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm outline-none transition-colors hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring/70 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Try again
              </button>
            </div>
            <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
              In a medical emergency call{" "}
              <a href="tel:999" className="font-bold text-foreground underline underline-offset-2">
                999
              </a>{" "}
              immediately.
            </p>
          </div>
        </main>
      </body>
    </html>
  );
}
