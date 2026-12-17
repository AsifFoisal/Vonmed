"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Banknote,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  Info,
  Receipt,
  RefreshCw,
  Star,
  TrendingUp,
  UsersRound,
  Wallet,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PdfDownloadButton } from "@/components/common/pdf-download-button";
import { RatingStars } from "@/components/common/rating-stars";
import { PaymentStatusBadge } from "@/components/common/status-badges";
import { RevenueAreaChart } from "@/components/dashboard/charts";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { OperatorVerificationBanner } from "@/components/dashboard/verification-banner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import {
  invoiceFilename,
  invoicePath,
} from "@/lib/appointments";
import { queryKeys } from "@/lib/query-keys";
import {
  cn,
  formatDateValue,
  formatMonthLabel,
  formatNumber,
  formatTaka,
  formatTime,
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

/* -------------------------------------------------------------------------- */
/* Skeleton                                                                    */
/* -------------------------------------------------------------------------- */

function EarningsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading earnings" className="space-y-6">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-2">
          <div className="mb-5 space-y-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-72 max-w-full" />
          </div>
          <div
            className="flex h-[290px] items-end gap-2.5 px-2"
            aria-hidden="true"
          >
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
          <div className="mt-6 space-y-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="space-y-2.5">
                <div className="flex justify-between">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3.5 w-14" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
                <Skeleton className="h-3 w-44" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
        <Skeleton className="h-5 w-44" />
        <div className="mt-5 space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-3.5 rounded-xl border border-border/70 p-4"
            >
              <Skeleton className="size-10 shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-48 max-w-full" />
                <Skeleton className="h-3 w-64 max-w-full" />
              </div>
              <div className="hidden space-y-2 sm:block">
                <Skeleton className="ml-auto h-4 w-20" />
                <Skeleton className="ml-auto h-5 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Payment row                                                                 */
/* -------------------------------------------------------------------------- */

function EarningsPaymentRow({ payment }: { payment: Payment }) {
  const appointment = payment.appointment;
  const paid = payment.status === "paid";
  const appointmentId = appointment?._id;
  const reference = payment.bookingRef || payment.transactionId || payment._id;
  const timelineDate = paid
    ? payment.paidAt ?? payment.createdAt
    : payment.createdAt;
  const paidLabel = paid ? "Paid" : "Recorded";

  return (
    <li className="flex flex-col gap-3.5 rounded-2xl border border-border/80 bg-background/40 p-4 transition-colors hover:border-primary/25 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 items-start gap-3.5">
        <span
          className={cn(
            "inline-flex size-10 shrink-0 items-center justify-center rounded-xl",
            paid
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "bg-primary/[0.08] text-primary"
          )}
          aria-hidden="true"
        >
          <Receipt className="size-[18px]" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-sm font-bold text-foreground">
              {appointment?.doctor?.name ?? "Consultation payment"}
            </p>
            <PaymentStatusBadge status={payment.status} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {appointment?.date
              ? formatDateValue(appointment.date, "EEE, d MMM yyyy")
              : "Consultation date unavailable"}
            {appointment?.startTime
              ? ` · ${formatTime(appointment.startTime)}`
              : ""}
          </p>
          <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
            {reference}
            {payment.transactionId && payment.transactionId !== reference
              ? ` · ${payment.transactionId}`
              : ""}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {paidLabel}{" "}
            {formatDateValue(timelineDate, "d MMM yyyy, h:mm a")}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
        <span className="font-display text-base font-extrabold tabular-nums tracking-tight text-foreground sm:text-lg">
          {formatTaka(payment.amount)}
        </span>
        {paid && appointmentId ? (
          <PdfDownloadButton
            path={invoicePath(appointmentId)}
            filename={invoiceFilename({
              _id: appointmentId,
              payment: { bookingRef: payment.bookingRef },
            })}
            label="Invoice PDF"
            size="sm"
          />
        ) : (
          <span className="text-[11px] text-muted-foreground">
            No paid invoice
          </span>
        )}
      </div>
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

export function OperatorEarningsClient() {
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

  const revenueSeries = React.useMemo(
    () =>
      monthly.map((item) => ({
        month: item.month,
        revenue: safeNumber(item.revenue),
      })),
    [monthly]
  );

  const hasRevenueData = React.useMemo(
    () => revenueSeries.some((item) => item.revenue > 0),
    [revenueSeries]
  );

  const latestMonth = monthly.length > 0 ? monthly[monthly.length - 1] : null;

  const bestMonth = React.useMemo(() => {
    if (monthly.length === 0) return null;
    let best = monthly[0];
    for (const item of monthly) {
      if (safeNumber(item.revenue) > safeNumber(best.revenue)) best = item;
    }
    return safeNumber(best.revenue) > 0 ? best : null;
  }, [monthly]);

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

  const averageFee =
    summary.completedAppointments > 0
      ? summary.totalRevenue / summary.completedAppointments
      : null;

  const paidCount = React.useMemo(
    () => recentPayments.filter((item) => item.status === "paid").length,
    [recentPayments]
  );
  const otherCount = recentPayments.length - paidCount;

  const inProgressCount = React.useMemo(() => {
    return summary.totalAppointments - summary.completedAppointments - summary.cancelledAppointments;
  }, [summary]);

  const isLoading = analyticsQuery.isPending;
  const isError = analyticsQuery.isError;

  let monthlyHint = "No monthly revenue yet";
  if (latestMonth) {
    monthlyHint = `${formatMonthLabel(latestMonth.month)} · ${formatNumber(
      safeNumber(latestMonth.appointments)
    )} consultation${
      safeNumber(latestMonth.appointments) === 1 ? "" : "s"
    }`;
  }

  let bestHint = "No revenue recorded yet";
  if (bestMonth) {
    bestHint = `${formatMonthLabel(bestMonth.month)} · ${formatNumber(
      safeNumber(bestMonth.appointments)
    )} consultation${
      safeNumber(bestMonth.appointments) === 1 ? "" : "s"
    }`;
  }

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Earnings"
        title="Earnings & Payments"
        icon={Wallet}
        description="See consultation revenue by month, payment records from SSLCommerz and downloadable invoices for your completed visits."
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
              <Link href="/dashboard/operator/patients">
                <UsersRound aria-hidden="true" />
                View patients
              </Link>
            </Button>
          </>
        }
      />

      <OperatorVerificationBanner className="mb-6" />

      {isError ? (
        <ErrorState
          title="We couldn't load your earnings"
          message="Your revenue summary and payment records are temporarily unavailable. Please check your connection and try again."
          onRetry={() => void analyticsQuery.refetch()}
          retrying={analyticsQuery.isFetching}
        />
      ) : isLoading ? (
        <EarningsSkeleton />
      ) : (
        <div className="space-y-6">
          {/* KPIs */}
          <section aria-label="Earnings summary">
            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total revenue"
                value={formatTaka(summary.totalRevenue)}
                hint={
                  summary.completedAppointments > 0
                    ? `Across ${formatNumber(
                        summary.completedAppointments
                      )} completed consultation${
                        summary.completedAppointments === 1 ? "" : "s"
                      }`
                    : "Revenue appears once consultations are paid and completed"
                }
                icon={Banknote}
                tone="primary"
              />
              <StatCard
                label="Latest month"
                value={
                  latestMonth ? formatTaka(safeNumber(latestMonth.revenue)) : "—"
                }
                hint={monthlyHint}
                icon={TrendingUp}
                tone="info"
              />
              <StatCard
                label="Best month"
                value={bestMonth ? formatTaka(safeNumber(bestMonth.revenue)) : "—"}
                hint={bestHint}
                icon={Star}
                tone="success"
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
                icon={CheckCircle2}
                tone="warning"
              />
            </div>
          </section>

          {/* Revenue trend + breakdown */}
          <div className="grid gap-6 lg:grid-cols-3">
            <section
              aria-labelledby="earnings-trend-heading"
              className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-2"
            >
              <div className="mb-4">
                <h2
                  id="earnings-trend-heading"
                  className="font-display text-lg font-bold tracking-tight text-foreground"
                >
                  Revenue by month
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Paid consultation revenue recorded on Vonmed, grouped by month.
                </p>
              </div>

              {hasRevenueData ? (
                <RevenueAreaChart data={revenueSeries} />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/50 px-4 py-12 text-center">
                  <TrendingUp
                    className="size-6 text-muted-foreground/70"
                    aria-hidden="true"
                  />
                  <p className="mt-2.5 text-sm font-semibold text-foreground">
                    No revenue recorded yet
                  </p>
                  <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                    Once patients pay for consultations, your monthly revenue
                    trend will appear here.
                  </p>
                </div>
              )}

              {hasRevenueData ? (
                <table className="sr-only">
                  <caption>Monthly revenue</caption>
                  <thead>
                    <tr>
                      <th scope="col">Month</th>
                      <th scope="col">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthly.map((item) => (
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
              aria-labelledby="earnings-breakdown-heading"
              className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
            >
              <h2
                id="earnings-breakdown-heading"
                className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-foreground"
              >
                <span
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <CreditCard className="size-[18px]" />
                </span>
                Revenue snapshot
              </h2>

              <dl className="mt-5 space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <dt className="font-medium text-muted-foreground">
                      Average fee per completed visit
                    </dt>
                    <dd className="font-semibold tabular-nums text-foreground">
                      {averageFee !== null ? formatTaka(averageFee) : "—"}
                    </dd>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                    {averageFee !== null
                      ? `${formatTaka(summary.totalRevenue)} total revenue ÷ ${formatNumber(
                          summary.completedAppointments
                        )} completed consultation${
                          summary.completedAppointments === 1 ? "" : "s"
                        }.`
                      : "Appears after your first paid, completed consultation."}
                  </p>
                </div>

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
                    {formatNumber(summary.completedAppointments)} completed ·{" "}
                    {formatNumber(Math.max(0, inProgressCount))} upcoming or in
                    progress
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
                    {formatNumber(summary.cancelledAppointments)} cancelled
                    appointment
                    {summary.cancelledAppointments === 1 ? "" : "s"}
                  </p>
                </div>
              </dl>

              <div className="mt-auto pt-5">
                <div className="rounded-xl border border-border/70 bg-background/50 p-3.5 text-xs">
                  <p className="font-semibold text-foreground">
                    Patient feedback
                  </p>
                  {summary.ratingCount > 0 && summary.avgRating > 0 ? (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <RatingStars
                        rating={summary.avgRating}
                        count={summary.ratingCount}
                        starClassName="size-3.5"
                      />
                    </div>
                  ) : (
                    <p className="mt-1 leading-relaxed text-muted-foreground">
                      No ratings yet — patients can review a visit once it&apos;s
                      completed.
                    </p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Payment records */}
          <section
            aria-labelledby="earnings-payments-heading"
            className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
          >
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2
                  id="earnings-payments-heading"
                  className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
                >
                  <span
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                    aria-hidden="true"
                  >
                    <Receipt className="size-[18px]" />
                  </span>
                  Payment records
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {recentPayments.length === 0
                    ? "Every SSLCommerz payment linked to your consultations appears here."
                    : `${formatNumber(recentPayments.length)} record${
                        recentPayments.length === 1 ? "" : "s"
                      } · ${formatNumber(paidCount)} paid${
                        otherCount > 0
                          ? ` · ${formatNumber(otherCount)} other attempt${
                              otherCount === 1 ? "" : "s"
                            }`
                          : ""
                      }`}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/50 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                Newest first
              </span>
            </div>

            {recentPayments.length === 0 ? (
              <EmptyState
                compact
                icon={Receipt}
                title="No payments recorded yet"
                description="When a patient pays for one of your consultations through SSLCommerz, the transaction, status and invoice will appear here."
                action={
                  <Button asChild variant="outline" size="sm">
                    <Link href="/dashboard/operator/schedule">
                      Manage schedule
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-3">
                {recentPayments.map((payment) => (
                  <EarningsPaymentRow key={payment._id} payment={payment} />
                ))}
              </ul>
            )}
          </section>

          <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <Info
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              Payments are processed via SSLCommerz. Invoices are available for
              paid records only; failed, pending or cancelled attempts are kept
              for your reference but don&apos;t count toward revenue.{" "}
              <Link
                href="/dashboard/operator"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Back to practice overview
              </Link>
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
