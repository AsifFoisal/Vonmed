import React, { Suspense } from "react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { DoctorsDirectory } from "@/components/doctors/doctors-directory";
import { VonmedLoaderPanel } from "@/components/brand/vonmed-loader";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Find Specialists",
  description:
    "Search BMDC-verified specialist doctors in Bangladesh by department, city, consultation fee in BDT, and rating.",
  path: "/doctors",
});

export default function DoctorsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
            <VonmedLoaderPanel
              className="min-h-[420px] border-0 bg-transparent"
              label="Loading specialists"
            />
          </main>
        }
      >
        <DoctorsDirectory />
      </Suspense>
      <Footer />
    </div>
  );
}
