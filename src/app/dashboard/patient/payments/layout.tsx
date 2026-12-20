import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "My Payments",
  description:
    "Review your Vonmed payment history, invoices, and transaction statuses.",
  noIndex: true,
});

export default function PatientPaymentsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
