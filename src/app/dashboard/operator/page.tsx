import type { Metadata } from "next";
import { OperatorOverviewClient } from "./OperatorOverviewClient";

export const metadata: Metadata = {
  title: "Doctor Dashboard",
  description:
    "Your Vonmed practice overview — appointments, revenue by month, patient ratings, recent payments and quick actions.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Doctor Dashboard — Vonmed",
    description:
      "Consultation volume, revenue and patient feedback for your Vonmed practice.",
    url: "/dashboard/operator",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function OperatorOverviewPage() {
  return <OperatorOverviewClient />;
}
