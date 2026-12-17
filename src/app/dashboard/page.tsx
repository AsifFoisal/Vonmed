import type { Metadata } from "next";
import { DashboardIndexClient } from "./DashboardIndexClient";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Your Vonmed workspace — appointments, schedules, verification and platform records by role.",
  robots: { index: false, follow: false },
};

export default function DashboardIndexPage() {
  return <DashboardIndexClient />;
}
