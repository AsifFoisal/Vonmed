import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Secure Checkout",
  description:
    "Review your consultation details and complete payment to confirm your Vonmed appointment.",
  noIndex: true,
});

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
