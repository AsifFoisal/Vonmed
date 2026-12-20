import React from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Admin Dashboard",
  description:
    "Vonmed administration console for revenue analytics, doctor verification, departments, users, and transactions.",
  noIndex: true,
});

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={["admin"]}>
      <DashboardShell role="admin">{children}</DashboardShell>
    </RoleGuard>
  );
}
