import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type StatTone = "primary" | "success" | "warning" | "danger" | "info" | "violet";

const toneStyles: Record<StatTone, string> = {
  primary: "bg-primary/10 text-primary",
  success:
    "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  warning:
    "bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300",
  danger: "bg-danger/10 text-danger",
  info: "bg-blue-500/10 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300",
  violet:
    "bg-violet-500/10 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300",
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: LucideIcon;
  tone?: StatTone;
  /** Optional footer link pinned to the bottom of the card. */
  href?: string;
  actionLabel?: string;
  className?: string;
  valueClassName?: string;
}

/**
 * Equal-height KPI tile used by all three dashboards. The card stretches to
 * fill the grid row and pins any footer link to the bottom.
 */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "primary",
  href,
  actionLabel = "View details",
  className,
  valueClassName,
}: StatCardProps) {
  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card transition-shadow duration-200 hover:shadow-lift",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {label}
        </p>
        <span
          className={cn(
            "inline-flex size-10 shrink-0 items-center justify-center rounded-xl",
            toneStyles[tone]
          )}
          aria-hidden="true"
        >
          <Icon className="size-5" />
        </span>
      </div>
      <p
        className={cn(
          "mt-2 font-display text-[1.75rem] font-extrabold leading-tight tracking-tight text-foreground tabular-nums",
          valueClassName
        )}
      >
        {value}
      </p>
      {hint ? (
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>
      ) : null}
      {href ? (
        <Link
          href={href}
          className="mt-auto inline-flex w-fit items-center gap-1 pt-4 text-xs font-semibold text-primary underline-offset-4 outline-none transition-colors hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          {actionLabel}
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      ) : null}
    </article>
  );
}

export function StatCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card",
        className
      )}
      aria-hidden="true"
    >
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="size-10 rounded-xl" />
      </div>
      <Skeleton className="mt-3 h-8 w-28" />
      <Skeleton className="mt-2.5 h-3 w-36" />
    </div>
  );
}
