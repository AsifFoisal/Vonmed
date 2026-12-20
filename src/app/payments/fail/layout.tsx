import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Payment Failed",
  description:
    "Your Vonmed payment could not be completed. Review the transaction details and try again.",
  noIndex: true,
});

export default function PaymentFailLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
