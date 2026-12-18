import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { DoctorsDirectory } from "@/components/doctors/doctors-directory";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Find Specialists",
  description:
    "Search BMDC-verified specialist doctors in Bangladesh by department, city, consultation fee in BDT, and rating.",
};

export default function DoctorsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
            <Skeleton className="mb-8 h-24 w-full rounded-2xl" />
            <div className="grid gap-6 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-80 rounded-2xl" />
              ))}
            </div>
          </main>
        }
      >
        <DoctorsDirectory />
      </Suspense>
      <Footer />
    </div>
  );
}
