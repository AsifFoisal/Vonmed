import { VonmedLoader } from "@/components/brand/vonmed-loader";
import { Skeleton } from "@/components/ui/skeleton";

export default function DoctorsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <VonmedLoader className="mx-auto mb-8 max-w-[220px] bg-transparent" />
      <Skeleton className="mb-8 h-24 w-full rounded-2xl" />
      <div className="grid gap-8 lg:grid-cols-12">
        <Skeleton className="h-96 rounded-2xl lg:col-span-3" />
        <div className="grid gap-6 sm:grid-cols-2 lg:col-span-9 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-80 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
