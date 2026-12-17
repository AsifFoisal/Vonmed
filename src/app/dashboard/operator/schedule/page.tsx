import type { Metadata } from "next";
import { OperatorScheduleClient } from "./OperatorScheduleClient";

export const metadata: Metadata = {
  title: "My Schedule",
  description:
    "Publish and manage your Vonmed consultation slots — dates, times, modes and fees — and see which times are booked.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "My Schedule — Vonmed",
    description:
      "Plan your consultation week and manage bookable slots on Vonmed.",
    url: "/dashboard/operator/schedule",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function OperatorSchedulePage() {
  return <OperatorScheduleClient />;
}
