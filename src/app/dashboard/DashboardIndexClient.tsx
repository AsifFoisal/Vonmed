"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { FullPageLoader } from "@/components/common/full-page-loader";
import { dashboardPathForRole } from "@/lib/roles";
import { buildLoginUrl } from "@/lib/session";

/**
 * `/dashboard` is shared across roles — send each account to its own
 * workspace (or to sign in when there is no session).
 */
export function DashboardIndexClient() {
  const router = useRouter();
  const { user, loading } = useAuth();

  React.useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(buildLoginUrl("/dashboard"));
      return;
    }
    router.replace(dashboardPathForRole(user.role));
  }, [loading, user, router]);

  return (
    <FullPageLoader
      label={
        loading
          ? "Checking your workspace…"
          : "Taking you to your dashboard…"
      }
    />
  );
}
