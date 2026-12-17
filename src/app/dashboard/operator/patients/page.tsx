import type { Metadata } from "next";
import { OperatorPatientsClient } from "./OperatorPatientsClient";

export const metadata: Metadata = {
  title: "Patients & Consultations",
  description:
    "Review patient consultations booked with you — mark attendance, update statuses, issue prescriptions and download invoices.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Patients & Consultations — Vonmed",
    description:
      "Manage your Vonmed patient queue, attendance, prescriptions and invoices.",
    url: "/dashboard/operator/patients",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function OperatorPatientsPage() {
  return <OperatorPatientsClient />;
}
