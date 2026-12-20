import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Earnings & Analytics",
  description:
    "Track your consultation revenue, monthly performance, and patient ratings on Vonmed.",
  noIndex: true,
});

export default function OperatorEarningsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
