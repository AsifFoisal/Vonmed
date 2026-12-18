import Link from "next/link";
import { cn } from "@/lib/utils";

interface VonmedLogoProps {
  href?: string;
  className?: string;
  compact?: boolean;
}

export function VonmedLogo({
  href = "/",
  className,
  compact = false,
}: VonmedLogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/20">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {/* Medical Cross Base */}
          <path
            d="M9.5 3.5C9.5 2.94772 9.94772 2.5 10.5 2.5H13.5C14.0523 2.5 14.5 2.94772 14.5 3.5V9.5H20.5C21.0523 9.5 21.5 9.94772 21.5 10.5V13.5C21.5 14.0523 21.0523 14.5 20.5 14.5H14.5V20.5C14.5 21.0523 14.0523 21.5 13.5 21.5H10.5C9.94772 21.5 9.5 21.0523 9.5 20.5V14.5H3.5C2.94772 14.5 2.5 14.0523 2.5 13.5V10.5C2.5 9.94772 2.94772 9.5 3.5 9.5H9.5V3.5Z"
            className="fill-primary/20 stroke-primary"
            strokeWidth="1.5"
          />
          {/* Heartbeat Pulse Accent */}
          <path
            d="M5 12H8.2L10 8.5L12.5 15.5L14.8 11L16.2 12H19"
            className="stroke-coral dark:stroke-accent"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-bold tracking-tight text-foreground">
            Von<span className="text-primary">med</span>
          </span>
          <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
            Specialist Care
          </span>
        </span>
      )}
    </span>
  );

  if (!href) return content;
  return (
    <Link
      href={href}
      className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      {content}
    </Link>
  );
}
