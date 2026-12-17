import type { Metadata } from "next";
import { Suspense } from "react";
import {
  PaymentResultClient,
  PaymentResultFallback,
} from "@/components/payments/payment-result-client";

export const metadata: Metadata = {
  title: "Payment Failed",
  description:
    "Your SSLCommerz payment didn't complete. Retry checkout to confirm your Vonmed appointment.",
  robots: { index: false, follow: false },
};

export default function PaymentFailPage() {
  return (
    <Suspense fallback={<PaymentResultFallback />}>
      <PaymentResultClient mode="fail" />
    </Suspense>
  );
}
