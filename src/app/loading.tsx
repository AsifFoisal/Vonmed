import { VonmedLoader } from "@/components/brand/vonmed-loader";

export default function RootLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10 sm:px-6">
      <VonmedLoader />
    </div>
  );
}
