import type { Metadata } from "next";
import { Suspense } from "react";
import { DoctorsClient } from "./DoctorsClient";

export const metadata: Metadata = {
  title: "Find Verified Specialists",
  description:
    "Browse BMDC-verified cardiologists, neurologists, paediatricians, dermatologists and more across Bangladesh. Filter by specialty, city and consultation fee.",
  alternates: { canonical: "/doctors" },
  openGraph: {
    title: "Find Verified Specialists | Vonmed",
    description:
      "Compare verified specialists by specialty, city, experience and fee across Bangladesh.",
    url: "/doctors",
    siteName: "Vonmed",
    type: "website",
  },
};

function DirectoryFallback() {
  return (
    <div className="container-page py-16" aria-busy="true" aria-label="Loading specialist directory">
      <div className="skeleton h-9 w-64" />
      <div className="skeleton mt-4 h-4 w-full max-w-xl" />
      <div className="skeleton mt-8 h-32 w-full rounded-card" />
      <div className="mt-8 grid auto-rows-fr gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="skeleton h-72 rounded-card" />
        ))}
      </div>
    </div>
  );
}

export default function DoctorsPage() {
  return (
    <Suspense fallback={<DirectoryFallback />}>
      <DoctorsClient />
    </Suspense>
  );
}
