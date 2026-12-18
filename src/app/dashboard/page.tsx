"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { getRoleDashboardPath } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardRedirectPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login?callbackUrl=%2Fdashboard");
    } else {
      router.replace(getRoleDashboardPath(user.role));
    }
  }, [user, loading, router]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-8">
      <Skeleton className="h-12 w-56 rounded-xl" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    </div>
  );
}
