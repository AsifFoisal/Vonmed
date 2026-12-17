"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  CreditCard,
  Receipt,
  Star,
  TrendingUp,
  UserRound,
  Wallet,
  XCircle,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { RatingStars } from "@/components/common/rating-stars";
import { PaymentStatusBadge } from "@/components/common/status-badges";
import { MonthlyPerformanceChart } from "@/components/dashboard/charts";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { OperatorVerificationBanner } from "@/components/dashboard/verification-banner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import {
  firstName,
  formatDateValue,
  formatMonthLabel,
  formatNumber,
  formatTaka,
  formatTime,
  greetingForNow,
} from "@/lib/utils";
import type { OperatorAnalytics, Payment } from "@/types/api";

function safeNumber(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

function OverviewDataSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading practice analytics" className="space-y-6">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-2">
          <div className="mb-5 space-y-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
          </div>
          <div className="flex h-[290px] items-end gap-2.5" aria-hidden="true">
            {[42, 68, 54, 82, 60, 92, 72].map((height, index) => (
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
          <div className="mt-6 space-y-6">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="space-y-2.5">
                <div className="flex justify-between">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3.5 w-10" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
                <Skeleton className="h-3 w-44" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-6 h-[78px] w-full rounded-xl" />
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-2">
          <Skeleton className="h-5 w-40" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3.5">
                <Skeleton className="size-10 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-44 max-w-full" />
                  <Skeleton className="h-3 w-56 max-w-full" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
          <Skeleton className="h-5 w-36" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-12 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const QUICK_LINKS = [
  {
    href: "/dashboard/operator/schedule",
    label: "Manage schedule",
    description: "Publish, edit or close consultation slots",
    icon: CalendarClock,
  },
  {
    href: "/dashboard/operator/patients",
    label: "Patient queue",
    description: "Track attendance, statuses and prescriptions",
    icon: ClipboardList,
  },
  {
    href: "/dashboard/operator/earnings",
    label: "Earnings & payments",
    description: "Review consultation revenue and payouts data",
    icon: Wallet,
  },
  {
    href: "/profile?tab=credentials",
    label: "Profile & credentials",
    description: "Update BMDC licence, clinic and consultation fee",
    icon: UserRound,
  },
] as const;

export function OperatorOverviewClient() {
  const { user } = useAuth();

  const analyticsQuery = useQuery({
    queryKey: queryKeys.analytics("operator"),
    queryFn: () => apiFetch<OperatorAnalytics>("/analytics/operator"),
  });

  const summary = React.useMemo(() => {
    const raw = analyticsQuery.data?.summary;
    return {
      totalAppointments: safeNumber(raw?.totalAppointments),
      completedAppointments: safeNumber(raw?.completedAppointments),
      cancelledAppointments: safeNumber(raw?.cancelledAppointments),
      totalRevenue: safeNumber(raw?.totalRevenue),
      avgRating: safeNumber(raw?.avgRating),
      ratingCount: safeNumber(raw?.ratingCount),
    };
  }, [analyticsQuery.data]);

  const monthly = React.useMemo(
    () =>
      Array.isArray(analyticsQuery.data?.monthly)
        ? analyticsQuery.data.monthly
        : [],
    [analyticsQuery.data]
  );

  const recentPayments = React.useMemo<Payment[]>(
    () =>
      Array.isArray(analyticsQuery.data?.recentPayments)
        ? analyticsQuery.data.recentPayments
        : [],
    [analyticsQuery.data]
  );

  const hasMonthlyData = React.useMemo(
    () =>
      monthly.some(
        (item) =>
          safeNumber(item.appointments) > 0 || safeNumber(item.revenue) > 0
      ),
    [monthly]
  );

  const latestMonth = monthly.length > 0 ? monthly[monthly.length - 1] : null;

  const completionRate = clampPercent(
    summary.totalAppointments > 0
      ? (summary.completedAppointments / summary.totalAppointments) * 100
      : 0
  );
  const cancellationRate = clampPercent(
    summary.totalAppointments > 0
      ? (summary.cancelledAppointments / summary.totalAppointments) * 100
      : 0
  );

  const verificationStatus = user?.doctorProfile?.verificationStatus;
  const isApproved = verificationStatus === "approved";

  const isLoading = analyticsQuery.isPending;
  const isError = analyticsQuery.isError;

  return (
    <div>
      <DashboardPageHeader
        eyebrow={`${greetingForNow()}, ${firstName(user?.name)}`}
        title="Practice Overview"
        icon={TrendingUp}
        description="Your consultations, revenue, schedule and patient feedback across Vonmed — updated from live practice analytics."
        actions={
          <>
            {isApproved && user?._id ? (
              <Button asChild variant="outline">
                <Link href={`/doctors/${encodeURIComponent(user._id)}`}>
                  View public profile
                  <ArrowUpRight aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
            <Button asChild>
              <Link href="/dashboard/operator/schedule">
                <CalendarClock aria-hidden="true" />
                Manage schedule
              </Link>
            </Button>
          </>
        }
      />

      <OperatorVerificationBanner className="mb-6" />

      {isError ? (
        <ErrorState
          title="We couldn't load your practice analytics"
          message="Your consultation summary and charts are temporarily unavailable. Please check your connection and try again."
          onRetry={() => void analyticsQuery.refetch()}
          retrying={analyticsQuery.isFetching}
        />
      ) : isLoading ? (
        <OverviewDataSkeleton />
      ) : (
        <>
          {/* KPIs */}
          <section aria-label="Practice summary" className="mb-6">
            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total appointments"
                value={formatNumber(summary.totalAppointments)}
                hint={
                  summary.totalAppointments > 0
                    ? `${formatNumber(summary.cancelledAppointments)} cancelled so far`
                    : "Bookings from patients will appear here"
                }
                icon={CalendarDays}
                tone="primary"
                href="/dashboard/operator/patients"
                actionLabel="Open patient queue"
              />
              <StatCard
                label="Completed"
                value={formatNumber(summary.completedAppointments)}
                hint={
                  summary.totalAppointments > 0
                    ? `${Math.round(completionRate)}% completion rate`
                    : "Finished consultations are counted here"
                }
                icon={CheckCircle2}
                tone="success"
              />
              <StatCard
                label="Total revenue"
                value={formatTaka(summary.totalRevenue)}
                hint="Paid consultation fees recorded on Vonmed"
                icon={Wallet}
                tone="info"
                href="/dashboard/operator/earnings"
                actionLabel="View earnings"
              />
              <StatCard
                label="Average rating"
                value={
                  summary.ratingCount > 0 && summary.avgRating > 0
                    ? summary.avgRating.toFixed(1)
                    : "—"
                }
                hint={
                  summary.ratingCount > 0
                    ? `${formatNumber(summary.ratingCount)} patient rating${
                        summary.ratingCount === 1 ? "" : "s"
                      }`
                    : "No patient ratings yet"
                }
                icon={Star}
                tone="warning"
              />
            </div>
          </section>

          {/* Charts + snapshot */}
          <div className="mb-6 grid gap-6 lg:grid-cols-3">
            <section
              aria-labelledby="monthly-performance-heading"
              className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-2"
            >
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2
                    id="monthly-performance-heading"
                    className="font-display text-lg font-bold tracking-tight text-foreground"
                  >
                    Consultations &amp; revenue by month
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Bars show appointment volume on the left axis; the line tracks
                    your revenue on the right axis.
                  </p>
                </div>
              </div>

              {hasMonthlyData ? (
                <MonthlyPerformanceChart data={monthly} />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/50 px-4 py-12 text-center">
                  <TrendingUp
                    className="size-6 text-muted-foreground/70"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-foreground">
                    No monthly activity yet
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                    Once patients start booking and completing consultations, your
                    monthly volume and revenue trend will appear here.
                  </p>
                </div>
              )}

              {/* Screen-reader table equivalent for the chart */}
              {hasMonthlyData ? (
                <table className="sr-only">
                  <caption>Monthly consultations and revenue</caption>
                  <thead>
                    <tr>
                      <th scope="col">Month</th>
                      <th scope="col">Consultations</th>
                      <th scope="col">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthly.map((item) => (
                      <tr key={item.month}>
                        <th scope="row">{formatMonthLabel(item.month)}</th>
                        <td>{formatNumber(safeNumber(item.appointments))}</td>
                        <td>{formatTaka(safeNumber(item.revenue))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : null}
            </section>

            <section
              aria-labelledby="practice-snapshot-heading"
              className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
            >
              <h2
                id="practice-snapshot-heading"
                className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-foreground"
              >
                <span
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <TrendingUp className="size-[18px]" />
                </span>
                Practice snapshot
              </h2>

              <dl className="mt-5 space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <dt className="font-medium text-muted-foreground">
                      Completion rate
                    </dt>
                    <dd className="font-semibold tabular-nums text-foreground">
                      {Math.round(completionRate)}%
                    </dd>
                  </div>
                  <div
                    className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                      style={{ width: `${completionRate}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {formatNumber(summary.completedAppointments)} of{" "}
                    {formatNumber(summary.totalAppointments)} consultations
                    completed
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <dt className="font-medium text-muted-foreground">
                      Cancellation rate
                    </dt>
                    <dd className="font-semibold tabular-nums text-foreground">
                      {Math.round(cancellationRate)}%
                    </dd>
                  </div>
                  <div
                    className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-rose-500 transition-[width] duration-500"
                      style={{ width: `${cancellationRate}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {formatNumber(summary.cancelledAppointments)} appointment
                    {summary.cancelledAppointments === 1 ? "" : "s"} cancelled by
                    patients
                  </p>
                </div>

                {latestMonth ? (
                  <div className="rounded-xl border border-border/70 bg-background/50 p-3.5">
                    <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Latest month · {formatMonthLabel(latestMonth.month)}
                    </dt>
                    <dd className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-display text-xl font-extrabold tracking-tight text-foreground tabular-nums">
                        {formatTaka(safeNumber(latestMonth.revenue))}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        from {formatNumber(safeNumber(latestMonth.appointments))}{" "}
                        consultation
                        {safeNumber(latestMonth.appointments) === 1 ? "" : "s"}
                      </span>
                    </dd>
                  </div>
                ) : null}
              </dl>

              <div className="mt-auto pt-5">
                <div className="rounded-xl border border-border/70 bg-background/50 p-3.5 text-xs">
                  <p className="font-semibold text-foreground">Patient feedback</p>
                  {summary.ratingCount > 0 && summary.avgRating > 0 ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <RatingStars
                        rating={summary.avgRating}
                        count={summary.ratingCount}
                        starClassName="size-3.5"
                      />
                    </div>
                  ) : (
                    <p className="mt-1 text-muted-foreground">
                      No ratings yet — patients can review a consultation once it&apos;s
                      completed.
                    </p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Recent payments + quick links */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section
              aria-labelledby="operator-recent-payments-heading"
              className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-2"
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2
                  id="operator-recent-payments-heading"
                  className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
                >
                  <span
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                    aria-hidden="true"
                  >
                    <CreditCard className="size-[18px]" />
                  </span>
                  Recent payments
                </h2>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/dashboard/operator/earnings">
                    View earnings
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>

              {recentPayments.length === 0 ? (
                <EmptyState
                  compact
                  icon={Receipt}
                  title="No payments recorded yet"
                  description="When a patient pays for one of your consultations through SSLCommerz, the transaction will appear here."
                  className="flex-1"
                />
              ) : (
                <ul className="divide-y divide-border/70">
                  {recentPayments.slice(0, 5).map((payment) => (
                    <li
                      key={payment._id}
                      className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0"
                    >
                      <span
                        className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/[0.08] text-primary"
                        aria-hidden="true"
                      >
                        <Receipt className="size-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {payment.appointment?.doctor?.name ?? "Consultation"}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {payment.appointment?.date
                            ? formatDateValue(payment.appointment.date, "d MMM yyyy")
                            : "—"}
                          {payment.appointment?.startTime
                            ? ` · ${formatTime(payment.appointment.startTime)}`
                            : ""}
                          {" · "}
                          <span className="font-mono text-[11px]">
                            {payment.transactionId || payment.bookingRef}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          Paid on {formatDateValue(payment.paidAt ?? payment.createdAt, "d MMM yyyy")}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold tabular-nums text-foreground">
                          {formatTaka(payment.amount)}
                        </p>
                        <div className="mt-1 flex justify-end">
                          <PaymentStatusBadge status={payment.status} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section
              aria-labelledby="operator-quick-links-heading"
              className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
            >
              <h2
                id="operator-quick-links-heading"
                className="font-display text-lg font-bold tracking-tight text-foreground"
              >
                Quick actions
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Jump straight to the tasks you handle most often.
              </p>
              <ul className="mt-4 flex flex-1 flex-col gap-2.5">
                {QUICK_LINKS.map((link) => {
                  const Icon = link.icon;
                  return (
                    <li key={link.href} className="flex-1">
                      <Link
                        href={link.href}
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
                            {link.label}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                            {link.description}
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
              {user?.doctorProfile?.verificationStatus === "pending" ? (
                <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  <XCircle className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  Some actions like being listed publicly unlock after admin approval.
                </p>
              ) : null}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
