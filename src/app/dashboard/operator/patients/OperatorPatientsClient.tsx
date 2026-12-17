"use client";

import * as React from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  CalendarClock,
  CalendarX2,
  FilterX,
  Info,
  Loader2,
  RefreshCw,
  UsersRound,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Pagination } from "@/components/common/pagination";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { OperatorVerificationBanner } from "@/components/dashboard/verification-banner";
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
import { apiFetch } from "@/lib/api";
import { APPOINTMENT_STATUS_LABEL } from "@/lib/constants";
import { queryKeys } from "@/lib/query-keys";
import type { AdminDoctorQuery } from "@/lib/query-types";
import {
  cn,
  formatDateValue,
  formatNumber,
  todayISO,
} from "@/lib/utils";
import type { Appointment, AppointmentStatus, AppointmentsResponse } from "@/types/api";
import { OperatorPatientCard } from "./OperatorPatientCard";
import { PatientRecordSheet } from "./PatientRecordSheet";

const PAGE_SIZE = 6;

const STATUS_VALUES: readonly AppointmentStatus[] = [
  "pending",
  "confirmed",
  "in-progress",
  "completed",
  "cancelled",
];

type StatusFilter = "all" | AppointmentStatus;

const STATUS_FILTER_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  ...STATUS_VALUES.map((status) => ({
    value: status,
    label: APPOINTMENT_STATUS_LABEL[status] ?? status,
  })),
];

function isStatusFilter(value: string): value is StatusFilter {
  return (
    value === "all" || (STATUS_VALUES as readonly string[]).includes(value)
  );
}

function buildOperatorAppointmentsPath(filters: AdminDoctorQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(filters.page));
  params.set("limit", String(filters.limit));
  if (filters.status) params.set("status", filters.status);
  if (filters.date) params.set("date", filters.date);
  return `/appointments/operator?${params.toString()}`;
}

/* -------------------------------------------------------------------------- */
/* Skeletons                                                                   */
/* -------------------------------------------------------------------------- */

function PatientCardSkeleton() {
  return (
    <div
      className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      aria-hidden="true"
    >
      <div className="flex items-start gap-3.5">
        <Skeleton className="size-[54px] shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-36 max-w-full" />
                <Skeleton className="h-3 w-44 max-w-full" />
              </div>
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        </div>
      </div>
      <Skeleton className="mt-4 h-[103px] w-full rounded-xl" />
      <Skeleton className="mt-3.5 h-[38px] w-full rounded-xl" />
      <div className="mt-5 flex gap-2 border-t border-border/70 pt-4">
        <Skeleton className="h-9 w-28 rounded-lg" />
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

export function OperatorPatientsClient() {
  const [statusFilter, setStatusFilter] =
    React.useState<StatusFilter>("all");
  const [dateFilter, setDateFilter] = React.useState<string>("");
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<Appointment | null>(null);

  const filters = React.useMemo<AdminDoctorQuery>(() => {
    const next: AdminDoctorQuery = { page, limit: PAGE_SIZE };
    if (statusFilter !== "all") next.status = statusFilter;
    if (dateFilter) next.date = dateFilter;
    return next;
  }, [page, statusFilter, dateFilter]);

  const appointmentsQuery = useQuery({
    queryKey: queryKeys.operatorAppointments(filters),
    queryFn: () =>
      apiFetch<AppointmentsResponse>(buildOperatorAppointmentsPath(filters)),
    placeholderData: keepPreviousData,
  });

  const appointments = React.useMemo<Appointment[]>(
    () =>
      Array.isArray(appointmentsQuery.data?.appointments)
        ? appointmentsQuery.data.appointments
        : [],
    [appointmentsQuery.data]
  );

  const meta = appointmentsQuery.data?.meta;
  const total = Number.isFinite(Number(meta?.total)) ? Number(meta?.total) : 0;
  const totalPages =
    Number.isFinite(Number(meta?.totalPages)) && Number(meta?.totalPages) > 0
      ? Number(meta?.totalPages)
      : 1;
  const currentPage =
    Number.isFinite(Number(meta?.page)) && Number(meta?.page) > 0
      ? Number(meta?.page)
      : page;

  const hasFilters = statusFilter !== "all" || Boolean(dateFilter);
  const isLoading = appointmentsQuery.isPending;
  const isError = appointmentsQuery.isError;
  const isRefreshing =
    appointmentsQuery.isFetching && !appointmentsQuery.isPending;

  const clearFilters = () => {
    setStatusFilter("all");
    setDateFilter("");
    setPage(1);
  };

  const applyTodayFilter = () => {
    setDateFilter(todayISO());
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(Math.min(Math.max(1, nextPage), totalPages));
  };

  const handleStatusChange = (value: string) => {
    if (!isStatusFilter(value)) return;
    setStatusFilter(value);
    setPage(1);
  };

  let resultSummary = "Loading patient consultations…";
  if (!isLoading && !isError) {
    if (total === 0 || appointments.length === 0) {
      resultSummary = hasFilters
        ? "No consultations match the selected filters"
        : "No consultations to show";
    } else {
      const first = (currentPage - 1) * PAGE_SIZE + 1;
      const last = Math.min(total, first + appointments.length - 1);
      resultSummary = `Showing ${formatNumber(first)}–${formatNumber(last)} of ${formatNumber(
        total
      )} consultation${total === 1 ? "" : "s"}`;
      if (dateFilter) {
        resultSummary += ` on ${formatDateValue(dateFilter, "d MMM yyyy")}`;
      }
      if (statusFilter !== "all") {
        resultSummary += ` · ${
          APPOINTMENT_STATUS_LABEL[statusFilter] ?? statusFilter
        }`;
      }
    }
  }

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Patient queue"
        title="Patients & Consultations"
        icon={UsersRound}
        description="Review every patient booked with you, mark attendance, move consultations through your workflow, issue prescriptions and share invoices."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => void appointmentsQuery.refetch()}
              disabled={appointmentsQuery.isFetching}
            >
              <RefreshCw
                className={cn(
                  "size-4",
                  appointmentsQuery.isFetching && "animate-spin"
                )}
                aria-hidden="true"
              />
              Refresh
            </Button>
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

      {/* Filters */}
      <section
        aria-label="Filter consultations"
        className="mb-6 rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
          <div className="space-y-2">
            <Label htmlFor="patient-date-filter">Consultation date</Label>
            <Input
              id="patient-date-filter"
              type="date"
              value={dateFilter}
              onChange={(event) => {
                setDateFilter(event.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="patient-status-filter">Appointment status</Label>
            <Select value={statusFilter} onValueChange={handleStatusChange}>
              <SelectTrigger
                id="patient-status-filter"
                aria-label="Filter by appointment status"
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

          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={applyTodayFilter}
              disabled={dateFilter === todayISO()}
              className="h-10 rounded-xl"
            >
              Today
            </Button>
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
                onClick={() => {
                  setStatusFilter("all");
                  setPage(1);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/[0.07] px-2.5 py-1 font-semibold text-primary outline-none transition-colors hover:border-primary/45 hover:bg-primary/[0.12] focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label={`Remove status filter: ${
                  APPOINTMENT_STATUS_LABEL[statusFilter] ?? statusFilter
                }`}
              >
                {APPOINTMENT_STATUS_LABEL[statusFilter] ?? statusFilter}
                <X className="size-3" aria-hidden="true" />
              </button>
            ) : null}
            {dateFilter ? (
              <button
                type="button"
                onClick={() => {
                  setDateFilter("");
                  setPage(1);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/[0.07] px-2.5 py-1 font-semibold text-primary outline-none transition-colors hover:border-primary/45 hover:bg-primary/[0.12] focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label={`Remove date filter: ${formatDateValue(
                  dateFilter,
                  "d MMM yyyy"
                )}`}
              >
                {formatDateValue(dateFilter, "EEEE, d MMM yyyy")}
                <X className="size-3" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Queue */}
      <section
        id="patient-queue-results"
        aria-labelledby="patient-queue-heading"
        aria-busy={isRefreshing || undefined}
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="patient-queue-heading"
              className="font-display text-lg font-bold tracking-tight text-foreground"
            >
              Consultation queue
            </h2>
            <p
              className="mt-0.5 text-xs text-muted-foreground"
              aria-live="polite"
            >
              {resultSummary}
            </p>
          </div>
          {isRefreshing ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Updating…
            </span>
          ) : null}
        </div>

        {isError ? (
          <ErrorState
            title="We couldn't load patient consultations"
            message="Your patient queue is temporarily unavailable. Please check your connection and try again."
            onRetry={() => void appointmentsQuery.refetch()}
            retrying={appointmentsQuery.isFetching}
          />
        ) : isLoading ? (
          <div
            className="grid auto-rows-fr gap-4 xl:grid-cols-2"
            aria-label="Loading consultations"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <PatientCardSkeleton key={index} />
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={hasFilters ? CalendarX2 : UsersRound}
            title={
              hasFilters
                ? "No consultations match these filters"
                : "No patient consultations yet"
            }
            description={
              hasFilters
                ? "Try a different date or status, or clear the filters to see your whole patient queue."
                : "When patients book one of your published slots, their details, symptoms and payment status will appear here so you can prepare for the visit."
            }
            action={
              hasFilters ? (
                <Button type="button" variant="outline" onClick={clearFilters}>
                  <FilterX aria-hidden="true" />
                  Clear filters
                </Button>
              ) : (
                <Button asChild>
                  <Link href="/dashboard/operator/schedule">
                    <CalendarClock aria-hidden="true" />
                    Manage schedule
                  </Link>
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="grid auto-rows-fr gap-4 xl:grid-cols-2">
              {appointments.map((appointment) => (
                <OperatorPatientCard
                  key={appointment._id}
                  appointment={appointment}
                  onOpen={setSelected}
                />
              ))}
            </div>

            {totalPages > 1 ? (
              <div className="mt-6 flex flex-col items-center gap-2.5">
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  disabled={isRefreshing}
                />
                <p className="text-[11px] text-muted-foreground">
                  Page {currentPage} of {totalPages} ·{" "}
                  {formatNumber(total)} consultation
                  {total === 1 ? "" : "s"} in total
                </p>
              </div>
            ) : null}
          </>
        )}
      </section>

      <p className="mt-6 flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <Info
          className="mt-0.5 size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        <span>
          Open a patient record to confirm bookings, start or complete
          consultations, mark attendance and issue prescriptions.{" "}
          <span className="font-medium text-foreground">
            Booked slots can&apos;t be modified
          </span>{" "}
          from your schedule — manage the visit here instead.
        </span>
      </p>

      {selected ? (
        <PatientRecordSheet
          key={selected._id}
          appointmentId={selected._id}
          initial={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}
