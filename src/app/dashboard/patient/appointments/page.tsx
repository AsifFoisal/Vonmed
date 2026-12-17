import { Suspense } from "react";
import type { Metadata } from "next";
import {
  PatientAppointmentsClient,
  PatientAppointmentsSkeleton,
} from "./PatientAppointmentsClient";

export const metadata: Metadata = {
  title: "My Appointments",
  description:
    "View upcoming, completed and cancelled Vonmed consultations, cancel bookings, download invoices and prescriptions, and leave reviews.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "My Appointments — Vonmed",
    description:
      "Manage upcoming consultations, prescriptions, invoices and reviews on Vonmed.",
    url: "/dashboard/patient/appointments",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function PatientAppointmentsPage() {
  return (
    <Suspense fallback={<PatientAppointmentsSkeleton />}>
      <PatientAppointmentsClient />
    </Suspense>
  );
}
