"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarCheck,
  CheckCircle2,
  Wallet,
  ArrowRight,
  Clock,
  Sparkles,
  Heart,
  Stethoscope,
} from "lucide-react";
import { differenceInCalendarDays, parseISO, isValid } from "date-fns";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBdt, formatDateDisplay, formatMode, getStatusBadgeClasses } from "@/lib/utils";
import type { Appointment, PaginationMeta, Payment } from "@/types/vonmed";

function getCountdownText(dateStr: string): string {
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  const diff = differenceInCalendarDays(parsed, new Date());
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff > 1) return `In ${diff} days`;
  return formatDateDisplay(dateStr, "dd MMM");
}

export default function PatientOverviewPage() {
  const { user } = useAuth();

  const {
    data: aptsData,
    isLoading: aptsLoading,
    isError: aptsError,
    refetch: refetchApts,
  } = useQuery({
    queryKey: ["appointments", "user", "all"],
    queryFn: () =>
      apiFetch<{ appointments: Appointment[]; meta: PaginationMeta }>(
        "/appointments/mine?limit=50"
      ),
  });

  const {
    data: payData,
    isLoading: payLoading,
    isError: payError,
    refetch: refetchPay,
  } = useQuery({
    queryKey: ["payments", "mine"],
    queryFn: () => apiFetch<{ payments: Payment[] }>("/payments/mine"),
  });

  const appointments = useMemo(
    () => aptsData?.appointments ?? [],
    [aptsData]
  );
  const payments = useMemo(() => payData?.payments ?? [], [payData]);

  const upcoming = useMemo(
    () =>
      appointments.filter((a) =>
        ["pending", "confirmed", "in-progress"].includes(a.status)
      ),
    [appointments]
  );

  const completedCount = useMemo(
    () => appointments.filter((a) => a.status === "completed").length,
    [appointments]
  );

  const totalSpent = useMemo(
    () =>
      payments
        .filter((p) => p.status === "paid")
        .reduce((acc, p) => acc + p.amount, 0),
    [payments]
  );

  const nextAppointment = upcoming[0] ?? null;
  const latestPayment = payments[0] ?? null;

  return (
    <div className="space-y-8">
      {/* Greeting Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-gradient-to-r from-surface via-elevated/40 to-surface p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Welcome Back
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-foreground">
            Hello, {user?.name.split(" ")[0]}
          </h2>
          <p className="mt-1 text-sm text-muted">
            Track your upcoming specialist visits, download receipts, and view
            issued prescriptions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button asChild>
            <Link href="/doctors">
              <Stethoscope className="h-4 w-4" />
              Book Consultation
            </Link>
          </Button>
          <Button variant="coral" asChild>
            <Link href="/ai-assistant">
              <Sparkles className="h-4 w-4" />
              AI Assistant
            </Link>
          </Button>
        </div>
      </section>

      {(aptsError || payError) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm">
          <p className="text-foreground">
            Some dashboard data could not be loaded. Check your connection and
            try again.
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (aptsError) void refetchApts();
              if (payError) void refetchPay();
            }}
          >
            Retry
          </Button>
        </div>
      )}

      {/* KPI Cards */}
      {aptsLoading || payLoading ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Upcoming Consultations
              </span>
              <CalendarCheck className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-foreground">
              {upcoming.length}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Completed Visits
              </span>
              <CheckCircle2 className="h-4 w-4 text-success" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-foreground">
              {completedCount}
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Total Care Spend
              </span>
              <Wallet className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-3 font-display text-3xl font-bold text-foreground">
              {formatBdt(totalSpent)}
            </p>
          </div>
        </div>
      )}

      {/* Next Appointment & Latest Payment */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-border bg-surface p-6 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-border pb-4">
            <h3 className="font-display text-base font-semibold text-foreground">
              Next Appointment
            </h3>
            <Link
              href="/dashboard/patient/appointments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {nextAppointment ? (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    <Clock className="h-3.5 w-3.5" />
                    {getCountdownText(nextAppointment.date)}
                  </span>
                  <h4 className="mt-2 font-display text-lg font-bold text-foreground">
                    {nextAppointment.doctor.name}
                  </h4>
                  <p className="text-xs text-muted">
                    {nextAppointment.doctor.department.name} •{" "}
                    {nextAppointment.doctor.clinicName}
                  </p>
                </div>
                <Badge className={getStatusBadgeClasses(nextAppointment.status)}>
                  {nextAppointment.status}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background p-3.5 text-xs">
                <span>
                  {formatDateDisplay(nextAppointment.date)} •{" "}
                  <strong>{nextAppointment.startTime}</strong> (
                  <span className="capitalize">{formatMode(nextAppointment.mode)}</span>)
                </span>
                {nextAppointment.paymentStatus === "unpaid" ? (
                  <Button size="sm" variant="coral" asChild>
                    <Link href={`/checkout/${nextAppointment._id}`}>
                      Complete Payment ({formatBdt(nextAppointment.fee)})
                    </Link>
                  </Button>
                ) : (
                  <Badge variant="success">Paid</Badge>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-border p-6 text-center">
              <p className="text-sm text-muted">
                You have no upcoming appointments scheduled.
              </p>
              <Button size="sm" className="mt-3" asChild>
                <Link href="/doctors">Find a Specialist</Link>
              </Button>
            </div>
          )}
        </section>

        <section className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-base font-semibold text-foreground">
                Latest Payment
              </h3>
              <Link
                href="/dashboard/patient/payments"
                className="text-xs font-semibold text-primary hover:underline"
              >
                History
              </Link>
            </div>
            {latestPayment ? (
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Doctor</span>
                  <span className="font-medium text-foreground">
                    {latestPayment.appointment?.doctor?.name || "—"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Ref</span>
                  <span className="font-mono text-xs text-foreground">
                    {latestPayment.bookingRef}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Amount</span>
                  <span className="font-bold text-primary">
                    {formatBdt(latestPayment.amount)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-muted">
                No payment transactions recorded yet.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6">
            <h3 className="font-display text-base font-semibold text-foreground">
              Quick Access
            </h3>
            <div className="mt-3 grid gap-2">
              <Button variant="outline" className="justify-start" asChild>
                <Link href="/dashboard/patient/saved">
                  <Heart className="h-4 w-4 text-coral" />
                  Saved Specialists
                </Link>
              </Button>
              <Button variant="outline" className="justify-start" asChild>
                <Link href="/profile">
                  Update Contact & Avatar
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
