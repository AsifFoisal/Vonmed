import { VonmedLoader } from "@/components/brand/vonmed-loader";
import { Skeleton } from "@/components/ui/skeleton";

export default function CheckoutLoading() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
      <VonmedLoader className="mx-auto mb-6 max-w-[220px] bg-transparent" />
      <Skeleton className="mb-6 h-8 w-48 rounded-lg" />
      <div className="grid gap-6 md:grid-cols-12">
        <Skeleton className="h-[28rem] rounded-2xl md:col-span-7" />
        <Skeleton className="h-72 rounded-2xl md:col-span-5" />
      </div>
    </main>
  );
}
