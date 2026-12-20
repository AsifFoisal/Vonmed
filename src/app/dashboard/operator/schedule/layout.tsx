import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Manage Schedule",
  description:
    "Configure your consultation hours, slot durations, and weekly availability on Vonmed.",
  noIndex: true,
});

export default function OperatorScheduleLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
