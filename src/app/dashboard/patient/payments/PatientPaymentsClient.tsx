"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Receipt,
  Search,
  SearchX,
  ShieldCheck,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Pagination } from "@/components/common/pagination";
import { PdfDownloadButton } from "@/components/common/pdf-download-button";
import { ModeBadge, PaymentStatusBadge } from "@/components/common/status-badges";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { apiFetch } from "@/lib/api";
import { PAYMENTS_SANDBOX_NOTICE } from "@/lib/constants";
import { queryKeys } from "@/lib/query-keys";
import {
  formatDateValue,
  formatDateTimeValue,
  formatNumber,
  formatTaka,
  formatTime,
} from "@/lib/utils";
import type { Payment, PaymentStatus, PaymentsResponse } from "@/types/api";

const PAGE_SIZE = 8;

type PaymentFilter = "all" | PaymentStatus;

const FILTER_TABS: Array<{ value: PaymentFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
  { value: "cancelled", label: "Cancelled" },
];

function paymentTimestamp(payment: Payment): number {
  const raw = payment.paidAt || payment.createdAt;
  const time = new Date(raw).getTime();
  return Number.isFinite(time) ? time : 0;
}

function sortPaymentsNewestFirst(payments: readonly Payment[]): Payment[] {
  return [...payments].sort(
    (first, second) => paymentTimestamp(second) - paymentTimestamp(first)
  );
}

function sanitizeFilenamePart(value: string | undefined, fallback: string): string {
  const cleaned = (value ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

function statusGuidance(status: PaymentStatus): string | null {
  switch (status) {
    case "failed":
      return "No money was taken for this attempt. You can retry the payment from checkout.";
    case "pending":
      return "SSLCommerz hasn't confirmed this payment yet. If you completed it, check again in a few minutes.";
    case "cancelled":
      return "This checkout was cancelled before the payment completed.";
    case "refunded":
      return "A refund was recorded for this transaction. Banks usually take 5–7 working days to reflect it.";
    default:
      return null;
  }
}

/* -------------------------------------------------------------------------- */
/* Copy transaction id                                                         */
/* -------------------------------------------------------------------------- */

function CopyTransactionButton({ value }: { value: string }) {
  const [copied, setCopied] = React.useState(false);
  const timeoutRef = React.useRef<number | null>(null);

  React.useEffect(
    () => () => {
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
    },
    []
  );

  const handleCopy = async () => {
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Transaction ID copied.");
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
      timeoutRef.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("We couldn't copy automatically — select the transaction ID and copy it manually.");
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Transaction ID copied" : `Copy transaction ID ${value}`}
      title={copied ? "Copied" : "Copy transaction ID"}
      className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-primary/10 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
    >
      {copied ? (
        <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
      ) : (
        <Copy className="size-3.5" aria-hidden="true" />
      )}
    </button>
  );
}

/* -------------------------------------------------------------------------- */
/* Skeletons                                                                   */
/* -------------------------------------------------------------------------- */

function PaymentsListSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-start gap-3.5">
              <Skeleton className="size-11 shrink-0 rounded-xl" />
              <div className="w-full space-y-2.5">
                <Skeleton className="h-5 w-48 max-w-full" />
                <Skeleton className="h-3.5 w-60 max-w-full" />
              </div>
            </div>
            <div className="shrink-0 space-y-2">
              <Skeleton className="ml-auto h-6 w-24" />
              <Skeleton className="ml-auto h-5 w-16 rounded-full" />
            </div>
          </div>
          <Skeleton className="mt-4 h-[58px] w-full rounded-xl" />
          <div className="mt-4 flex gap-2 border-t border-border/70 pt-4">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <Skeleton className="h-9 w-36 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Payment row card                                                            */
/* -------------------------------------------------------------------------- */

function PaymentCard({ payment }: { payment: Payment }) {
  const appointment = payment.appointment;
  const doctorName = appointment?.doctor?.name ?? "Consultation";
  const appointmentId = appointment?._id;
  const paid = payment.status === "paid";
  const guidance = statusGuidance(payment.status);
  const canRetry = payment.status === "pending" || payment.status === "failed";
  const invoiceHref = appointmentId
    ? `/appointments/${encodeURIComponent(appointmentId)}/invoice`
    : null;
  const invoiceName = `vonmed-invoice-${sanitizeFilenamePart(
    payment.bookingRef || payment.transactionId,
    "receipt"
  )}.pdf`;

  return (
    <article className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card transition-shadow duration-200 hover:shadow-lift sm:p-6">
      {/* Headline */}
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <span
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/[0.08] text-primary"
            aria-hidden="true"
          >
            <Receipt className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-display text-base font-bold tracking-tight text-foreground sm:text-lg">
              {doctorName}
            </h3>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
              {appointment?.date ? (
                <>
                  <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>{formatDateValue(appointment.date, "d MMM yyyy")}</span>
                  {appointment.startTime ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{formatTime(appointment.startTime)}</span>
                    </>
                  ) : null}
                </>
              ) : (
                <span>Consultation payment</span>
              )}
              {appointment?.mode ? (
                <>
                  <span aria-hidden="true">·</span>
                  <ModeBadge mode={appointment.mode} />
                </>
              ) : null}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-display text-xl font-extrabold leading-none tracking-tight text-foreground tabular-nums">
            {formatTaka(payment.amount)}
          </p>
          <div className="mt-2 flex justify-end">
            <PaymentStatusBadge status={payment.status} />
          </div>
        </div>
      </div>

      {/* Receipt details */}
      <dl className="mt-4 grid gap-x-5 gap-y-3 rounded-xl border border-border/70 bg-background/45 p-3.5 text-xs sm:grid-cols-3">
        <div className="min-w-0">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Transaction ID
          </dt>
          <dd className="mt-1 flex min-w-0 items-center gap-1">
            <span className="truncate font-mono text-[11px] font-semibold text-foreground">
              {payment.transactionId || "—"}
            </span>
            {payment.transactionId ? <CopyTransactionButton value={payment.transactionId} /> : null}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Booking reference
          </dt>
          <dd className="mt-1 truncate font-mono text-[11px] font-semibold text-foreground">
            {payment.bookingRef || "—"}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {paid && payment.paidAt ? "Paid on" : "Initiated on"}
          </dt>
          <dd className="mt-1 truncate font-semibold text-foreground">
            {formatDateTimeValue(payment.paidAt || payment.createdAt)}
          </dd>
        </div>
      </dl>

      {guidance ? (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-border/70 bg-background/45 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>{guidance}</span>
        </p>
      ) : null}

      {/* Pinned footer */}
      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
          {paid && invoiceHref ? (
            <PdfDownloadButton
              path={invoiceHref}
              filename={invoiceName}
              label="Invoice PDF"
              size="sm"
              successMessage="Your invoice PDF has been downloaded."
            />
          ) : null}
          {canRetry && appointmentId ? (
            <Button asChild size="sm">
              <Link href={`/checkout/${encodeURIComponent(appointmentId)}`}>
                Complete payment
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="ghost" size="sm" className="ml-auto">
            <Link href="/dashboard/patient/appointments">View appointments</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

export function PatientPaymentsClient() {
  const paymentsQuery = useQuery({
    queryKey: queryKeys.payments("user", "mine"),
    queryFn: () => apiFetch<PaymentsResponse>("/payments/mine"),
  });

  const [statusFilter, setStatusFilter] = React.useState<PaymentFilter>("all");
  const [search, setSearch] = React.useState("");
  const [page, setPage] = React.useState(1);
  const debouncedSearch = useDebouncedValue(search, 300);
  const listTopRef = React.useRef<HTMLDivElement>(null);

  const payments = React.useMemo<Payment[]>(
    () =>
      Array.isArray(paymentsQuery.data?.payments)
        ? sortPaymentsNewestFirst(paymentsQuery.data.payments)
        : [],
    [paymentsQuery.data]
  );

  const stats = React.useMemo(() => {
    let paidCount = 0;
    let totalPaid = 0;
    let pendingCount = 0;
    let otherCount = 0;
    for (const payment of payments) {
      if (payment.status === "paid") {
        paidCount += 1;
        totalPaid += Number.isFinite(Number(payment.amount)) ? Number(payment.amount) : 0;
      } else if (payment.status === "pending") {
        pendingCount += 1;
      } else {
        otherCount += 1;
      }
    }
    return { paidCount, totalPaid, pendingCount, otherCount };
  }, [payments]);

  const countsByStatus = React.useMemo(() => {
    const counts: Record<PaymentFilter, number> = {
      all: payments.length,
      paid: 0,
      pending: 0,
      failed: 0,
      refunded: 0,
      cancelled: 0,
    };
    for (const payment of payments) {
      if (payment.status in counts) counts[payment.status] += 1;
    }
    return counts;
  }, [payments]);

  const normalizedSearch = debouncedSearch.trim().toLowerCase();

  const filteredPayments = React.useMemo(() => {
    return payments.filter((payment) => {
      if (statusFilter !== "all" && payment.status !== statusFilter) return false;
      if (!normalizedSearch) return true;
      const haystack = [
        payment.transactionId,
        payment.bookingRef,
        payment.appointment?.doctor?.name,
        payment.status,
        String(payment.amount ?? ""),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [payments, statusFilter, normalizedSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageItems = React.useMemo(
    () => filteredPayments.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredPayments, safePage]
  );

  const rangeStart =
    filteredPayments.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(safePage * PAGE_SIZE, filteredPayments.length);

  const hasActiveFilters = statusFilter !== "all" || search.trim().length > 0;

  const handleStatusChange = (value: string) => {
    const next: PaymentFilter =
      value === "paid" ||
      value === "pending" ||
      value === "failed" ||
      value === "refunded" ||
      value === "cancelled"
        ? value
        : "all";
    setStatusFilter(next);
    setPage(1);
  };

  const clearFilters = () => {
    setStatusFilter("all");
    setSearch("");
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    if (listTopRef.current) {
      const reduceMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      listTopRef.current.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  const isLoading = paymentsQuery.isPending;
  const isError = paymentsQuery.isError;

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Billing"
        title="Payment History"
        icon={Wallet}
        description="Every consultation payment you've attempted through Vonmed, with SSLCommerz transaction IDs and downloadable invoices for successful payments."
        actions={
          <Button asChild variant="outline">
            <Link href="/doctors">
              <Search aria-hidden="true" />
              Find a specialist
            </Link>
          </Button>
        }
      />

      <Alert variant="info" className="mb-6">
        <ShieldCheck aria-hidden="true" />
        <AlertDescription>{PAYMENTS_SANDBOX_NOTICE}</AlertDescription>
      </Alert>

      {isError ? (
        <ErrorState
          title="We couldn't load your payments"
          message="Your payment history is temporarily unavailable. Please check your connection and try again."
          onRetry={() => void paymentsQuery.refetch()}
          retrying={paymentsQuery.isFetching}
        />
      ) : (
        <>
          {/* KPIs */}
          <section aria-label="Payment summary" className="mb-6">
            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, index) => <StatCardSkeleton key={index} />)
              ) : (
                <>
                  <StatCard
                    label="Total paid"
                    value={formatTaka(stats.totalPaid)}
                    hint={`Across ${formatNumber(stats.paidCount)} successful payment${
                      stats.paidCount === 1 ? "" : "s"
                    }`}
                    icon={Banknote}
                    tone="success"
                  />
                  <StatCard
                    label="Paid receipts"
                    value={formatNumber(stats.paidCount)}
                    hint="Invoice PDFs are ready to download below"
                    icon={CheckCircle2}
                    tone="primary"
                  />
                  <StatCard
                    label="Pending payments"
                    value={formatNumber(stats.pendingCount)}
                    hint="Awaiting confirmation from SSLCommerz"
                    icon={Clock}
                    tone="warning"
                  />
                  <StatCard
                    label="Other attempts"
                    value={formatNumber(stats.otherCount)}
                    hint="Failed, cancelled or refunded checkouts"
                    icon={CreditCard}
                    tone="info"
                  />
                </>
              )}
            </div>
          </section>

          {/* Filters */}
          <section
            aria-label="Filter payments"
            className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
          >
            <Tabs value={statusFilter} onValueChange={handleStatusChange}>
              <TabsList aria-label="Filter payments by status">
                {FILTER_TABS.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value}>
                    {tab.label}
                    {!isLoading ? (
                      <span className="ml-0.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-muted-foreground">
                        {countsByStatus[tab.value]}
                      </span>
                    ) : null}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            <div className="relative w-full lg:max-w-xs">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search doctor, transaction or booking ref"
                aria-label="Search payments"
                className="pl-9 pr-9"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </section>

          <div ref={listTopRef} className="scroll-mt-24">
            {isLoading ? (
              <PaymentsListSkeleton />
            ) : payments.length === 0 ? (
              <EmptyState
                icon={Receipt}
                title="No payments yet"
                description="When you pay for a consultation through SSLCommerz, your receipt, transaction ID and invoice will be listed here."
                action={
                  <Button asChild>
                    <Link href="/doctors">
                      <Search aria-hidden="true" />
                      Find a specialist
                    </Link>
                  </Button>
                }
              />
            ) : filteredPayments.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No payments match these filters"
                description="Try a different status tab, or clear your search to see every transaction on your account."
                action={
                  hasActiveFilters ? (
                    <Button variant="outline" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <>
                <p
                  className="mb-4 text-xs text-muted-foreground"
                  aria-live="polite"
                >
                  Showing {rangeStart}–{rangeEnd} of {filteredPayments.length} transaction
                  {filteredPayments.length === 1 ? "" : "s"}
                  {statusFilter !== "all" ? " in this status" : ""}, newest first.
                </p>
                <div className="grid auto-rows-fr gap-4">
                  {pageItems.map((payment) => (
                    <PaymentCard key={payment._id} payment={payment} />
                  ))}
                </div>
                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  className="mt-7"
                />
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
