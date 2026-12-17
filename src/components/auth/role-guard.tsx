"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, LogOut, ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/brand/logo";
import { FullPageLoader } from "@/components/common/full-page-loader";
import { Button } from "@/components/ui/button";
import { buildLoginUrl } from "@/lib/session";
import { dashboardPathForRole, roleLabel } from "@/lib/roles";
import type { Role } from "@/types/api";

const EXPECTED_LABEL: Record<Role, string> = {
  user: "patient",
  operator: "doctor / operator",
  admin: "administrator",
};

/**
 * Defence-in-depth guard rendered inside every dashboard layout. Middleware
 * already verifies the JWT, but this re-checks the React auth context.
 */
export function RoleGuard({
  allowed,
  children,
}: {
  allowed: Role;
  children: React.ReactNode;
}) {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    if (!loading && !user) {
      router.replace(buildLoginUrl(pathname || "/dashboard"));
    }
  }, [loading, user, router, pathname]);

  if (loading) {
    return <FullPageLoader label="Verifying your access…" />;
  }

  if (!user) {
    return <FullPageLoader label="Redirecting you to sign in…" />;
  }

  if (user.role !== allowed) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background px-4 py-12">
        <div className="hero-mesh pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="relative w-full max-w-lg rounded-card border border-border bg-surface p-7 text-center shadow-card sm:p-10">
          <Link href="/" className="mb-7 inline-flex" aria-label="Vonmed home">
            <Logo />
          </Link>
          <span className="mx-auto mb-4 inline-flex size-14 items-center justify-center rounded-2xl bg-danger/10 text-danger">
            <ShieldAlert className="size-7" aria-hidden="true" />
          </span>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-danger">403 · Access denied</p>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-foreground">
            This workspace isn&apos;t for your account
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            You&apos;re signed in as <span className="font-semibold text-foreground">{user.name}</span>{" "}
            with the <span className="font-semibold text-foreground">{roleLabel(user.role)}</span> role
            {user.role !== allowed
              ? `, but this area is reserved for ${EXPECTED_LABEL[allowed]} accounts.`
              : "."}
          </p>
          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Button asChild>
              <Link href={dashboardPathForRole(user.role)}>
                Go to my {roleLabel(user.role)} dashboard
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">
                <Home className="size-4" aria-hidden="true" />
                Back to home
              </Link>
            </Button>
            <Button variant="ghost" onClick={() => logout()}>
              <LogOut className="size-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
