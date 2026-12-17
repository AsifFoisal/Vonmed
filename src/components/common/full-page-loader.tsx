import { LogoMark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";

/** Branded full-screen loading state shown while /auth/me is resolving. */
export function FullPageLoader({ label = "Preparing your Vonmed workspace…" }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-background px-4"
    >
      <div className="hero-mesh pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
      <div className="relative flex w-full max-w-sm flex-col items-center text-center">
        <div className="relative mb-6">
          <span className="pulse-ring absolute inset-0 rounded-2xl bg-primary/30" aria-hidden="true" />
          <span className="relative inline-flex size-16 items-center justify-center rounded-2xl border border-border bg-surface shadow-card">
            <LogoMark className="size-10" />
          </span>
        </div>
        <p className="font-display text-lg font-bold text-foreground">Vonmed</p>
        <p className="mt-1 text-sm text-muted-foreground">{label}</p>
        <div className="mt-7 w-full space-y-2.5" aria-hidden="true">
          <Skeleton className="mx-auto h-2.5 w-2/3" />
          <Skeleton className="mx-auto h-2.5 w-1/2" />
          <Skeleton className="mx-auto h-2.5 w-3/5" />
        </div>
        <span className="sr-only">Loading</span>
      </div>
    </div>
  );
}
