import type { Metadata } from "next";
import { OperatorEarningsClient } from "./OperatorEarningsClient";

export const metadata: Metadata = {
  title: "Earnings & Payments",
  description:
    "Review your Vonmed consultation revenue by month, SSLCommerz payment records and downloadable invoices.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Earnings & Payments — Vonmed",
    description:
      "Consultation revenue, payment records and invoices for your Vonmed practice.",
    url: "/dashboard/operator/earnings",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function OperatorEarningsPage() {
  return <OperatorEarningsClient />;
}
