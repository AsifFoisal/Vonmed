import { cn } from "@/lib/utils";

interface LogoProps {
  variant?: "default" | "light";
  showWordmark?: boolean;
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
}

export function LogoMark({
  variant = "default",
  className,
}: {
  variant?: "default" | "light";
  className?: string;
}) {
  const crossFill = variant === "light" ? "#FFFFFF" : "var(--primary)";
  const pulseStroke = variant === "light" ? "#0B4A45" : "var(--primary-foreground)";
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn("size-9 shrink-0", className)}
      aria-hidden="true"
      focusable="false"
    >
      {/* Medical cross */}
      <path
        d="M18.5 4.5h11a2.5 2.5 0 0 1 2.5 2.5v9h9a2.5 2.5 0 0 1 2.5 2.5v11a2.5 2.5 0 0 1-2.5 2.5h-9v9a2.5 2.5 0 0 1-2.5 2.5H18.5A2.5 2.5 0 0 1 16 41.5v-9h-9A2.5 2.5 0 0 1 4.5 30V19A2.5 2.5 0 0 1 7 16.5h9v-9a2.5 2.5 0 0 1 2.5-2.5Z"
        fill={crossFill}
      />
      {/* Heartbeat pulse cutting through the cross */}
      <path
        d="M5.5 24h10.2l3.1-6.6 4.7 13.4 3.9-9 2.2 2.2h12.9"
        fill="none"
        stroke={pulseStroke}
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({
  variant = "default",
  showWordmark = true,
  className,
  markClassName,
  wordmarkClassName,
}: LogoProps) {
  const isLight = variant === "light";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark variant={variant} className={markClassName} />
      {showWordmark ? (
        <span
          className={cn(
            "font-display text-[1.4rem] font-extrabold leading-none tracking-[-0.04em]",
            isLight ? "text-white" : "text-foreground",
            wordmarkClassName
          )}
        >
          Von
          <span className={isLight ? "text-teal-200" : "text-primary"}>med</span>
        </span>
      ) : null}
    </span>
  );
}
