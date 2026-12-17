import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  rating: number;
  count?: number;
  showValue?: boolean;
  showCount?: boolean;
  starClassName?: string;
  className?: string;
}

export function RatingStars({
  rating,
  count,
  showValue = true,
  showCount = true,
  starClassName = "size-3.5",
  className,
}: RatingStarsProps) {
  const safeRating = Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0;
  const percent = (safeRating / 5) * 100;
  const hasRatings = count === undefined ? safeRating > 0 : count > 0;
  const label = hasRatings
    ? `Rated ${safeRating.toFixed(1)} out of 5${count ? ` from ${count} reviews` : ""}`
    : "No ratings yet";

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span className="relative inline-flex shrink-0" role="img" aria-label={label}>
        <span className="flex text-slate-300 dark:text-slate-600" aria-hidden="true">
          {Array.from({ length: 5 }).map((_, index) => (
            <Star key={index} className={cn(starClassName, "fill-current")} strokeWidth={0} />
          ))}
        </span>
        <span
          className="absolute inset-y-0 left-0 overflow-hidden"
          style={{ width: `${percent}%` }}
          aria-hidden="true"
        >
          <span className="flex w-max text-amber-400">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star key={index} className={cn(starClassName, "fill-current")} strokeWidth={0} />
            ))}
          </span>
        </span>
      </span>
      {showValue ? (
        <span className="text-[13px] font-semibold text-foreground">
          {hasRatings ? safeRating.toFixed(1) : "New"}
        </span>
      ) : null}
      {showCount && count !== undefined && count > 0 ? (
        <span className="text-xs text-muted-foreground">({count})</span>
      ) : null}
    </span>
  );
}
