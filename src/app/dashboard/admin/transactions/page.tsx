import type { Metadata } from "next";
import { AdminTransactionsClient } from "./AdminTransactionsClient";

export const metadata: Metadata = {
  title: "Transactions",
  description:
    "Audit Vonmed SSLCommerz payments — search by transaction or booking reference, filter by status and download paid invoices.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Transactions — Vonmed",
    description:
      "Platform-wide payment ledger and invoice access for Vonmed administrators.",
    url: "/dashboard/admin/transactions",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function AdminTransactionsPage() {
  return <AdminTransactionsClient />;
}
