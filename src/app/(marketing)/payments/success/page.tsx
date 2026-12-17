import type { Metadata } from "next";
import { Suspense } from "react";
import {
  PaymentResultClient,
  PaymentResultFallback,
} from "@/components/payments/payment-result-client";

export const metadata: Metadata = {
  title: "Payment Successful",
  description:
    "Your Vonmed consultation payment has been verified and your booking is confirmed.",
  robots: { index: false, follow: false },
};

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaymentResultFallback />}>
      <PaymentResultClient mode="success" />
    </Suspense>
  );
}
