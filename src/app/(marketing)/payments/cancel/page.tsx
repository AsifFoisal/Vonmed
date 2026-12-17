import type { Metadata } from "next";
import { Suspense } from "react";
import {
  PaymentResultClient,
  PaymentResultFallback,
} from "@/components/payments/payment-result-client";

export const metadata: Metadata = {
  title: "Payment Cancelled",
  description:
    "Your Vonmed payment was cancelled before completion. Retry payment or release the slot.",
  robots: { index: false, follow: false },
};

export default function PaymentCancelPage() {
  return (
    <Suspense fallback={<PaymentResultFallback />}>
      <PaymentResultClient mode="cancel" />
    </Suspense>
  );
}
