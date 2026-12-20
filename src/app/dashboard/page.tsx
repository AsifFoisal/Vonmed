"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { getRoleDashboardPath } from "@/lib/utils";
import { VonmedLoaderPanel } from "@/components/brand/vonmed-loader";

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
    <div className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-4 py-8">
      <VonmedLoaderPanel
        className="min-h-[50vh] w-full max-w-md border-0 bg-transparent"
        label="Opening your dashboard"
      />
    </div>
  );
}
