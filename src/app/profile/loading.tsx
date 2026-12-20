import { VonmedLoader } from "@/components/brand/vonmed-loader";
import { Skeleton } from "@/components/ui/skeleton";

export default function ProfileLoading() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-12">
      <VonmedLoader className="mx-auto max-w-[220px] bg-transparent" />
      <Skeleton className="h-36 w-full rounded-2xl" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}
