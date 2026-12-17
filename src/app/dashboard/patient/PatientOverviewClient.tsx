"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Banknote,
  Bookmark,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Phone,
  Search,
  Siren,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PdfDownloadButton } from "@/components/common/pdf-download-button";
import { RatingStars } from "@/components/common/rating-stars";
import {
  AppointmentStatusBadge,
  ModeBadge,
  PaymentStatusBadge,
} from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSavedDoctors } from "@/hooks/use-saved-doctors";
import { apiFetch } from "@/lib/api";
import {
  invoiceFilename,
  invoicePath,
  isActiveAppointmentStatus,
  isAppointmentPaid,
  sortAppointmentsAsc,
} from "@/lib/appointments";
import { SUPPORT } from "@/lib/constants";
import { queryKeys } from "@/lib/query-keys";
import {
  firstName,
  formatDateValue,
  formatNumber,
  formatRelativeDayLabel,
  formatTaka,
  formatTime,
  greetingForNow,
  truncateText,
} from "@/lib/utils";
import type {
  Appointment,
  AppointmentsResponse,
  Payment,
  PaymentsResponse,
} from "@/types/api";

function sortPaymentsNewestFirst(payments: readonly Payment[]): Payment[] {
  return [...payments].sort((first, second) => {
    const firstTime = new Date(first.paidAt || first.createdAt).getTime();
    const secondTime = new Date(second.paidAt || second.createdAt).getTime();
    return (Number.isFinite(secondTime) ? secondTime : 0) - (Number.isFinite(firstTime) ? firstTime : 0);
  });
}

function NextAppointmentSkeleton() {
  return (
    <div
      className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      aria-hidden="true"
    >
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <div className="mt-5 flex items-start gap-4">
        <Skeleton className="size-14 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-5 w-52 max-w-full" />
          <Skeleton className="h-3.5 w-64 max-w-full" />
          <Skeleton className="h-3.5 w-72 max-w-full" />
          <Skeleton className="h-3 w-44" />
        </div>
      </div>
    </div>
  );
}

function ListRowsSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3.5">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-3.5 w-40 max-w-full" />
            <Skeleton className="h-3 w-52 max-w-full" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

export function PatientOverviewClient() {
  const { user } = useAuth();
  const saved = useSavedDoctors();

  const appointmentsQuery = useQuery({
    queryKey: queryKeys.appointments("user", "all", 1, "100"),
    queryFn: () =>
      apiFetch<AppointmentsResponse>("/appointments/mine?page=1&limit=100"),
  });

  const paymentsQuery = useQuery({
    queryKey: queryKeys.payments("user", "mine"),
    queryFn: () => apiFetch<PaymentsResponse>("/payments/mine"),
  });

  const appointments = React.useMemo<Appointment[]>(
    () =>
      Array.isArray(appointmentsQuery.data?.appointments)
        ? appointmentsQuery.data.appointments
        : [],
    [appointmentsQuery.data]
  );

  const payments = React.useMemo<Payment[]>(
    () => (Array.isArray(paymentsQuery.data?.payments) ? paymentsQuery.data.payments : []),
    [paymentsQuery.data]
  );

  const upcomingAppointments = React.useMemo(
    () => sortAppointmentsAsc(appointments.filter((item) => isActiveAppointmentStatus(item.status))),
    [appointments]
  );
  const sortedPayments = React.useMemo(() => sortPaymentsNewestFirst(payments), [payments]);

  const nextAppointment = upcomingAppointments[0] ?? null;
  const completedCount = appointments.filter((item) => item.status === "completed").length;
  const paidPayments = payments.filter((payment) => payment.status === "paid");
  const totalPaid = paidPayments.reduce(
    (sum, payment) => sum + (Number.isFinite(Number(payment.amount)) ? Number(payment.amount) : 0),
    0
  );
  const recentPayments = sortedPayments.slice(0, 3);
  const previewSaved = saved.savedDoctors.slice(0, 3);
  const greeting = greetingForNow();

  return (
    <div>
      <DashboardPageHeader
        eyebrow={`${formatDateValue(new Date(), "EEEE, d MMMM yyyy")}`}
        title={`${greeting}, ${firstName(user?.name)}`}
        description="Here's what's coming up in your care, alongside your latest payments and the specialists you've saved."
        actions={
          <>
            <Button asChild>
              <Link href="/doctors">
                <Search aria-hidden="true" />
                Find a specialist
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/ai-assistant">
                <Sparkles aria-hidden="true" />
                AI assistant
              </Link>
            </Button>
          </>
        }
      />

      {/* KPIs */}
      <section aria-label="Your care at a glance" className="mb-6">
        <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {appointmentsQuery.isPending ? (
            Array.from({ length: 2 }).map((_, index) => <StatCardSkeleton key={index} />)
          ) : (
            <>
              <StatCard
                label="Upcoming visits"
                value={formatNumber(upcomingAppointments.length)}
                hint={
                  nextAppointment
                    ? `Next: ${nextAppointment.doctor?.name ?? "Specialist"} · ${formatRelativeDayLabel(nextAppointment.date)}`
                    : "No upcoming consultations scheduled"
                }
                icon={CalendarDays}
                tone="primary"
                href="/dashboard/patient/appointments"
                actionLabel="View appointments"
              />
              <StatCard
                label="Completed visits"
                value={formatNumber(completedCount)}
                hint={
                  completedCount > 0
                    ? "Consultations you've finished on Vonmed"
                    : "Completed consultations will appear here"
                }
                icon={CheckCircle2}
                tone="success"
                href="/dashboard/patient/appointments?tab=completed"
                actionLabel="View completed"
              />
            </>
          )}

          {paymentsQuery.isPending ? (
            <StatCardSkeleton />
          ) : (
            <StatCard
              label="Total paid"
              value={formatTaka(totalPaid)}
              hint={`${paidPayments.length} successful payment${paidPayments.length === 1 ? "" : "s"} via SSLCommerz`}
              icon={CreditCard}
              tone="info"
              href="/dashboard/patient/payments"
              actionLabel="Payment history"
            />
          )}

          {saved.isLoading ? (
            <StatCardSkeleton />
          ) : (
            <StatCard
              label="Saved specialists"
              value={formatNumber(saved.savedDoctors.length)}
              hint={
                saved.savedDoctors.length > 0
                  ? "Bookmarked for quick booking later"
                  : "Bookmark specialists to compare them later"
              }
              icon={Bookmark}
              tone="violet"
              href="/dashboard/patient/saved"
              actionLabel="View saved"
            />
          )}
        </div>
      </section>

      {/* Next appointment */}
      <section aria-labelledby="next-appointment-heading" className="mb-6">
        {appointmentsQuery.isPending ? (
          <NextAppointmentSkeleton />
        ) : appointmentsQuery.isError ? (
          <ErrorState
            title="We couldn't load your appointments"
            message="Your upcoming visits are temporarily unavailable. Check your connection and try again."
            onRetry={() => void appointmentsQuery.refetch()}
            retrying={appointmentsQuery.isFetching}
          />
        ) : nextAppointment ? (
          <article className="relative overflow-hidden rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
            <div
              className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-primary/[0.07] blur-2xl"
              aria-hidden="true"
            />
            <div className="relative mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2
                id="next-appointment-heading"
                className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
              >
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <CalendarClock className="size-[18px]" aria-hidden="true" />
                </span>
                Next appointment
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <ModeBadge mode={nextAppointment.mode} />
                <AppointmentStatusBadge status={nextAppointment.status} />
              </div>
            </div>

            <div className="relative grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div className="flex min-w-0 flex-col gap-4 min-[420px]:flex-row min-[420px]:items-start">
                <UserAvatar
                  src={nextAppointment.doctor?.image}
                  name={nextAppointment.doctor?.name}
                  className="size-14 text-base"
                  sizes="56px"
                />
                <div className="min-w-0">
                  <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
                    {nextAppointment.doctor?.name ?? "Specialist"}
                  </h3>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {nextAppointment.doctor?.department?.name ?? "Specialist"}
                    {nextAppointment.doctor?.clinicName
                      ? ` · ${nextAppointment.doctor.clinicName}`
                      : ""}
                  </p>
                  <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    <div className="inline-flex items-center gap-1.5">
                      <dt className="sr-only">Date</dt>
                      <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                      <dd className="font-medium text-foreground">
                        {formatRelativeDayLabel(nextAppointment.date)},{" "}
                        {formatDateValue(nextAppointment.date, "d MMM yyyy")}
                      </dd>
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <dt className="sr-only">Time</dt>
                      <Clock className="size-4 text-primary" aria-hidden="true" />
                      <dd className="font-medium text-foreground">
                        {formatTime(nextAppointment.startTime)} –{" "}
                        {formatTime(nextAppointment.endTime)}
                      </dd>
                    </div>
                    <div className="inline-flex items-center gap-1.5">
                      <dt className="sr-only">Consultation fee</dt>
                      <Banknote className="size-4 text-primary" aria-hidden="true" />
                      <dd className="font-semibold text-foreground">
                        {formatTaka(nextAppointment.fee)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {isAppointmentPaid(nextAppointment) ? (
                      <PaymentStatusBadge status="paid" />
                    ) : nextAppointment.paymentStatus === "refunded" ? (
                      <PaymentStatusBadge status="refunded" />
                    ) : (
                      <PaymentStatusBadge status="pending" />
                    )}
                    {nextAppointment.symptoms ? (
                      <span className="text-xs text-muted-foreground">
                        Symptoms shared: {truncateText(nextAppointment.symptoms, 110)}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 md:w-[200px]">
                {isAppointmentPaid(nextAppointment) ? (
                  <PdfDownloadButton
                    path={invoicePath(nextAppointment._id)}
                    filename={invoiceFilename(nextAppointment)}
                    label="Download invoice"
                    variant="outline"
                    className="w-full"
                  />
                ) : (
                  <Button asChild className="w-full">
                    <Link href={`/checkout/${encodeURIComponent(nextAppointment._id)}`}>
                      Complete payment
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                )}
                <Button asChild variant="outline" className="w-full">
                  <Link href="/dashboard/patient/appointments">All appointments</Link>
                </Button>
                <Button asChild variant="ghost" size="sm" className="w-full">
                  <Link
                    href={`/doctors/${encodeURIComponent(nextAppointment.doctor?._id ?? "")}`}
                  >
                    View specialist profile
                  </Link>
                </Button>
              </div>
            </div>
          </article>
        ) : (
          <div
            id="next-appointment-heading"
            className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
          >
            <EmptyState
              icon={CalendarDays}
              title="No upcoming consultations"
              description="When you book a verified specialist, your next visit and its payment status will show up right here."
              action={
                <Button asChild>
                  <Link href="/doctors">
                    Browse specialists
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              }
            />
          </div>
        )}
      </section>

      {/* Payments + saved specialists */}
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="recent-payments-heading"
          className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2
              id="recent-payments-heading"
              className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
            >
              <CreditCard className="size-[18px] text-primary" aria-hidden="true" />
              Recent payments
            </h2>
            <Link
              href="/dashboard/patient/payments"
              className="shrink-0 rounded-md text-xs font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              View all
            </Link>
          </div>

          {paymentsQuery.isPending ? (
            <ListRowsSkeleton />
          ) : paymentsQuery.isError ? (
            <ErrorState
              compact
              title="Payments couldn't load"
              message="Your payment history is temporarily unavailable."
              onRetry={() => void paymentsQuery.refetch()}
              retrying={paymentsQuery.isFetching}
            />
          ) : recentPayments.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/50 px-4 py-8 text-center">
              <CreditCard className="size-6 text-muted-foreground/70" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-foreground">No payments yet</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                Once you pay for a consultation through SSLCommerz, the receipt will be
                listed here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {recentPayments.map((payment) => (
                <li key={payment._id} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                  <span
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/[0.08] text-primary"
                    aria-hidden="true"
                  >
                    <Stethoscope className="size-[18px]" />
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
                      <span className="font-mono text-[11px]">{payment.transactionId}</span>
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
          aria-labelledby="saved-preview-heading"
          className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2
              id="saved-preview-heading"
              className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
            >
              <Bookmark className="size-[18px] text-primary" aria-hidden="true" />
              Saved specialists
            </h2>
            <Link
              href="/dashboard/patient/saved"
              className="shrink-0 rounded-md text-xs font-semibold text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Manage
            </Link>
          </div>

          {saved.isLoading ? (
            <ListRowsSkeleton />
          ) : saved.isError ? (
            <ErrorState
              compact
              title="Saved specialists couldn't load"
              message="Your bookmarked consultants are temporarily unavailable."
              onRetry={() => void saved.refetch()}
            />
          ) : previewSaved.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-background/50 px-4 py-8 text-center">
              <Bookmark className="size-6 text-muted-foreground/70" aria-hidden="true" />
              <p className="mt-2.5 text-sm font-semibold text-foreground">
                Nothing saved yet
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
                Tap “Save specialist” on any profile to keep them here for quick booking
                later.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-3.5">
                <Link href="/doctors">Browse specialists</Link>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {previewSaved.map((doctor) => (
                <li key={doctor._id} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                  <UserAvatar
                    src={doctor.image}
                    name={doctor.name}
                    className="size-11"
                    sizes="44px"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/doctors/${encodeURIComponent(doctor._id)}`}
                      className="block truncate text-sm font-semibold text-foreground underline-offset-4 outline-none transition-colors hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      {doctor.name}
                    </Link>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {doctor.department?.name ?? "Specialist"} · {formatTaka(doctor.fee)}
                    </p>
                    <RatingStars
                      rating={doctor.ratingAvg}
                      count={doctor.ratingCount}
                      starClassName="size-3"
                      className="mt-1"
                    />
                  </div>
                  <Button asChild variant="outline" size="sm" className="shrink-0">
                    <Link href={`/doctors/${encodeURIComponent(doctor._id)}`}>View</Link>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Help strip */}
      <section
        aria-labelledby="care-help-heading"
        className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <h2 id="care-help-heading" className="sr-only">
          Help and emergency contacts
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-xl border border-danger/20 bg-danger/[0.04] p-4">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
              <Siren className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Medical emergency?</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Don&apos;t wait for an appointment — call{" "}
                <a
                  href={`tel:${SUPPORT.emergency}`}
                  className="font-bold text-danger underline-offset-2 hover:underline"
                >
                  {SUPPORT.emergency}
                </a>{" "}
                or go to your nearest emergency department.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-background/50 p-4">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Phone className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Vonmed support</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Call{" "}
                <a
                  href={SUPPORT.hotlineHref}
                  className="font-semibold text-primary underline-offset-2 hover:underline"
                >
                  {SUPPORT.hotline}
                </a>
                <br />
                {SUPPORT.hoursWeekday}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-background/50 p-4">
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Not sure who to see?</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Describe your symptoms to the AI assistant for guidance on the right
                department.
              </p>
              <Link
                href="/ai-assistant"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary underline-offset-4 hover:underline"
              >
                Ask the assistant
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
