import type { Metadata } from "next";
import { PatientPaymentsClient } from "./PatientPaymentsClient";

export const metadata: Metadata = {
  title: "Payment History",
  description:
    "Review your Vonmed consultation payments, SSLCommerz transaction IDs and download invoice PDFs for successful payments.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Payment History — Vonmed",
    description:
      "Your consultation receipts, transaction IDs and downloadable invoices on Vonmed.",
    url: "/dashboard/patient/payments",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function PatientPaymentsPage() {
  return <PatientPaymentsClient />;
}
