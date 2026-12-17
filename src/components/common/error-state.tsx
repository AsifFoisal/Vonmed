"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
  compact?: boolean;
}

export function ErrorState({
  title = "We couldn't load this just now",
  message = "The Vonmed service may be busy or your connection dropped. Please try again.",
  onRetry,
  retrying = false,
  className,
  compact = false,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-card border border-danger/25 bg-danger/[0.05] px-6 text-center",
        compact ? "py-7" : "py-12",
        className
      )}
    >
      <span className="mb-3.5 inline-flex size-11 items-center justify-center rounded-2xl bg-danger/10 text-danger">
        <AlertTriangle className="size-5" aria-hidden="true" />
      </span>
      <h3 className="font-display text-lg font-bold text-foreground">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">{message}</p>
      {onRetry ? (
        <Button
          variant="outline"
          size="sm"
          className="mt-5"
          onClick={onRetry}
          disabled={retrying}
        >
          <RefreshCw className={cn("size-4", retrying && "animate-spin")} aria-hidden="true" />
          {retrying ? "Retrying…" : "Try again"}
        </Button>
      ) : null}
    </div>
  );
}
