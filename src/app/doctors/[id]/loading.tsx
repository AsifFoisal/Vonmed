import { VonmedLoader } from "@/components/brand/vonmed-loader";
import { Skeleton } from "@/components/ui/skeleton";

export default function DoctorDetailLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <VonmedLoader className="mx-auto mb-8 max-w-[220px] bg-transparent" />
      <Skeleton className="mb-6 h-6 w-60" />
      <div className="grid gap-8 lg:grid-cols-12">
        <Skeleton className="h-96 rounded-2xl lg:col-span-8" />
        <Skeleton className="h-96 rounded-2xl lg:col-span-4" />
      </div>
    </div>
  );
}
