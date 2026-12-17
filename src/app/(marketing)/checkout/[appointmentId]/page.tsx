import type { Metadata } from "next";
import { CheckoutClient } from "./CheckoutClient";

export const metadata: Metadata = {
  title: "Secure Checkout",
  description:
    "Review your Vonmed consultation booking and pay securely through SSLCommerz sandbox.",
  robots: { index: false, follow: false },
};

interface CheckoutPageProps {
  params: Promise<{ appointmentId: string }>;
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { appointmentId } = await params;
  return <CheckoutClient appointmentId={appointmentId} />;
}
