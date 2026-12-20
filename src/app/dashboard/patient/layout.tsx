import React from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Patient Dashboard",
  description:
    "Your Vonmed health dashboard with upcoming consultations, prescriptions, payments, and saved specialists.",
  noIndex: true,
});

export default function PatientDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={["user"]}>
      <DashboardShell role="user">{children}</DashboardShell>
    </RoleGuard>
  );
}
