import type { Metadata } from "next";
import { AdminDepartmentsClient } from "./AdminDepartmentsClient";

export const metadata: Metadata = {
  title: "Departments",
  description:
    "Manage Vonmed medical specialties — create departments, update icons, descriptions and visibility, or remove them from the catalogue.",
  robots: { index: false, follow: false },
  openGraph: {
    title: "Departments — Vonmed",
    description:
      "Admin management for the Vonmed specialty catalogue used by patients and doctors.",
    url: "/dashboard/admin/departments",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function AdminDepartmentsPage() {
  return <AdminDepartmentsClient />;
}
