import React from "react";
import { RoleGuard } from "@/components/auth/role-guard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Doctor Dashboard",
  description:
    "Your Vonmed practice dashboard with appointment analytics, patient queue, schedule, and earnings.",
  noIndex: true,
});

export default function OperatorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRoles={["operator"]}>
      <DashboardShell role="operator">{children}</DashboardShell>
    </RoleGuard>
  );
}
