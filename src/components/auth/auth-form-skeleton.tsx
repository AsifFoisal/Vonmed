import { Skeleton } from "@/components/ui/skeleton";

/** Lightweight skeleton shown while auth search params resolve. */
export function AuthFormSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading sign-in form">
      <div className="space-y-2.5">
        <Skeleton className="h-4 w-24 rounded-full" />
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-full" />
      </div>
      <div className="space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl" />
      </div>
      <Skeleton className="h-11 w-full rounded-xl" />
      <Skeleton className="mx-auto h-4 w-48" />
    </div>
  );
}
