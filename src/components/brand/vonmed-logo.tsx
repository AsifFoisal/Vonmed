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
    <span className={cn("inline-flex select-none items-center gap-2.5", className)}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 transition-transform duration-300 group-hover:rotate-12"
        aria-hidden="true"
      >
        <rect
          x="6"
          y="10"
          width="20"
          height="12"
          rx="6"
          transform="rotate(-45 16 16)"
          className="fill-primary"
        />
        <path
          d="M12.5 19.5L19.5 12.5"
          stroke="white"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.65"
        />
        <circle cx="19.5" cy="12.5" r="2.2" className="fill-accent" />
      </svg>
      {!compact && (
        <span className="font-display text-[22px] font-bold leading-none tracking-tight text-primary">
          Vonmed
        </span>
      )}
    </span>
  );

  if (!href) return content;
  return (
    <Link
      href={href}
      className="group rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
    >
      {content}
    </Link>
  );
}
