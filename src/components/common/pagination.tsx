import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
}

function buildPageItems(page: number, totalPages: number): Array<number | "ellipsis-l" | "ellipsis-r"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const items: Array<number | "ellipsis-l" | "ellipsis-r"> = [1];
  if (page > 4) items.push("ellipsis-l");
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  for (let p = start; p <= end; p += 1) items.push(p);
  if (page < totalPages - 3) items.push("ellipsis-r");
  items.push(totalPages);
  return items;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  disabled = false,
  className,
}: PaginationProps) {
  if (!Number.isFinite(totalPages) || totalPages <= 1) return null;
  const safePage = Math.min(Math.max(1, page), totalPages);
  const items = buildPageItems(safePage, totalPages);

  return (
    <nav
      aria-label="Pagination"
      className={cn("flex flex-wrap items-center justify-center gap-2", className)}
    >
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(safePage - 1)}
        disabled={disabled || safePage <= 1}
        aria-label="Previous page"
      >
        <ChevronLeft className="size-4" aria-hidden="true" />
        <span className="hidden sm:inline">Previous</span>
      </Button>

      <div className="flex items-center gap-1">
        {items.map((item) =>
          typeof item === "number" ? (
            <Button
              key={item}
              variant={item === safePage ? "default" : "ghost"}
              size="icon-sm"
              onClick={() => onPageChange(item)}
              disabled={disabled}
              aria-label={`Page ${item}`}
              aria-current={item === safePage ? "page" : undefined}
              className={cn(
                "font-semibold",
                item !== safePage && "text-muted-foreground hover:text-foreground"
              )}
            >
              {item}
            </Button>
          ) : (
            <span
              key={item}
              className="inline-flex size-9 items-center justify-center text-sm text-muted-foreground"
              aria-hidden="true"
            >
              …
            </span>
          )
        )}
      </div>

      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(safePage + 1)}
        disabled={disabled || safePage >= totalPages}
        aria-label="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="size-4" aria-hidden="true" />
      </Button>
    </nav>
  );
}
