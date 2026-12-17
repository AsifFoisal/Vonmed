import type { Metadata } from "next";
import { AdminOverviewClient } from "./AdminOverviewClient";

export const metadata: Metadata = {
  title: "Admin Overview",
  description:
    "Monitor Vonmed platform revenue, users, doctor verification, active consultations and top departments.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Admin Overview — Vonmed",
    description:
      "Platform revenue, account roles, doctor verification and consultation activity on Vonmed.",
    url: "/dashboard/admin",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function AdminOverviewPage() {
  return <AdminOverviewClient />;
}
