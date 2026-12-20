import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "My Appointments",
  description:
    "View and manage your Vonmed consultation bookings, statuses, and review history.",
  noIndex: true,
});

export default function PatientAppointmentsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
