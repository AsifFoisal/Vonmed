import type { Metadata } from "next";
import { PatientSavedClient } from "./PatientSavedClient";

export const metadata: Metadata = {
  title: "Saved Specialists",
  description:
    "Compare and book the verified specialists you've bookmarked on Vonmed — fees, experience, clinics and availability.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Saved Specialists — Vonmed",
    description:
      "Your bookmarked doctors on Vonmed, ready to compare and book.",
    url: "/dashboard/patient/saved",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function PatientSavedPage() {
  return <PatientSavedClient />;
}
