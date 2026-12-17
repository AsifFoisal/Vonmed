import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardContentSkeleton } from "@/components/dashboard/content-skeleton";
import { AdminDoctorsClient } from "./AdminDoctorsClient";

export const metadata: Metadata = {
  title: "Doctor Verification",
  description:
    "Review BMDC licences and credentials, approve or reject doctor applications, manage verified badges and suspend accounts.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Doctor Verification — Vonmed",
    description:
      "Admin verification queue for Vonmed doctor applications, badges and account access.",
    url: "/dashboard/admin/doctors",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function AdminDoctorsPage() {
  return (
    <Suspense fallback={<DashboardContentSkeleton />}>
      <AdminDoctorsClient />
    </Suspense>
  );
}
