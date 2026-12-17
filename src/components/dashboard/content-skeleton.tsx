import { Skeleton } from "@/components/ui/skeleton";

/** Shell-preserving loading state for dashboard routes. */
export function DashboardContentSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading dashboard content" className="space-y-7">
      <div className="space-y-3">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-9 w-72 max-w-full" />
        <Skeleton className="h-4 w-[28rem] max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-card border border-border bg-surface p-5 shadow-card"
          >
            <div className="flex items-start justify-between gap-3">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="size-10 rounded-xl" />
            </div>
            <Skeleton className="mt-3 h-8 w-28" />
            <Skeleton className="mt-2.5 h-3 w-36" />
          </div>
        ))}
      </div>
      <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
        <Skeleton className="h-5 w-44" />
        <div className="mt-5 space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 rounded-xl border border-border/70 p-4"
            >
              <Skeleton className="size-11 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-48 max-w-full" />
                <Skeleton className="h-3 w-64 max-w-full" />
              </div>
              <Skeleton className="hidden h-8 w-24 rounded-lg sm:block" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
