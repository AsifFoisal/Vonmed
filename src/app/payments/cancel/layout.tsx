import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Payment Cancelled",
  description:
    "Your Vonmed checkout was cancelled before payment. Your appointment has not been confirmed.",
  noIndex: true,
});

export default function PaymentCancelLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
