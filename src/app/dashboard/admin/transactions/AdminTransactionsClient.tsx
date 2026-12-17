"use client";

import * as React from "react";
import {
  BadgeCheck,
  CreditCard,
  FilterX,
  Info,
  Loader2,
  Receipt,
  RefreshCw,
  Search,
  Wallet,
  X,
} from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Pagination } from "@/components/common/pagination";
import { PdfDownloadButton } from "@/components/common/pdf-download-button";
import { ModeBadge, PaymentStatusBadge } from "@/components/common/status-badges";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { apiFetch } from "@/lib/api";
import { invoiceFilename, invoicePath } from "@/lib/appointments";
import { PAYMENT_STATUS_LABEL } from "@/lib/constants";
import { queryKeys } from "@/lib/query-keys";
import type { PaymentQuery } from "@/lib/query-types";
import {
  cn,
  formatDateValue,
  formatNumber,
  formatTaka,
  formatTime,
} from "@/lib/utils";
import type {
  AdminTransactionsResponse,
  Payment,
  PaymentStatus,
} from "@/types/api";

const PAGE_SIZE = 10;

const STATUS_VALUES: readonly PaymentStatus[] = [
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
];

type StatusFilter = "all" | PaymentStatus;

const STATUS_FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  ...STATUS_VALUES.map((status) => ({
    value: status,
    label: PAYMENT_STATUS_LABEL[status] ?? status,
  })),
];

function isStatusFilter(value: string): value is StatusFilter {
  return (
    value === "all" || (STATUS_VALUES as readonly string[]).includes(value)
  );
}

function safeNumber(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function buildAdminTransactionsPath(filters: PaymentQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(filters.page));
  params.set("limit", String(filters.limit));
  if (filters.status) params.set("status", String(filters.status));
  if (filters.search) params.set("search", String(filters.search));
  return `/admin/transactions?${params.toString()}`;
}

/* -------------------------------------------------------------------------- */
/* Skeletons                                                                   */
/* -------------------------------------------------------------------------- */

function TransactionsTableSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-card border border-border bg-surface shadow-card"
      aria-label="Loading transactions"
    >
      <div className="hidden border-b border-border/70 bg-muted/30 px-5 py-3 lg:flex lg:gap-4">
        <Skeleton className="h-3 w-44" />
        <Skeleton className="h-3 w-36" />
        <Skeleton className="ml-auto h-3 w-20" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-24" />
      </div>
      <ul className="divide-y divide-border/70">
        {Array.from({ length: 5 }).map((_, index) => (
          <li key={index} className="flex items-center gap-3.5 px-5 py-4">
            <Skeleton className="size-10 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-48 max-w-full" />
              <Skeleton className="h-3 w-60 max-w-full" />
            </div>
            <div className="hidden shrink-0 space-y-2 sm:block">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="ml-auto h-9 w-24 rounded-lg" />
          </li>
        ))}
      </ul>
    </div>
  );
}

function TransactionsBoardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading transactions" className="space-y-6">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
      <TransactionsTableSkeleton />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Row contents                                                                */
/* -------------------------------------------------------------------------- */

function TransactionReference({ payment }: { payment: Payment }) {
  const transactionId = payment.transactionId?.trim();
  const bookingRef = payment.bookingRef?.trim();
  return (
    <div className="min-w-0">
      <p className="break-all font-mono text-xs font-semibold text-foreground">
        {transactionId || "No transaction ID"}
      </p>
      <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
        Booking ref: {bookingRef || "—"}
      </p>
    </div>
  );
}

function ConsultationDetails({ payment }: { payment: Payment }) {
  const appointment = payment.appointment;
  return (
    <div className="min-w-0">
      <p className="truncate text-sm font-semibold text-foreground">
        {appointment?.doctor?.name || "Consultation"}
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        {appointment?.date
          ? formatDateValue(appointment.date, "EEE, d MMM yyyy")
          : "Date unavailable"}
        {appointment?.startTime
          ? ` · ${formatTime(appointment.startTime)}`
          : ""}
      </p>
      {appointment?.mode ? (
        <div className="mt-1.5">
          <ModeBadge mode={appointment.mode} />
        </div>
      ) : null}
    </div>
  );
}

function PaymentInvoice({ payment }: { payment: Payment }) {
  const paid = payment.status === "paid";
  const appointmentId = payment.appointment?._id;
  if (paid && appointmentId) {
    return (
      <PdfDownloadButton
        path={invoicePath(appointmentId)}
        filename={invoiceFilename({
          _id: appointmentId,
          payment: { bookingRef: payment.bookingRef },
        })}
        label="Invoice PDF"
        size="sm"
      />
    );
  }
  return (
    <span className="text-[11px] text-muted-foreground">
      {paid ? "Invoice unavailable" : "No paid invoice"}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

export function AdminTransactionsClient() {
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [searchInput, setSearchInput] = React.useState("");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 350);

  const filterKey = `${statusFilter}|${debouncedSearch}`;
  const [pageState, setPageState] = React.useState<{
    key: string;
    page: number;
  }>({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const filters = React.useMemo<PaymentQuery>(() => {
    const next: PaymentQuery = { page, limit: PAGE_SIZE };
    if (statusFilter !== "all") next.status = statusFilter;
    if (debouncedSearch) next.search = debouncedSearch;
    return next;
  }, [page, statusFilter, debouncedSearch]);

  const transactionsQuery = useQuery({
    queryKey: queryKeys.adminTransactions(filters),
    queryFn: () =>
      apiFetch<AdminTransactionsResponse>(
        buildAdminTransactionsPath(filters)
      ),
    placeholderData: keepPreviousData,
  });

  const payments = React.useMemo<Payment[]>(
    () =>
      Array.isArray(transactionsQuery.data?.payments)
        ? transactionsQuery.data.payments
        : [],
    [transactionsQuery.data]
  );

  const summary = React.useMemo(
    () => ({
      totalAmount: safeNumber(transactionsQuery.data?.summary?.totalAmount),
      paidAmount: safeNumber(transactionsQuery.data?.summary?.paidAmount),
    }),
    [transactionsQuery.data]
  );

  const meta = transactionsQuery.data?.meta;
  const total = Number.isFinite(Number(meta?.total)) ? Number(meta?.total) : 0;
  const totalPages =
    Number.isFinite(Number(meta?.totalPages)) && Number(meta?.totalPages) > 0
      ? Number(meta?.totalPages)
      : 1;
  const currentPage =
    Number.isFinite(Number(meta?.page)) && Number(meta?.page) > 0
      ? Number(meta?.page)
      : page;

  const hasFilters = statusFilter !== "all" || debouncedSearch.length > 0;
  const isLoading = transactionsQuery.isPending;
  const isError = transactionsQuery.isError;
  const isRefreshing =
    transactionsQuery.isFetching && !transactionsQuery.isPending;

  const clearFilters = () => {
    setStatusFilter("all");
    setSearchInput("");
  };

  const handleStatusChange = (value: string) => {
    if (!isStatusFilter(value)) return;
    setStatusFilter(value);
  };

  const handlePageChange = (nextPage: number) => {
    setPageState({
      key: filterKey,
      page: Math.min(Math.max(1, nextPage), totalPages),
    });
  };

  let resultSummary = "Loading transactions…";
  if (!isLoading && !isError) {
    if (total === 0 || payments.length === 0) {
      resultSummary = hasFilters
        ? "No transactions match the selected filters"
        : "No transactions recorded yet";
    } else {
      const first = (currentPage - 1) * PAGE_SIZE + 1;
      const last = Math.min(total, first + payments.length - 1);
      resultSummary = `Showing ${formatNumber(first)}–${formatNumber(
        last
      )} of ${formatNumber(total)} transaction${total === 1 ? "" : "s"}`;
      if (statusFilter !== "all") {
        resultSummary += ` · ${
          PAYMENT_STATUS_LABEL[statusFilter] ?? statusFilter
        }`;
      }
      if (debouncedSearch) {
        resultSummary += ` matching “${debouncedSearch}”`;
      }
    }
  }

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Finance"
        title="Transactions"
        icon={Receipt}
        description="Audit every SSLCommerz payment attempt across Vonmed — search by transaction or booking reference, filter by status and download paid invoices."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => void transactionsQuery.refetch()}
            disabled={transactionsQuery.isFetching}
          >
            <RefreshCw
              className={cn(
                "size-4",
                transactionsQuery.isFetching && "animate-spin"
              )}
              aria-hidden="true"
            />
            Refresh
          </Button>
        }
      />

      {/* Filters */}
      <section
        aria-label="Filter transactions"
        className="mb-6 rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] md:items-end">
          <div className="space-y-2">
            <Label htmlFor="admin-transaction-search">Search transactions</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="admin-transaction-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Transaction ID, booking reference or doctor…"
                maxLength={100}
                autoComplete="off"
                className="pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-transaction-status">Payment status</Label>
            <Select value={statusFilter} onValueChange={handleStatusChange}>
              <SelectTrigger
                id="admin-transaction-status"
                aria-label="Filter by payment status"
              >
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center md:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="h-10 rounded-xl"
            >
              <FilterX aria-hidden="true" />
              Clear filters
            </Button>
          </div>
        </div>

        {hasFilters ? (
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3.5 text-[11px] text-muted-foreground">
            <span className="font-medium">Active filters:</span>
            {statusFilter !== "all" ? (
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/[0.07] px-2.5 py-1 font-semibold text-primary outline-none transition-colors hover:border-primary/45 hover:bg-primary/[0.12] focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label={`Remove status filter: ${
                  PAYMENT_STATUS_LABEL[statusFilter] ?? statusFilter
                }`}
              >
                {PAYMENT_STATUS_LABEL[statusFilter] ?? statusFilter}
                <X className="size-3" aria-hidden="true" />
              </button>
            ) : null}
            {debouncedSearch ? (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/[0.07] px-2.5 py-1 font-semibold text-primary outline-none transition-colors hover:border-primary/45 hover:bg-primary/[0.12] focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label={`Remove search filter: ${debouncedSearch}`}
              >
                “{debouncedSearch}”
                <X className="size-3" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      {isError ? (
        <ErrorState
          title="We couldn't load transactions"
          message="The transaction ledger is temporarily unavailable. Please check your connection and try again."
          onRetry={() => void transactionsQuery.refetch()}
          retrying={transactionsQuery.isFetching}
        />
      ) : isLoading ? (
        <TransactionsBoardSkeleton />
      ) : (
        <div className="space-y-6">
          {/* Summary */}
          <section aria-label="Transaction totals">
            <div className="grid auto-rows-fr gap-4 sm:grid-cols-3">
              <StatCard
                label="Paid volume"
                value={formatTaka(summary.paidAmount)}
                hint="Successful payments in this view"
                icon={Wallet}
                tone="success"
              />
              <StatCard
                label="Total recorded amount"
                value={formatTaka(summary.totalAmount)}
                hint="All attempts, including pending, failed and refunded"
                icon={CreditCard}
                tone="primary"
              />
              <StatCard
                label="Transactions matched"
                value={formatNumber(total)}
                hint={`${
                  statusFilter === "all"
                    ? "All payment statuses"
                    : PAYMENT_STATUS_LABEL[statusFilter] ?? statusFilter
                }${debouncedSearch ? ` · search “${debouncedSearch}”` : ""}`}
                icon={BadgeCheck}
                tone="info"
              />
            </div>
          </section>

          {/* Ledger */}
          <section
            aria-labelledby="admin-transactions-heading"
            aria-busy={isRefreshing || undefined}
          >
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2
                  id="admin-transactions-heading"
                  className="font-display text-lg font-bold tracking-tight text-foreground"
                >
                  Payment ledger
                </h2>
                <p
                  className="mt-0.5 text-xs text-muted-foreground"
                  aria-live="polite"
                >
                  {resultSummary}
                </p>
              </div>
              {isRefreshing || searchInput.trim() !== debouncedSearch ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  Updating…
                </span>
              ) : null}
            </div>

            {payments.length === 0 ? (
              <EmptyState
                icon={hasFilters ? Search : Receipt}
                title={
                  hasFilters
                    ? "No transactions match these filters"
                    : "No transactions recorded yet"
                }
                description={
                  hasFilters
                    ? "Try a different status or search term, or clear the filters to browse every SSLCommerz payment attempt."
                    : "When patients initiate payment for a consultation, every transaction attempt and its status will appear here for auditing."
                }
                action={
                  hasFilters ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={clearFilters}
                    >
                      <FilterX aria-hidden="true" />
                      Clear filters
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void transactionsQuery.refetch()}
                    >
                      <RefreshCw aria-hidden="true" />
                      Check again
                    </Button>
                  )
                }
              />
            ) : (
              <>
                {/* Desktop table */}
                <div className="hidden overflow-hidden rounded-card border border-border bg-surface shadow-card lg:block">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30 hover:bg-muted/30">
                          <TableHead scope="col" className="px-5">
                            Transaction
                          </TableHead>
                          <TableHead scope="col" className="px-4">
                            Consultation
                          </TableHead>
                          <TableHead scope="col" className="px-4">
                            Status
                          </TableHead>
                          <TableHead scope="col" className="px-4">
                            Amount
                          </TableHead>
                          <TableHead scope="col" className="px-4">
                            Timeline
                          </TableHead>
                          <TableHead scope="col" className="px-5 text-right">
                            Invoice
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {payments.map((payment) => {
                          const paid = payment.status === "paid";
                          const timelineDate = paid
                            ? payment.paidAt ?? payment.createdAt
                            : payment.createdAt;
                          return (
                            <TableRow key={payment._id} className="align-top">
                              <TableCell className="px-5 py-4">
                                <TransactionReference payment={payment} />
                              </TableCell>
                              <TableCell className="px-4 py-4">
                                <ConsultationDetails payment={payment} />
                              </TableCell>
                              <TableCell className="px-4 py-4">
                                <PaymentStatusBadge status={payment.status} />
                              </TableCell>
                              <TableCell className="whitespace-nowrap px-4 py-4 text-sm font-bold tabular-nums text-foreground">
                                {formatTaka(payment.amount)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap px-4 py-4 text-xs text-muted-foreground">
                                <span className="block font-medium text-foreground">
                                  {paid ? "Paid" : "Recorded"}
                                </span>
                                {formatDateValue(
                                  timelineDate,
                                  "d MMM yyyy, h:mm a"
                                )}
                              </TableCell>
                              <TableCell className="px-5 py-4 text-right">
                                <div className="flex justify-end">
                                  <PaymentInvoice payment={payment} />
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Mobile / tablet cards */}
                <ul className="space-y-3 lg:hidden">
                  {payments.map((payment) => {
                    const paid = payment.status === "paid";
                    const timelineDate = paid
                      ? payment.paidAt ?? payment.createdAt
                      : payment.createdAt;
                    return (
                      <li
                        key={payment._id}
                        className="rounded-card border border-border bg-surface p-4 shadow-card"
                      >
                        <div className="flex items-start gap-3">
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
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-display text-lg font-extrabold tabular-nums tracking-tight text-foreground">
                                {formatTaka(payment.amount)}
                              </p>
                              <PaymentStatusBadge status={payment.status} />
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {paid ? "Paid" : "Recorded"}{" "}
                              {formatDateValue(
                                timelineDate,
                                "d MMM yyyy, h:mm a"
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="mt-3.5 space-y-3 border-t border-border/70 pt-3.5">
                          <div>
                            <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                              Consultation
                            </p>
                            <ConsultationDetails payment={payment} />
                          </div>
                          <div>
                            <p className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                              Transaction
                            </p>
                            <TransactionReference payment={payment} />
                          </div>
                        </div>

                        <div className="mt-3.5 flex items-center justify-end border-t border-border/70 pt-3.5">
                          <PaymentInvoice payment={payment} />
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {totalPages > 1 ? (
                  <div className="mt-6 flex flex-col items-center gap-2.5">
                    <Pagination
                      page={currentPage}
                      totalPages={totalPages}
                      onPageChange={handlePageChange}
                      disabled={isRefreshing}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      Page {currentPage} of {totalPages} · {formatNumber(
                        total
                      )}{" "}
                      transaction{total === 1 ? "" : "s"} in this view
                    </p>
                  </div>
                ) : null}
              </>
            )}
          </section>

          <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <Info
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              Paid transactions include a downloadable consultation invoice.
              Pending, failed, cancelled and refunded attempts are kept for
              auditing and don&apos;t count toward paid volume.
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
