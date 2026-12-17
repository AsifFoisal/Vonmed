"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Ban,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Headphones,
  Loader2,
  LockKeyhole,
  RefreshCw,
  ReceiptText,
  ShieldCheck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { FullPageLoader } from "@/components/common/full-page-loader";
import { PdfDownloadButton } from "@/components/common/pdf-download-button";
import {
  AppointmentStatusBadge,
  ModeBadge,
  PaymentStatusBadge,
} from "@/components/common/status-badges";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api";
import { PAYMENTS_SANDBOX_NOTICE, SUPPORT } from "@/lib/constants";
import { toastApiError } from "@/lib/errors";
import { dashboardPathForRole, roleLabel } from "@/lib/roles";
import { buildLoginUrl } from "@/lib/session";
import {
  cn,
  formatDateValue,
  formatRelativeDayLabel,
  formatTaka,
  formatTime,
  getInitials,
} from "@/lib/utils";
import type {
  Appointment,
  AppointmentDetailResponse,
  PaymentsResponse,
} from "@/types/api";

export type PaymentResultMode = "success" | "fail" | "cancel";

const APPOINTMENT_KEYS = [
  "appointmentId",
  "appointment",
  "appointment_id",
  "id",
] as const;
const TRANSACTION_KEYS = [
  "tranId",
  "transactionId",
  "tran_id",
  "bank_tran_id",
] as const;

function firstParam(params: URLSearchParams, keys: readonly string[]): string {
  for (const key of keys) {
    const value = params.get(key)?.trim();
    if (value) return value;
  }
  return "";
}

function isAppointmentPaid(appointment: Appointment | null | undefined): boolean {
  if (!appointment) return false;
  return appointment.paymentStatus === "paid" || appointment.payment?.status === "paid";
}

type Tone = "success" | "danger" | "warning" | "brand" | "info";

const toneStyles: Record<Tone, { badge: string; eyebrow: string; ring: string }> = {
  success: {
    badge: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
    eyebrow: "text-emerald-700 dark:text-emerald-300",
    ring: "bg-emerald-500/20",
  },
  danger: {
    badge: "bg-danger/10 text-danger",
    eyebrow: "text-danger",
    ring: "bg-danger/15",
  },
  warning: {
    badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    eyebrow: "text-amber-700 dark:text-amber-300",
    ring: "bg-amber-500/20",
  },
  brand: {
    badge: "bg-primary/10 text-primary",
    eyebrow: "text-primary",
    ring: "bg-primary/15",
  },
  info: {
    badge: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
    eyebrow: "text-sky-700 dark:text-sky-300",
    ring: "bg-sky-500/15",
  },
};

function ResultShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-background">
      <div className="hero-mesh pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="container-page relative py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-2xl">{children}</div>
      </div>
    </div>
  );
}

function ResultCard({
  tone,
  icon: Icon,
  eyebrow,
  title,
  description,
  spinning = false,
  children,
  footer,
}: {
  tone: Tone;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: React.ReactNode;
  spinning?: boolean;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const styles = toneStyles[tone];
  return (
    <section className="animate-fade-up rounded-card border border-border bg-surface p-6 text-center shadow-card sm:p-9">
      <div className="relative mx-auto mb-5 inline-flex">
        <span
          className={cn(
            "absolute inset-0 rounded-2xl",
            styles.ring,
            spinning && "animate-pulse"
          )}
          aria-hidden="true"
        />
        <span
          className={cn(
            "relative inline-flex size-16 items-center justify-center rounded-2xl",
            styles.badge
          )}
        >
          <Icon
            className={cn("size-8", spinning && "animate-spin")}
            aria-hidden="true"
          />
        </span>
      </div>
      <p className={cn("text-[11px] font-bold uppercase tracking-[0.18em]", styles.eyebrow)}>
        {eyebrow}
      </p>
      <h1 className="mt-2.5 text-balance font-display text-[1.75rem] font-extrabold leading-tight tracking-[-0.03em] text-foreground sm:text-[2rem]">
        {title}
      </h1>
      <div className="mx-auto mt-3 max-w-lg text-pretty text-[15px] leading-relaxed text-muted-foreground">
        {description}
      </div>
      {children ? <div className="mt-7 text-left">{children}</div> : null}
      {footer ? (
        <div className="mt-7 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
          {footer}
        </div>
      ) : null}
    </section>
  );
}

function AppointmentBrief({ appointment }: { appointment: Appointment }) {
  const doctor = appointment.doctor;
  const paid = isAppointmentPaid(appointment);
  const bookingRef = appointment.payment?.bookingRef;
  const invoiceFilename = `Vonmed-Invoice-${(bookingRef || appointment._id).replace(/[^a-zA-Z0-9_-]/g, "-")}.pdf`;

  return (
    <div className="rounded-2xl border border-border bg-background/60 p-4 sm:p-5">
      <div className="flex items-center gap-3.5">
        <span className="relative inline-flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 font-display text-sm font-extrabold text-primary ring-1 ring-border/70">
          {getInitials(doctor.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-base font-bold text-foreground">
            {doctor.name}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <BadgeCheck className="size-3.5 text-primary" aria-hidden="true" />
              {doctor.department?.name ?? "Specialist"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Building2 className="size-3.5" aria-hidden="true" />
              {doctor.clinicName}
            </span>
          </p>
        </div>
        <span className="shrink-0">
          <PaymentStatusBadge status={paid ? "paid" : appointment.payment?.status ?? "pending"} />
        </span>
      </div>

      <dl className="mt-4 grid gap-3 border-t border-border/80 pt-4 text-sm min-[440px]:grid-cols-2">
        <div>
          <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
            Date
          </dt>
          <dd className="mt-1 font-semibold text-foreground">
            {formatRelativeDayLabel(appointment.date)}
            <span className="block text-xs font-normal text-muted-foreground">
              {formatDateValue(appointment.date, "d MMMM yyyy")}
            </span>
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <Clock className="size-3.5 text-primary" aria-hidden="true" />
            Time &amp; mode
          </dt>
          <dd className="mt-1 font-semibold text-foreground">
            {formatTime(appointment.startTime)} – {formatTime(appointment.endTime)}
            <span className="mt-1 block">
              <ModeBadge mode={appointment.mode} />
            </span>
          </dd>
        </div>
      </dl>

      <dl className="mt-4 space-y-2 border-t border-border/80 pt-4 text-xs">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Appointment status</dt>
          <dd>
            <AppointmentStatusBadge status={appointment.status} />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">
            {paid ? "Amount paid" : "Amount payable"}
          </dt>
          <dd className="font-display text-lg font-extrabold text-foreground">
            {formatTaka(appointment.payment?.amount ?? appointment.fee)}
          </dd>
        </div>
        {bookingRef ? (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Booking reference</dt>
            <dd className="font-mono text-[11px] font-semibold text-foreground">{bookingRef}</dd>
          </div>
        ) : null}
        {appointment.payment?.transactionId ? (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Transaction ID</dt>
            <dd className="max-w-[62%] truncate font-mono text-[11px] font-semibold text-foreground">
              {appointment.payment.transactionId}
            </dd>
          </div>
        ) : null}
        {appointment.payment?.paidAt ? (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Paid on</dt>
            <dd className="font-semibold text-foreground">
              {formatDateValue(appointment.payment.paidAt, "d MMM yyyy, h:mm a")}
            </dd>
          </div>
        ) : null}
      </dl>

      {paid ? (
        <div className="mt-4 flex flex-col gap-2.5 border-t border-border/80 pt-4 sm:flex-row">
          <PdfDownloadButton
            path={`/appointments/${encodeURIComponent(appointment._id)}/invoice`}
            filename={invoiceFilename}
            label="Download invoice (PDF)"
            size="lg"
            className="w-full sm:flex-1"
            successMessage="Invoice downloaded."
          />
        </div>
      ) : null}
    </div>
  );
}

/** Suspense fallback used while the payment result route resolves search params. */
export function PaymentResultFallback() {
  return (
    <div className="container-page py-16" role="status" aria-live="polite" aria-busy="true">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="skeleton mx-auto size-16 rounded-2xl" />
        <div className="skeleton mx-auto h-8 w-72" />
        <div className="skeleton mx-auto h-4 w-full max-w-md" />
        <div className="skeleton mt-6 h-56 w-full rounded-card" />
      </div>
      <span className="sr-only">Loading payment result…</span>
    </div>
  );
}

function ResultLoading() {
  return (
    <div className="container-page py-16" aria-busy="true" aria-label="Verifying your payment">
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="mx-auto size-16 rounded-2xl" />
        <Skeleton className="mx-auto h-8 w-72" />
        <Skeleton className="mx-auto h-4 w-full max-w-md" />
        <Skeleton className="mx-auto h-4 w-2/3" />
        <Skeleton className="mt-6 h-56 w-full rounded-card" />
      </div>
    </div>
  );
}

/** Shared UI for /payments/success, /payments/fail and /payments/cancel. */
export function PaymentResultClient({ mode }: { mode: PaymentResultMode }) {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user, token, loading } = useAuth();
  const [cancelOpen, setCancelOpen] = React.useState(false);

  const appointmentParam = firstParam(searchParams, APPOINTMENT_KEYS);
  const transactionParam = firstParam(searchParams, TRANSACTION_KEYS);
  const queryString = searchParams.toString();
  const currentPath = `/payments/${mode}${queryString ? `?${queryString}` : ""}`;
  const hasReference = Boolean(appointmentParam || transactionParam);

  const isPatient = user?.role === "user";
  const enabled = !loading && Boolean(token) && isPatient && hasReference;

  const verifyQuery = useQuery({
    queryKey: ["payments", "result", mode, appointmentParam, transactionParam],
    queryFn: async () => {
      let id: string | null = appointmentParam;
      if (!id && transactionParam) {
        const paymentsData = await apiFetch<PaymentsResponse>("/payments/mine");
        const list = Array.isArray(paymentsData?.payments) ? paymentsData.payments : [];
        const match = list.find(
          (payment) =>
            payment.transactionId === transactionParam || payment.bookingRef === transactionParam
        );
        id = match?.appointment?._id ?? null;
      }
      if (!id) return { appointment: null as Appointment | null, resolvedId: null as string | null };
      const detail = await apiFetch<AppointmentDetailResponse>(
        `/appointments/${encodeURIComponent(id)}`
      );
      return { appointment: detail?.appointment ?? null, resolvedId: id };
    },
    enabled,
    staleTime: 0,
    refetchInterval: (query) => {
      const appointment = query.state.data?.appointment;
      if (!appointment) return false;
      if (mode !== "success") return false;
      const paid = isAppointmentPaid(appointment);
      if (paid || appointment.status === "cancelled") return false;
      return query.state.dataUpdateCount < 6 ? 2500 : false;
    },
  });

  const appointment = verifyQuery.data?.appointment ?? null;
  const resolvedId = verifyQuery.data?.resolvedId ?? null;
  const retryId = appointment?._id ?? resolvedId ?? appointmentParam ?? null;
  const isPaid = isAppointmentPaid(appointment);
  const isCancelled = appointment?.status === "cancelled";
  const isPaymentFailed =
    appointment?.payment?.status === "failed" || appointment?.payment?.status === "cancelled";

  const cancelMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<unknown>(`/appointments/${encodeURIComponent(id)}/cancel`, {
        method: "PATCH",
        body: { reason: "Patient cancelled payment at checkout." },
      }),
    onSuccess: () => {
      setCancelOpen(false);
      toast.success("Appointment cancelled — the slot has been released.");
      void verifyQuery.refetch();
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["payments", "user"] });
    },
    onError: (error) => {
      setCancelOpen(false);
      if (error instanceof ApiError && error.handled) return;
      toastApiError(error, "We couldn't cancel this appointment. Please try again.");
      void verifyQuery.refetch();
    },
  });

  const handleRefresh = async () => {
    const result = await verifyQuery.refetch();
    const latest = result.data?.appointment;
    if (isAppointmentPaid(latest)) {
      toast.success("Payment confirmed — your appointment is booked.");
    } else if (result.error) {
      toastApiError(result.error, "We couldn't refresh the payment status. Please try again.");
    } else {
      toast.info("We're still waiting for confirmation from SSLCommerz. Please check again in a moment.");
    }
  };

  /* ------------------------------ static gates ------------------------------ */

  if (loading) {
    return <FullPageLoader label="Checking your session…" />;
  }

  if (!user) {
    return (
      <ResultShell>
        <EmptyState
          icon={LockKeyhole}
          title="Sign in to verify your payment"
          description="For your privacy, payment results are confirmed against your Vonmed account. Sign in as the patient who booked this consultation."
          action={
            <Button asChild>
              <Link href={buildLoginUrl(currentPath)}>Sign in to continue</Link>
            </Button>
          }
        />
      </ResultShell>
    );
  }

  if (!isPatient) {
    return (
      <ResultShell>
        <EmptyState
          icon={LockKeyhole}
          title="Payment results are for patient accounts"
          description={`You're signed in as a ${roleLabel(user.role)}. Switch to the patient account that made this booking to view its payment status.`}
          action={
            <Button asChild>
              <Link href={dashboardPathForRole(user.role)}>Go to my dashboard</Link>
            </Button>
          }
        />
      </ResultShell>
    );
  }

  if (!hasReference) {
    return (
      <ResultShell>
        <EmptyState
          icon={ReceiptText}
          title="We couldn't match this payment to a booking"
          description="The return link didn't include an appointment reference. You can check the latest payment status from My Appointments — confirmed bookings appear with a Paid badge."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <Button asChild>
                <Link href="/dashboard/patient/appointments">View my appointments</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/dashboard/patient/payments">Payment history</Link>
              </Button>
            </div>
          }
        />
      </ResultShell>
    );
  }

  if (verifyQuery.isPending) {
    return <ResultLoading />;
  }

  if (verifyQuery.isError) {
    const status = verifyQuery.error instanceof ApiError ? verifyQuery.error.status : 0;
    if (status === 404 || status === 400) {
      return (
        <ResultShell>
          <EmptyState
            icon={ReceiptText}
            title="We couldn't verify this booking"
            description="This appointment isn't available on your account yet. If you just paid, wait a moment and refresh — or check My Appointments."
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Button onClick={() => void verifyQuery.refetch()} disabled={verifyQuery.isFetching}>
                  <RefreshCw
                    className={cn("size-4", verifyQuery.isFetching && "animate-spin")}
                    aria-hidden="true"
                  />
                  Refresh status
                </Button>
                <Button asChild variant="outline">
                  <Link href="/dashboard/patient/appointments">View my appointments</Link>
                </Button>
              </div>
            }
          />
        </ResultShell>
      );
    }
    return (
      <ResultShell>
        <ErrorState
          title="We couldn't verify your payment"
          message="The payment status check failed. Your money is safe — please refresh to check the booking status with Vonmed."
          onRetry={() => void verifyQuery.refetch()}
          retrying={verifyQuery.isFetching}
        />
      </ResultShell>
    );
  }

  /* -------------------------------- paid view ------------------------------- */

  if (isPaid && appointment) {
    return (
      <ResultShell>
        <ResultCard
          tone="success"
          icon={CheckCircle2}
          eyebrow="Payment successful"
          title="You're booked and confirmed!"
          description={
            <>
              Your payment was verified with Vonmed. Your consultation with{" "}
              <span className="font-semibold text-foreground">{appointment.doctor.name}</span>{" "}
              on{" "}
              <span className="font-semibold text-foreground">
                {formatRelativeDayLabel(appointment.date)}, {formatTime(appointment.startTime)}
              </span>{" "}
              is confirmed.
            </>
          }
          footer={
            <>
              <Button asChild size="lg">
                <Link href="/dashboard/patient/appointments">
                  Go to my appointments
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/doctors">Book another specialist</Link>
              </Button>
            </>
          }
        >
          <AppointmentBrief appointment={appointment} />
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-border/80 bg-background/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p>
              {PAYMENTS_SANDBOX_NOTICE} Keep your booking reference handy for any
              support query.
            </p>
          </div>
        </ResultCard>
      </ResultShell>
    );
  }

  if (!appointment) {
    return (
      <ResultShell>
        <EmptyState
          icon={ReceiptText}
          title="We couldn't find a booking for this payment"
          description="We couldn't match the reference in this link to an appointment on your account. Check My Appointments or Payment History for the latest status."
          action={
            <div className="flex flex-wrap justify-center gap-2.5">
              <Button asChild>
                <Link href="/dashboard/patient/appointments">View my appointments</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/dashboard/patient/payments">Payment history</Link>
              </Button>
            </div>
          }
        />
      </ResultShell>
    );
  }

  /* ------------------------------ success + pending ------------------------------ */

  if (mode === "success") {
    if (isCancelled || isPaymentFailed) {
      return (
        <ResultShell>
          <ResultCard
            tone="danger"
            icon={XCircle}
            eyebrow="Payment not completed"
            title="This booking wasn't paid"
            description={
              isCancelled
                ? "This appointment was cancelled, so no payment was collected. You can book a fresh slot with the same specialist at any time."
                : "SSLCommerz didn't complete this payment. No booking is confirmed yet — you can retry checkout or choose another slot."
            }
            footer={
              <>
                {!isCancelled && retryId ? (
                  <Button asChild size="lg">
                    <Link href={`/checkout/${encodeURIComponent(retryId)}`}>
                      Try payment again
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : (
                  <Button asChild size="lg">
                    <Link href={`/doctors/${appointment.doctor._id}`}>
                      Choose a new slot
                    </Link>
                  </Button>
                )}
                <Button asChild size="lg" variant="outline">
                  <Link href="/dashboard/patient/appointments">View my appointments</Link>
                </Button>
              </>
            }
          >
            <AppointmentBrief appointment={appointment} />
          </ResultCard>
        </ResultShell>
      );
    }

    const pollExhausted =
      "dataUpdateCount" in verifyQuery &&
      Number(verifyQuery.dataUpdateCount) >= 6;

    return (
      <ResultShell>
        <ResultCard
          tone="brand"
          icon={Loader2}
          spinning
          eyebrow="Verifying payment"
          title="Confirming your payment…"
          description={
            <>
              We&apos;re checking your appointment status with Vonmed. This usually
              takes a few seconds while SSLCommerz notifies the server — please keep
              this page open.
            </>
          }
          footer={
            <>
              <Button
                size="lg"
                variant="outline"
                onClick={() => void handleRefresh()}
                disabled={verifyQuery.isFetching}
              >
                <RefreshCw
                  className={cn("size-4", verifyQuery.isFetching && "animate-spin")}
                  aria-hidden="true"
                />
                {verifyQuery.isFetching ? "Checking status…" : "Refresh status"}
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link href="/dashboard/patient/appointments">View my appointments</Link>
              </Button>
            </>
          }
        >
          <AppointmentBrief appointment={appointment} />
          {pollExhausted ? (
            <Alert variant="warning" className="mt-4">
              <AlertTriangle aria-hidden="true" />
              <AlertDescription>
                <span className="font-semibold">Still waiting for confirmation.</span>{" "}
                If money left your account, SSLCommerz may still be notifying Vonmed.
                Wait a minute and press Refresh status — or check My Appointments. If
                you didn&apos;t complete payment, you can{" "}
                <Link
                  href={`/checkout/${encodeURIComponent(appointment._id)}`}
                  className="font-semibold underline underline-offset-2"
                >
                  return to checkout
                </Link>
                .
              </AlertDescription>
            </Alert>
          ) : (
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Do not pay again — this page updates automatically once the payment is
              verified.
            </p>
          )}
        </ResultCard>
      </ResultShell>
    );
  }

  /* -------------------------------- fail view ------------------------------- */

  if (mode === "fail") {
    return (
      <ResultShell>
        <ResultCard
          tone="danger"
          icon={XCircle}
          eyebrow="Payment failed"
          title="Your payment didn't go through"
          description={
            <>
              SSLCommerz didn&apos;t complete this transaction, so your appointment
              with{" "}
              <span className="font-semibold text-foreground">{appointment.doctor.name}</span>{" "}
              isn&apos;t confirmed yet. If money was deducted, your bank or MFS
              provider will reverse it automatically.
            </>
          }
          footer={
            <>
              {!isCancelled && retryId ? (
                <Button asChild size="lg">
                  <Link href={`/checkout/${encodeURIComponent(retryId)}`}>
                    Try payment again
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              ) : (
                <Button asChild size="lg">
                  <Link href={`/doctors/${appointment.doctor._id}`}>Book a new slot</Link>
                </Button>
              )}
              <Button asChild size="lg" variant="outline">
                <Link href="/dashboard/patient/appointments">Back to my appointments</Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link href="/contact">
                  <Headphones className="size-4" aria-hidden="true" />
                  Contact support
                </Link>
              </Button>
            </>
          }
        >
          <AppointmentBrief appointment={appointment} />
          <Alert variant="info" className="mt-4">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>
              Common causes: insufficient balance, a declined card, a cancelled
              bKash/Nagad prompt or a session timeout. Your slot isn&apos;t confirmed
              until payment succeeds. Need help? Call{" "}
              <a href={SUPPORT.hotlineHref} className="font-semibold underline underline-offset-2">
                {SUPPORT.hotline}
              </a>{" "}
              (9:00 AM – 9:00 PM).
            </AlertDescription>
          </Alert>
        </ResultCard>
      </ResultShell>
    );
  }

  /* ------------------------------- cancel view ------------------------------ */

  return (
    <ResultShell>
      <ResultCard
        tone="warning"
        icon={Ban}
        eyebrow="Payment cancelled"
        title={isCancelled ? "This appointment has been cancelled" : "Payment cancelled — your slot isn't confirmed yet"}
        description={
          isCancelled
            ? "The slot has been released back to the specialist's schedule and nothing was charged. You can book a fresh slot whenever you're ready."
            : "You left SSLCommerz before completing payment. Your appointment is still awaiting payment — retry below before your consultation time."
        }
        footer={
          <>
            {!isCancelled && retryId ? (
              <Button asChild size="lg">
                <Link href={`/checkout/${encodeURIComponent(retryId)}`}>
                  Try payment again
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            ) : (
              <Button asChild size="lg">
                <Link href={`/doctors/${appointment.doctor._id}`}>Book another slot</Link>
              </Button>
            )}
            <Button asChild size="lg" variant="outline">
              <Link href="/dashboard/patient/appointments">View my appointments</Link>
            </Button>
            {!isCancelled ? (
              <Button
                size="lg"
                variant="ghost"
                className="text-danger hover:bg-danger/10 hover:text-danger"
                onClick={() => setCancelOpen(true)}
                disabled={cancelMutation.isPending}
              >
                {cancelMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Ban className="size-4" aria-hidden="true" />
                )}
                Release this slot
              </Button>
            ) : null}
          </>
        }
      >
        <AppointmentBrief appointment={appointment} />
        {!isCancelled ? (
          <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground">
            Didn&apos;t mean to cancel? You can retry payment any time before the slot
            starts. If you no longer need the appointment, release it so another
            patient can use the time.
          </p>
        ) : null}
      </ResultCard>

      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Release this appointment slot?</AlertDialogTitle>
            <AlertDialogDescription>
              This cancels your unpaid appointment with {appointment.doctor.name} on{" "}
              {formatRelativeDayLabel(appointment.date)} at{" "}
              {formatTime(appointment.startTime)}. The slot becomes available to other
              patients and this cannot be undone — you&apos;d need to book again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelMutation.isPending}>
              Keep appointment
            </AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => void cancelMutation.mutateAsync(appointment._id).catch(() => undefined)}
              disabled={cancelMutation.isPending}
            >
              {cancelMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Releasing slot…
                </>
              ) : (
                "Yes, release slot"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ResultShell>
  );
}
