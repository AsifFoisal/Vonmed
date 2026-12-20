import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Transactions",
  description:
    "Inspect all consultation payments and transaction records across Vonmed.",
  noIndex: true,
});

export default function AdminTransactionsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
