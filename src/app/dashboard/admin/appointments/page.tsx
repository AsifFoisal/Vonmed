import type { Metadata } from "next";
import { AdminAppointmentsClient } from "./AdminAppointmentsClient";

export const metadata: Metadata = {
  title: "All Appointments",
  description:
    "Audit every Vonmed consultation — filter by date and status to review patients, doctors, schedules and payment state.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "All Appointments — Vonmed",
    description:
      "Platform-wide appointment ledger for Vonmed administrators.",
    url: "/dashboard/admin/appointments",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function AdminAppointmentsPage() {
  return <AdminAppointmentsClient />;
}
