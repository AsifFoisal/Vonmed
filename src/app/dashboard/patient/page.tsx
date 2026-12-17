import type { Metadata } from "next";
import { PatientOverviewClient } from "./PatientOverviewClient";

export const metadata: Metadata = {
  title: "Patient Dashboard",
  description:
    "See your next Vonmed consultation, completed visits, payments and saved specialists in one place.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Patient Dashboard — Vonmed",
    description:
      "Your upcoming consultations, payment history and saved specialists on Vonmed.",
    url: "/dashboard/patient",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function PatientOverviewPage() {
  return <PatientOverviewClient />;
}
