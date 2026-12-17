"use client";

import { Check, X } from "lucide-react";
import { PASSWORD_RULES } from "@/lib/validation";
import { cn } from "@/lib/utils";

interface PasswordChecklistProps {
  value: string;
  className?: string;
  /** Show neutral state before the user types anything. */
  neutralUntilTyped?: boolean;
}

/** Live password policy checklist (min 6, one uppercase, one lowercase). */
export function PasswordChecklist({
  value,
  className,
  neutralUntilTyped = true,
}: PasswordChecklistProps) {
  const untouched = neutralUntilTyped && value.length === 0;

  return (
    <ul
      className={cn("grid gap-1.5", className)}
      aria-label="Password requirements"
      aria-live="polite"
    >
      {PASSWORD_RULES.map((rule) => {
        const passed = rule.test(value);
        return (
          <li
            key={rule.id}
            className={cn(
              "flex items-center gap-2 text-xs transition-colors",
              untouched
                ? "text-muted-foreground"
                : passed
                  ? "text-emerald-700 dark:text-emerald-300"
                  : "text-muted-foreground"
            )}
          >
            <span
              className={cn(
                "inline-flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                untouched
                  ? "border-border bg-background"
                  : passed
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "border-border bg-background text-muted-foreground"
              )}
              aria-hidden="true"
            >
              {passed && !untouched ? (
                <Check className="size-2.5" strokeWidth={3} />
              ) : (
                <X className="size-2.5 opacity-50" strokeWidth={3} />
              )}
            </span>
            <span className={cn(passed && !untouched && "font-medium")}>{rule.label}</span>
            <span className="sr-only">
              {untouched ? "(not yet checked)" : passed ? "(met)" : "(not met)"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
