"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock,
  CreditCard,
  LayoutDashboard,
  Layers,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { ErrorState } from "@/components/common/error-state";
import {
  DepartmentBarChart,
  RevenueAreaChart,
  RoleDonutChart,
} from "@/components/dashboard/charts";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import {
  cn,
  formatMonthLabel,
  formatNumber,
  formatTaka,
} from "@/lib/utils";
import type { AdminAnalytics } from "@/types/api";

function safeNumber(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

/* -------------------------------------------------------------------------- */
/* Skeleton                                                                    */
/* -------------------------------------------------------------------------- */

function OverviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading platform analytics" className="space-y-6">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 5 }).map((_, index) => (
          <StatCardSkeleton
            key={index}
            className={index === 0 ? "xl:col-span-2" : undefined}
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-2">
          <div className="mb-5 space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
          </div>
          <div className="flex h-[290px] items-end gap-2.5 px-2" aria-hidden="true">
            {[38, 55, 48, 70, 62, 84, 76].map((height, index) => (
              <Skeleton
                key={index}
                className="flex-1 rounded-lg"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
        <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2.5">
            <Skeleton className="size-9 rounded-xl" />
            <Skeleton className="h-5 w-36" />
          </div>
          <div className="mt-6 flex flex-col items-center gap-5 sm:flex-row">
            <Skeleton className="size-[190px] shrink-0 rounded-full" />
            <div className="w-full flex-1 space-y-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-4 w-full" />
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-2">
          <Skeleton className="h-5 w-52" />
          <div className="mt-6 space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full rounded-lg" />
            ))}
          </div>
        </div>
        <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
          <Skeleton className="h-5 w-36" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shortcuts                                                                   */
/* -------------------------------------------------------------------------- */

function buildShortcuts(pendingVerifications: number) {
  return [
    {
      href: "/dashboard/admin/doctors?status=pending",
      label: "Doctor verification",
      description:
        pendingVerifications > 0
          ? `${formatNumber(pendingVerifications)} credential${
              pendingVerifications === 1 ? "" : "s"
            } waiting for review`
          : "Review BMDC licences, approve or reject profiles",
      icon: BadgeCheck,
    },
    {
      href: "/dashboard/admin/users",
      label: "Users & roles",
      description: "Change account roles, suspend or restore access",
      icon: Users,
    },
    {
      href: "/dashboard/admin/appointments",
      label: "Appointments",
      description: "Filter every booking by date and status",
      icon: CalendarDays,
    },
    {
      href: "/dashboard/admin/transactions",
      label: "Transactions",
      description: "Audit SSLCommerz payments and totals",
      icon: Receipt,
    },
    {
      href: "/dashboard/admin/departments",
      label: "Departments",
      description: "Manage the specialty catalogue patients browse",
      icon: Layers,
    },
  ] as const;
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

export function AdminOverviewClient() {
  const analyticsQuery = useQuery({
    queryKey: queryKeys.analytics("admin"),
    queryFn: () => apiFetch<AdminAnalytics>("/analytics/admin"),
  });

  const summary = React.useMemo(() => {
    const raw = analyticsQuery.data?.summary;
    return {
      totalRevenue: safeNumber(raw?.totalRevenue),
      totalUsers: safeNumber(raw?.totalUsers),
      totalPatients: safeNumber(raw?.totalPatients),
      totalDoctors: safeNumber(raw?.totalDoctors),
      pendingVerifications: safeNumber(raw?.pendingVerifications),
      activeAppointments: safeNumber(raw?.activeAppointments),
    };
  }, [analyticsQuery.data]);

  const revenueByMonth = React.useMemo(
    () =>
      Array.isArray(analyticsQuery.data?.revenueByMonth)
        ? analyticsQuery.data.revenueByMonth
        : [],
    [analyticsQuery.data]
  );

  const topDepartments = React.useMemo(
    () =>
      Array.isArray(analyticsQuery.data?.topDepartments)
        ? analyticsQuery.data.topDepartments
        : [],
    [analyticsQuery.data]
  );

  const roleBreakdown = React.useMemo(
    () =>
      Array.isArray(analyticsQuery.data?.roleBreakdown)
        ? analyticsQuery.data.roleBreakdown
        : [],
    [analyticsQuery.data]
  );

  const hasRevenueData = React.useMemo(
    () => revenueByMonth.some((item) => safeNumber(item.revenue) > 0),
    [revenueByMonth]
  );

  const hasDepartmentData = React.useMemo(
    () => topDepartments.some((item) => safeNumber(item.appointments) > 0),
    [topDepartments]
  );

  const hasRoleData = React.useMemo(
    () => roleBreakdown.some((item) => safeNumber(item.count) > 0),
    [roleBreakdown]
  );

  const shortcuts = React.useMemo(
    () => buildShortcuts(summary.pendingVerifications),
    [summary.pendingVerifications]
  );

  const isLoading = analyticsQuery.isPending;
  const isError = analyticsQuery.isError;

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Admin console"
        title="Platform Overview"
        icon={LayoutDashboard}
        description="Monitor doctor verification, accounts, consultations and revenue across Vonmed from one live operations view."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => void analyticsQuery.refetch()}
              disabled={analyticsQuery.isFetching}
            >
              <RefreshCw
                className={cn(
                  "size-4",
                  analyticsQuery.isFetching && "animate-spin"
                )}
                aria-hidden="true"
              />
              Refresh
            </Button>
            <Button asChild>
              <Link href="/dashboard/admin/doctors?status=pending">
                <BadgeCheck aria-hidden="true" />
                Review verifications
              </Link>
            </Button>
          </>
        }
      />

      {isError ? (
        <ErrorState
          title="We couldn't load platform analytics"
          message="Platform totals and charts are temporarily unavailable. Please check your connection and try again."
          onRetry={() => void analyticsQuery.refetch()}
          retrying={analyticsQuery.isFetching}
        />
      ) : isLoading ? (
        <OverviewSkeleton />
      ) : (
        <div className="space-y-6">
          {/* KPIs */}
          <section aria-label="Platform summary">
            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              <StatCard
                className="xl:col-span-2"
                label="Total revenue"
                value={formatTaka(summary.totalRevenue)}
                hint="Paid consultations recorded across Vonmed"
                icon={Wallet}
                tone="success"
                href="/dashboard/admin/transactions"
                actionLabel="View transactions"
              />
              <StatCard
                label="Total users"
                value={formatNumber(summary.totalUsers)}
                hint={`${formatNumber(summary.totalPatients)} patient${
                  summary.totalPatients === 1 ? "" : "s"
                } · ${formatNumber(summary.totalDoctors)} doctor${
                  summary.totalDoctors === 1 ? "" : "s"
                }`}
                icon={Users}
                tone="primary"
                href="/dashboard/admin/users"
                actionLabel="Manage users"
              />
              <StatCard
                label="Doctors"
                value={formatNumber(summary.totalDoctors)}
                hint="Specialist accounts across all departments"
                icon={Stethoscope}
                tone="info"
                href="/dashboard/admin/doctors"
                actionLabel="View doctors"
              />
              <StatCard
                label="Pending verifications"
                value={formatNumber(summary.pendingVerifications)}
                hint={
                  summary.pendingVerifications > 0
                    ? "Awaiting BMDC credential review"
                    : "All caught up — nothing pending"
                }
                icon={Clock}
                tone="warning"
                href="/dashboard/admin/doctors?status=pending"
                actionLabel="Review queue"
              />
              <StatCard
                label="Active appointments"
                value={formatNumber(summary.activeAppointments)}
                hint="Pending, confirmed or in progress"
                icon={CalendarDays}
                tone="violet"
                href="/dashboard/admin/appointments"
                actionLabel="View appointments"
              />
            </div>
          </section>

          {/* Pending verification alert */}
          {summary.pendingVerifications > 0 ? (
            <Alert variant="warning">
              <ShieldCheck aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <AlertTitle>
                  {formatNumber(summary.pendingVerifications)} doctor
                  verification
                  {summary.pendingVerifications === 1 ? "" : "s"} awaiting
                  review
                </AlertTitle>
                <AlertDescription>
                  <p>
                    Profiles stay hidden from public search until their BMDC
                    licence and credentials are approved. Review them so patients
                    can book these specialists.
                  </p>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="mt-2.5 border-amber-600/30 bg-transparent text-current hover:bg-amber-500/10 hover:text-current"
                  >
                    <Link href="/dashboard/admin/doctors?status=pending">
                      Review pending verifications
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </AlertDescription>
              </div>
            </Alert>
          ) : null}

          {/* Revenue + roles */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section
              aria-labelledby="admin-revenue-heading"
              className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-2"
            >
              <div className="mb-4">
                <h2
                  id="admin-revenue-heading"
                  className="font-display text-lg font-bold tracking-tight text-foreground"
                >
                  Revenue by month
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Paid consultation revenue processed through SSLCommerz across
                  the platform.
                </p>
              </div>

              {hasRevenueData ? (
                <RevenueAreaChart data={revenueByMonth} />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/50 px-4 py-12 text-center">
                  <TrendingUp
                    className="size-6 text-muted-foreground/70"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-foreground">
                    No platform revenue yet
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                    Monthly revenue will appear here as soon as patients start
                    paying for consultations.
                  </p>
                </div>
              )}

              {hasRevenueData ? (
                <table className="sr-only">
                  <caption>Platform revenue by month</caption>
                  <thead>
                    <tr>
                      <th scope="col">Month</th>
                      <th scope="col">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {revenueByMonth.map((item) => (
                      <tr key={item.month}>
                        <th scope="row">{formatMonthLabel(item.month)}</th>
                        <td>{formatTaka(safeNumber(item.revenue))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
            </section>

            <section
              aria-labelledby="admin-roles-heading"
              className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
            >
              <h2
                id="admin-roles-heading"
                className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-foreground"
              >
                <span
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <UserRound className="size-[18px]" />
                </span>
                Account roles
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                How Vonmed accounts are split between patients, doctors and
                administrators.
              </p>

              {hasRoleData ? (
                <div className="mt-4 flex-1">
                  <RoleDonutChart data={roleBreakdown} />
                </div>
              ) : (
                <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/50 px-4 py-10 text-center">
                  <Users
                    className="size-6 text-muted-foreground/70"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-foreground">
                    No accounts to summarise
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                    Registered accounts will be grouped by role here.
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* Departments + shortcuts */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section
              aria-labelledby="admin-departments-heading"
              className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-2"
            >
              <div className="mb-2">
                <h2
                  id="admin-departments-heading"
                  className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-foreground"
                >
                  <span
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                    aria-hidden="true"
                  >
                    <Building2 className="size-[18px]" />
                  </span>
                  Top departments
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Specialties ranked by consultation volume across the platform.
                </p>
              </div>

              {hasDepartmentData ? (
                <>
                  <div className="mt-2 flex-1">
                    <DepartmentBarChart data={topDepartments} />
                  </div>
                  <table className="sr-only">
                    <caption>Top departments by consultations</caption>
                    <thead>
                      <tr>
                        <th scope="col">Department</th>
                        <th scope="col">Consultations</th>
                        <th scope="col">Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topDepartments.map((item) => (
                        <tr key={item.name}>
                          <th scope="row">{item.name || "Unassigned"}</th>
                          <td>{formatNumber(safeNumber(item.appointments))}</td>
                          <td>{formatTaka(safeNumber(item.revenue))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/50 px-4 py-12 text-center">
                  <Building2
                    className="size-6 text-muted-foreground/70"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-foreground">
                    No department activity yet
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                    Once patients book consultations, the busiest specialties
                    will be ranked here.
                  </p>
                  <Button asChild variant="outline" size="sm" className="mt-4">
                    <Link href="/dashboard/admin/departments">
                      <Layers aria-hidden="true" />
                      Manage departments
                    </Link>
                  </Button>
                </div>
              )}
            </section>

            <section
              aria-labelledby="admin-shortcuts-heading"
              className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
            >
              <h2
                id="admin-shortcuts-heading"
                className="font-display text-lg font-bold tracking-tight text-foreground"
              >
                Admin shortcuts
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Jump straight to the records and tools you manage most often.
              </p>
              <ul className="mt-4 flex flex-1 flex-col gap-2.5">
                {shortcuts.map((shortcut) => {
                  const Icon = shortcut.icon;
                  return (
                    <li key={shortcut.href} className="flex-1">
                      <Link
                        href={shortcut.href}
                        className="group flex h-full items-center gap-3 rounded-xl border border-border/80 bg-background/45 p-3.5 outline-none transition-colors hover:border-primary/35 hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        <span
                          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                          aria-hidden="true"
                        >
                          <Icon className="size-[18px]" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-foreground group-hover:text-primary">
                            {shortcut.label}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                            {shortcut.description}
                          </span>
                        </span>
                        <ChevronRight
                          className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <CreditCard
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              Figures come from live platform analytics and update whenever
              appointments, payments or accounts change.{" "}
              <Link
                href="/dashboard/admin/transactions"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Open transaction ledger
              </Link>
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
