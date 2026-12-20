import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "All Appointments",
  description:
    "Monitor and manage every consultation booked on Vonmed across all departments.",
  noIndex: true,
});

export default function AdminAppointmentsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
