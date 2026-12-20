import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Payment Successful",
  description:
    "Your Vonmed consultation payment is confirmed. View your appointment details and download the invoice.",
  noIndex: true,
});

export default function PaymentSuccessLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
