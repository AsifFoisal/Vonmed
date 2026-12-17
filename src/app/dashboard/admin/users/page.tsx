import type { Metadata } from "next";
import { AdminUsersClient } from "./AdminUsersClient";

export const metadata: Metadata = {
  title: "Users & Roles",
  description:
    "Search every Vonmed account, adjust roles between patients, doctors and admins, and suspend or restore access.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Users & Roles — Vonmed",
    description:
      "Admin directory for Vonmed accounts, role changes and suspension controls.",
    url: "/dashboard/admin/users",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function AdminUsersPage() {
  return <AdminUsersClient />;
}
