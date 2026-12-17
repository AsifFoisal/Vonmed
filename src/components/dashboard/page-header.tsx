import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DashboardPageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  actions?: ReactNode;
  className?: string;
}

/** Consistent page heading (h1) used across every dashboard screen. */
export function DashboardPageHeader({
  eyebrow,
  title,
  description,
  icon: Icon,
  actions,
  className,
}: DashboardPageHeaderProps) {
  return (
    <div
      className={cn(
        "mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
            <span
              className="inline-block size-1.5 rounded-full bg-primary"
              aria-hidden="true"
            />
            {eyebrow}
          </p>
        ) : null}
        <div className="flex items-start gap-3">
          {Icon ? (
            <span
              className="mt-0.5 hidden size-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/[0.08] text-primary sm:inline-flex"
              aria-hidden="true"
            >
              <Icon className="size-5" />
            </span>
          ) : null}
          <div className="min-w-0">
            <h1 className="text-balance font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-[2rem] sm:leading-[1.1]">
              {title}
            </h1>
            {description ? (
              <p className="mt-1.5 max-w-2xl text-pretty text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
        </div>
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>
      ) : null}
    </div>
  );
}
