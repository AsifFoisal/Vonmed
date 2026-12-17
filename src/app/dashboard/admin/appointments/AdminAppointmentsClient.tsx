"use client";

import * as React from "react";
import {
  CalendarDays,
  CalendarX2,
  FilterX,
  Info,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Pagination } from "@/components/common/pagination";
import {
  AppointmentStatusBadge,
  AttendanceBadge,
  ModeBadge,
  PaymentStatusBadge,
} from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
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
import { apiFetch } from "@/lib/api";
import { APPOINTMENT_STATUS_LABEL } from "@/lib/constants";
import { queryKeys } from "@/lib/query-keys";
import type { AdminDoctorQuery } from "@/lib/query-types";
import {
  cn,
  formatDateValue,
  formatNumber,
  formatTaka,
  formatTime,
  todayISO,
} from "@/lib/utils";
import type {
  Appointment,
  AppointmentStatus,
  AppointmentsResponse,
} from "@/types/api";

const PAGE_SIZE = 10;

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

function buildAdminAppointmentsPath(filters: AdminDoctorQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(filters.page));
  params.set("limit", String(filters.limit));
  if (filters.status) params.set("status", filters.status);
  if (filters.date) params.set("date", filters.date);
  return `/admin/appointments?${params.toString()}`;
}

function paymentBadge(appointment: Appointment) {
  const status = appointment.payment?.status;
  if (status) return <PaymentStatusBadge status={status} />;
  if (appointment.paymentStatus === "refunded")
    return <PaymentStatusBadge status="refunded" />;
  if (appointment.paymentStatus === "paid")
    return <PaymentStatusBadge status="paid" />;
  return (
    <span className="inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-semibold leading-5 text-muted-foreground">
      Unpaid
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Skeletons                                                                   */
/* -------------------------------------------------------------------------- */

function AppointmentsTableSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-card border border-border bg-surface shadow-card"
      aria-label="Loading appointments"
    >
      <div className="hidden border-b border-border/70 bg-muted/30 px-5 py-3 lg:flex lg:gap-4">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-3 w-36" />
        <Skeleton className="ml-auto h-3 w-32" />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-28" />
      </div>
      <ul className="divide-y divide-border/70">
        {Array.from({ length: 5 }).map((_, index) => (
          <li key={index} className="flex items-center gap-3.5 px-5 py-4">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-40 max-w-full" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
            <div className="hidden shrink-0 space-y-2 sm:block">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <div className="hidden shrink-0 space-y-2 md:block">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-3 w-24" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared cells                                                                */
/* -------------------------------------------------------------------------- */

function PatientCell({ appointment }: { appointment: Appointment }) {
  const patient = appointment.patient;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <UserAvatar
        src={patient?.image}
        name={patient?.name || "Patient"}
        className="size-10"
        textClassName="text-xs"
        sizes="80px"
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-foreground">
          {patient?.name || "Patient details unavailable"}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {patient?.email || patient?.phone || "No contact details on file"}
        </p>
      </div>
    </div>
  );
}

function DoctorCell({ appointment }: { appointment: Appointment }) {
  const doctor = appointment.doctor;
  return (
    <div className="flex min-w-0 items-center gap-3">
      <UserAvatar
        src={doctor?.image}
        name={doctor?.name || "Doctor"}
        className="size-9"
        textClassName="text-[11px]"
        sizes="72px"
      />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-foreground">
          {doctor?.name || "Doctor unavailable"}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {doctor?.department?.name || "Unassigned specialty"}
          {doctor?.clinicName ? ` · ${doctor.clinicName}` : ""}
        </p>
      </div>
    </div>
  );
}

function ScheduleCell({ appointment }: { appointment: Appointment }) {
  return (
    <div className="min-w-0">
      <p className="text-sm font-medium text-foreground">
        {formatDateValue(appointment.date, "EEE, d MMM yyyy")}
      </p>
      <p className="mt-0.5 whitespace-nowrap text-xs tabular-nums text-muted-foreground">
        {formatTime(appointment.startTime)} – {formatTime(appointment.endTime)}
      </p>
      <div className="mt-1.5">
        <ModeBadge mode={appointment.mode} />
      </div>
    </div>
  );
}

function PaymentCell({ appointment }: { appointment: Appointment }) {
  const reference =
    appointment.payment?.bookingRef ||
    appointment.payment?.transactionId ||
    appointment._id;
  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5">
        {paymentBadge(appointment)}
      </div>
      <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
        {formatTaka(appointment.payment?.amount ?? appointment.fee)}
      </p>
      <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
        {reference}
      </p>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

export function AdminAppointmentsClient() {
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [dateFilter, setDateFilter] = React.useState("");

  const filterKey = `${statusFilter}|${dateFilter}`;
  const [pageState, setPageState] = React.useState<{
    key: string;
    page: number;
  }>({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const filters = React.useMemo<AdminDoctorQuery>(() => {
    const next: AdminDoctorQuery = { page, limit: PAGE_SIZE };
    if (statusFilter !== "all") next.status = statusFilter;
    if (dateFilter) next.date = dateFilter;
    return next;
  }, [page, statusFilter, dateFilter]);

  const appointmentsQuery = useQuery({
    queryKey: queryKeys.adminAppointments(filters),
    queryFn: () =>
      apiFetch<AppointmentsResponse>(buildAdminAppointmentsPath(filters)),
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

  let resultSummary = "Loading appointments…";
  if (!isLoading && !isError) {
    if (total === 0 || appointments.length === 0) {
      resultSummary = hasFilters
        ? "No appointments match the selected filters"
        : "No appointments booked yet";
    } else {
      const first = (currentPage - 1) * PAGE_SIZE + 1;
      const last = Math.min(total, first + appointments.length - 1);
      resultSummary = `Showing ${formatNumber(first)}–${formatNumber(
        last
      )} of ${formatNumber(total)} appointment${total === 1 ? "" : "s"}`;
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
        eyebrow="Consultations"
        title="All Appointments"
        icon={CalendarDays}
        description="Audit every consultation booked on Vonmed. Filter by date or status to see patients, doctors, schedules and payment state across the platform."
        actions={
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
        }
      />

      {/* Filters */}
      <section
        aria-label="Filter appointments"
        className="mb-6 rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
          <div className="space-y-2">
            <Label htmlFor="admin-appointment-date">Consultation date</Label>
            <Input
              id="admin-appointment-date"
              type="date"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-appointment-status">Appointment status</Label>
            <Select value={statusFilter} onValueChange={handleStatusChange}>
              <SelectTrigger
                id="admin-appointment-status"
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
              onClick={() => setDateFilter(todayISO())}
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
                onClick={() => setStatusFilter("all")}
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
                onClick={() => setDateFilter("")}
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

      {/* Results */}
      <section
        aria-labelledby="admin-appointments-heading"
        aria-busy={isRefreshing || undefined}
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="admin-appointments-heading"
              className="font-display text-lg font-bold tracking-tight text-foreground"
            >
              Appointment ledger
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground" aria-live="polite">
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
            title="We couldn't load appointments"
            message="The platform appointment ledger is temporarily unavailable. Please check your connection and try again."
            onRetry={() => void appointmentsQuery.refetch()}
            retrying={appointmentsQuery.isFetching}
          />
        ) : isLoading ? (
          <AppointmentsTableSkeleton />
        ) : appointments.length === 0 ? (
          <EmptyState
            icon={hasFilters ? CalendarX2 : CalendarDays}
            title={
              hasFilters
                ? "No appointments match these filters"
                : "No appointments booked yet"
            }
            description={
              hasFilters
                ? "Try a different date or status, or clear the filters to browse every consultation on Vonmed."
                : "Once patients book consultations with doctors, every appointment, schedule and payment state will appear here for auditing."
            }
            action={
              hasFilters ? (
                <Button type="button" variant="outline" onClick={clearFilters}>
                  <FilterX aria-hidden="true" />
                  Clear filters
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void appointmentsQuery.refetch()}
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
                        Patient
                      </TableHead>
                      <TableHead scope="col" className="px-4">
                        Doctor
                      </TableHead>
                      <TableHead scope="col" className="px-4">
                        Schedule
                      </TableHead>
                      <TableHead scope="col" className="px-4">
                        Status
                      </TableHead>
                      <TableHead scope="col" className="px-5">
                        Payment
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {appointments.map((appointment) => (
                      <TableRow key={appointment._id} className="align-top">
                        <TableCell className="px-5 py-4">
                          <PatientCell appointment={appointment} />
                        </TableCell>
                        <TableCell className="px-4 py-4">
                          <DoctorCell appointment={appointment} />
                        </TableCell>
                        <TableCell className="px-4 py-4">
                          <ScheduleCell appointment={appointment} />
                        </TableCell>
                        <TableCell className="px-4 py-4">
                          <div className="flex flex-col items-start gap-1.5">
                            <AppointmentStatusBadge
                              status={appointment.status}
                            />
                            {appointment.attendance &&
                            appointment.attendance !== "unmarked" ? (
                              <AttendanceBadge
                                attendance={appointment.attendance}
                              />
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell className="px-5 py-4">
                          <PaymentCell appointment={appointment} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Mobile / tablet cards */}
            <ul className="space-y-3 lg:hidden">
              {appointments.map((appointment) => (
                <li
                  key={appointment._id}
                  className="rounded-card border border-border bg-surface p-4 shadow-card"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {formatDateValue(appointment.date, "EEE, d MMM yyyy")}
                      <span className="ml-2 text-xs font-normal tabular-nums text-muted-foreground">
                        {formatTime(appointment.startTime)} –{" "}
                        {formatTime(appointment.endTime)}
                      </span>
                    </p>
                    <AppointmentStatusBadge status={appointment.status} />
                  </div>

                  <div className="mt-3 space-y-3 border-t border-border/70 pt-3.5">
                    <div>
                      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Patient
                      </p>
                      <PatientCell appointment={appointment} />
                    </div>
                    <div>
                      <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Doctor
                      </p>
                      <DoctorCell appointment={appointment} />
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-3.5">
                    <ModeBadge mode={appointment.mode} />
                    {appointment.attendance &&
                    appointment.attendance !== "unmarked" ? (
                      <AttendanceBadge
                        attendance={appointment.attendance}
                      />
                    ) : null}
                  </div>

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/45 px-3.5 py-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {appointment.payment?.bookingRef ||
                          appointment.payment?.transactionId ||
                          appointment._id}
                      </p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                        {formatTaka(
                          appointment.payment?.amount ?? appointment.fee
                        )}
                      </p>
                    </div>
                    {paymentBadge(appointment)}
                  </div>
                </li>
              ))}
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
                  Page {currentPage} of {totalPages} · {formatNumber(total)}{" "}
                  appointment{total === 1 ? "" : "s"} in total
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
          This ledger is read-only for administrators. Doctors manage
          consultation status, attendance and prescriptions from their own
          patient queue, and patients can cancel upcoming visits from their
          dashboard.
        </span>
      </p>
    </div>
  );
}
