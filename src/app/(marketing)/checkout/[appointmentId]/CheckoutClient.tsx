"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Loader2,
  LockKeyhole,
  MapPin,
  ReceiptText,
  ShieldCheck,
  Stethoscope,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { FullPageLoader } from "@/components/common/full-page-loader";
import { PdfDownloadButton } from "@/components/common/pdf-download-button";
import { UserAvatar } from "@/components/common/user-avatar";
import {
  AppointmentStatusBadge,
  ModeBadge,
  PaymentStatusBadge,
} from "@/components/common/status-badges";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api";
import { PAYMENTS_SANDBOX_NOTICE } from "@/lib/constants";
import { getErrorMessage } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import { dashboardPathForRole, roleLabel } from "@/lib/roles";
import { buildLoginUrl } from "@/lib/session";
import {
  formatDateValue,
  formatRelativeDayLabel,
  formatTaka,
  formatTime,
  getInitials,
} from "@/lib/utils";
import type { AppointmentDetailResponse } from "@/types/api";

interface InitPaymentResponse {
  gatewayUrl?: string;
}

function validateGatewayUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function CheckoutSkeleton() {
  return (
    <div className="container-page py-10" aria-busy="true" aria-label="Loading checkout">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="mt-4 h-9 w-72" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <div className="rounded-card border border-border bg-surface p-6 shadow-card">
            <div className="flex items-center gap-4">
              <Skeleton className="size-16 rounded-2xl" />
              <div className="flex-1 space-y-2.5">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-36" />
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-5 w-36" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-card border border-border bg-surface p-6 shadow-card">
          <Skeleton className="h-5 w-32" />
          <div className="mt-5 space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <Skeleton className="mt-6 h-11 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function CheckoutClient({ appointmentId }: { appointmentId: string }) {
  const router = useRouter();
  const { user, token, loading } = useAuth();
  const [payError, setPayError] = React.useState<string | null>(null);
  const [redirecting, setRedirecting] = React.useState(false);

  React.useEffect(() => {
    if (!loading && !user) {
      router.replace(buildLoginUrl(`/checkout/${appointmentId}`));
    }
  }, [loading, user, router, appointmentId]);

  const isPatient = user?.role === "user";

  const appointmentQuery = useQuery({
    queryKey: queryKeys.appointmentDetail("user", appointmentId),
    queryFn: () =>
      apiFetch<AppointmentDetailResponse>(`/appointments/${encodeURIComponent(appointmentId)}`),
    enabled: !loading && Boolean(token) && isPatient,
    staleTime: 15_000,
  });

  const appointment = appointmentQuery.data?.appointment ?? null;

  const isPaid =
    appointment?.paymentStatus === "paid" || appointment?.payment?.status === "paid";
  const isCancelled = appointment?.status === "cancelled";
  const isRefunded = appointment?.paymentStatus === "refunded";
  const canPay = Boolean(appointment) && !isPaid && !isCancelled && !isRefunded;

  const initMutation = useMutation({
    mutationFn: () =>
      apiFetch<InitPaymentResponse>("/payments/init", {
        method: "POST",
        body: { appointmentId },
      }),
  });

  const handlePay = async () => {
    if (!appointment || !canPay || redirecting) return;
    setPayError(null);
    try {
      const data = await initMutation.mutateAsync();
      const gatewayUrl = validateGatewayUrl(data?.gatewayUrl);
      if (!gatewayUrl) {
        setPayError(
          "Vonmed didn't return a valid SSLCommerz gateway link. Please try again or contact support."
        );
        return;
      }
      setRedirecting(true);
      window.location.assign(gatewayUrl);
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      if (error instanceof ApiError && error.status === 409) {
        void appointmentQuery.refetch();
      }
      setPayError(
        getErrorMessage(error, "We couldn't start the secure payment. Please try again.")
      );
    }
  };

  /* ------------------------------- auth gates ------------------------------- */

  if (loading) {
    return <FullPageLoader label="Verifying your account…" />;
  }
  if (!user) {
    return <FullPageLoader label="Redirecting you to sign in…" />;
  }

  if (!isPatient) {
    return (
      <div className="container-page py-16 sm:py-20">
        <div className="mx-auto max-w-xl">
          <EmptyState
            icon={LockKeyhole}
            title="Checkout is for patient accounts"
            description={`You're signed in as a ${roleLabel(user.role)}. Only patient accounts can pay for consultations and manage bookings.`}
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Button asChild>
                  <Link href={dashboardPathForRole(user.role)}>Go to my dashboard</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/">Back to home</Link>
                </Button>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  if (appointmentQuery.isPending) {
    return <CheckoutSkeleton />;
  }

  if (appointmentQuery.isError || !appointment) {
    const status =
      appointmentQuery.error instanceof ApiError ? appointmentQuery.error.status : 0;
    const notFound = status === 404 || status === 400;
    return (
      <div className="container-page py-16 sm:py-20">
        <div className="mx-auto max-w-xl">
          {notFound ? (
            <EmptyState
              icon={ReceiptText}
              title="We couldn't find that booking"
              description="This appointment may not exist or isn't linked to your account. Check My Appointments to see your bookings."
              action={
                <Button asChild>
                  <Link href="/dashboard/patient/appointments">View my appointments</Link>
                </Button>
              }
            />
          ) : (
            <ErrorState
              title="Checkout couldn't load"
              message="We couldn't verify this appointment with Vonmed right now. Please try again."
              onRetry={() => void appointmentQuery.refetch()}
              retrying={appointmentQuery.isFetching}
            />
          )}
        </div>
      </div>
    );
  }

  const doctor = appointment.doctor;
  const bookingRef = appointment.payment?.bookingRef;
  const modeOnline = appointment.mode === "online";
  const invoiceFilename = `Vonmed-Invoice-${(bookingRef || appointment._id).replace(/[^a-zA-Z0-9_-]/g, "-")}.pdf`;
  const showRedirecting = redirecting || initMutation.isPending;

  return (
    <div className="bg-background">
      <div className="container-page pb-16 pt-8 sm:pb-20 sm:pt-10">
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Link
            href="/"
            className="rounded-md transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/doctors/${doctor._id}`}
            className="rounded-md transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {doctor.name}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-foreground">Checkout</span>
        </nav>

        <div className="mb-8 flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em] text-foreground sm:text-4xl">
              Secure checkout
            </h1>
            <AppointmentStatusBadge status={appointment.status} />
          </div>
          <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
            Review your consultation details and complete payment. Your slot is held
            while you pay and is confirmed as soon as SSLCommerz reports success.
          </p>
        </div>

        {isPaid ? (
          <Alert variant="success" className="mb-6">
            <CheckCircle2 aria-hidden="true" />
            <AlertDescription>
              <span className="font-semibold">This appointment is already paid.</span>{" "}
              Your consultation is confirmed — you can download the invoice below or
              manage the booking from My Appointments.
            </AlertDescription>
          </Alert>
        ) : isCancelled ? (
          <Alert variant="warning" className="mb-6">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>
              <span className="font-semibold">This appointment was cancelled.</span>{" "}
              {appointment.cancelReason ? `Reason: ${appointment.cancelReason}. ` : ""}
              You no longer need to pay for this booking. You can book another slot
              with {doctor.name} or browse other specialists.
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
          <div className="min-w-0 space-y-6">
            {/* Doctor + slot */}
            <section
              aria-labelledby="checkout-summary-heading"
              className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
            >
              <h2
                id="checkout-summary-heading"
                className="font-display text-xl font-bold tracking-tight text-foreground"
              >
                Appointment summary
              </h2>

              <div className="mt-4 flex flex-col gap-4 rounded-2xl border border-border/80 bg-background/60 p-4 sm:flex-row sm:items-center">
                <span className="relative inline-flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 font-display text-lg font-extrabold text-primary ring-1 ring-border/70">
                  {getInitials(doctor.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-lg font-bold text-foreground">
                      {doctor.name}
                    </p>
                    <Badge variant="default">
                      <BadgeCheck aria-hidden="true" />
                      {doctor.department?.name ?? "Specialist"}
                    </Badge>
                  </div>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="size-4 text-muted-foreground/80" aria-hidden="true" />
                      {doctor.clinicName}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs">
                      <BadgeCheck className="size-3.5 text-primary" aria-hidden="true" />
                      BMDC {doctor.licenseNumber || "verified"}
                    </span>
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="w-fit">
                  <Link href={`/doctors/${doctor._id}`}>
                    View profile
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>

              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-border/70 bg-background/50 p-4">
                  <dt className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
                    Date
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold text-foreground">
                    {formatRelativeDayLabel(appointment.date)}
                    <span className="block text-xs font-normal text-muted-foreground">
                      {formatDateValue(appointment.date, "EEEE, d MMMM yyyy")}
                    </span>
                  </dd>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/50 p-4">
                  <dt className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    <Clock className="size-3.5 text-primary" aria-hidden="true" />
                    Time
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold text-foreground">
                    {formatTime(appointment.startTime)} – {formatTime(appointment.endTime)}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/50 p-4">
                  <dt className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    {modeOnline ? (
                      <Video className="size-3.5 text-primary" aria-hidden="true" />
                    ) : (
                      <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                    )}
                    Consultation mode
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold text-foreground">
                    <ModeBadge mode={appointment.mode} />
                    <span className="text-xs font-normal text-muted-foreground">
                      {modeOnline
                        ? "Join details will be shared by the doctor's chamber."
                        : `${doctor.clinicName}`}
                    </span>
                  </dd>
                </div>
                <div className="rounded-xl border border-border/70 bg-background/50 p-4">
                  <dt className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    <Users className="size-3.5 text-primary" aria-hidden="true" />
                    Patient
                  </dt>
                  <dd className="mt-1.5 flex items-center gap-2.5 text-sm font-semibold text-foreground">
                    <UserAvatar
                      src={appointment.patient?.image}
                      name={appointment.patient?.name}
                      className="size-7"
                      textClassName="text-[10px]"
                    />
                    <span className="min-w-0">
                      <span className="block truncate">{appointment.patient?.name}</span>
                      {appointment.patient?.email ? (
                        <span className="block truncate text-xs font-normal text-muted-foreground">
                          {appointment.patient.email}
                        </span>
                      ) : null}
                    </span>
                  </dd>
                </div>
              </dl>

              {appointment.symptoms ? (
                <div className="mt-4 rounded-xl border border-border/70 bg-background/50 p-4">
                  <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    <Stethoscope className="size-3.5 text-primary" aria-hidden="true" />
                    Symptoms shared with the doctor
                  </p>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                    {appointment.symptoms}
                  </p>
                </div>
              ) : null}
            </section>

            {/* What happens next */}
            <section
              aria-labelledby="checkout-next-heading"
              className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
            >
              <h2
                id="checkout-next-heading"
                className="font-display text-xl font-bold tracking-tight text-foreground"
              >
                What happens after payment
              </h2>
              <ol className="mt-4 space-y-3.5">
                {[
                  {
                    icon: CreditCard,
                    title: "You pay on SSLCommerz",
                    copy: "Choose bKash, Nagad, card or bank transfer on SSLCommerz's secure sandbox page.",
                  },
                  {
                    icon: CheckCircle2,
                    title: "We verify the payment with Vonmed",
                    copy: "You'll return to a confirmation screen that checks your appointment status on the server.",
                  },
                  {
                    icon: FileText,
                    title: "Attend and get your records",
                    copy: "After the consultation, download your invoice and digital prescription from My Appointments.",
                  },
                ].map((step, index) => (
                  <li key={step.title} className="flex items-start gap-3.5">
                    <span className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <step.icon className="size-4" aria-hidden="true" />
                      <span className="absolute -right-1.5 -top-1.5 inline-flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground">
                        {index + 1}
                      </span>
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-foreground">{step.title}</span>
                      <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                        {step.copy}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          {/* Payment card */}
          <aside
            aria-label="Payment summary"
            className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:sticky lg:top-24"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground">
                <Wallet className="size-5 text-primary" aria-hidden="true" />
                Payment summary
              </h2>
              {appointment.payment?.status ? (
                <PaymentStatusBadge status={appointment.payment.status} />
              ) : (
                <PaymentStatusBadge status={isPaid ? "paid" : "pending"} />
              )}
            </div>

            <dl className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">
                  Consultation fee
                  <span className="block text-xs">({doctor.name})</span>
                </dt>
                <dd className="font-semibold text-foreground">{formatTaka(appointment.fee)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Platform service fee</dt>
                <dd className="font-semibold text-emerald-700 dark:text-emerald-300">Free</dd>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border/80 pt-3">
                <dt className="font-display text-base font-bold text-foreground">Total payable</dt>
                <dd className="font-display text-2xl font-extrabold tracking-tight text-foreground">
                  {formatTaka(appointment.fee)}
                </dd>
              </div>
            </dl>

            {payError ? (
              <Alert variant="destructive" className="mt-4">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{payError}</AlertDescription>
              </Alert>
            ) : null}

            {isPaid ? (
              <div className="mt-5 space-y-3">
                <dl className="space-y-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3.5 text-xs">
                  {appointment.payment?.bookingRef ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Booking reference</dt>
                      <dd className="font-semibold text-foreground">
                        {appointment.payment.bookingRef}
                      </dd>
                    </div>
                  ) : null}
                  {appointment.payment?.transactionId ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Transaction ID</dt>
                      <dd className="max-w-[60%] truncate font-semibold text-foreground">
                        {appointment.payment.transactionId}
                      </dd>
                    </div>
                  ) : null}
                  {appointment.payment?.paidAt ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Paid on</dt>
                      <dd className="font-semibold text-foreground">
                        {formatDateValue(appointment.payment.paidAt, "d MMM yyyy, h:mm a")}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                <PdfDownloadButton
                  path={`/appointments/${encodeURIComponent(appointment._id)}/invoice`}
                  filename={invoiceFilename}
                  label="Download invoice (PDF)"
                  size="lg"
                  className="w-full"
                  successMessage="Invoice downloaded."
                />
                <Button asChild size="lg" className="w-full">
                  <Link href="/dashboard/patient/appointments">
                    Go to my appointments
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            ) : isCancelled ? (
              <div className="mt-5 space-y-2.5">
                <Button asChild size="lg" className="w-full">
                  <Link href={`/doctors/${doctor._id}`}>
                    Rebook with {doctor.name.split(" ")[0]}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="w-full">
                  <Link href="/dashboard/patient/appointments">View my appointments</Link>
                </Button>
              </div>
            ) : isRefunded ? (
              <Alert variant="info" className="mt-5">
                <ReceiptText aria-hidden="true" />
                <AlertDescription>
                  This appointment&apos;s payment has been refunded, so there is
                  nothing left to pay.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="mt-5 space-y-3">
                <Button
                  size="lg"
                  className="w-full"
                  onClick={() => void handlePay()}
                  disabled={showRedirecting || !canPay}
                  aria-busy={showRedirecting}
                >
                  {showRedirecting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      Connecting to SSLCommerz…
                    </>
                  ) : (
                    <>
                      <LockKeyhole className="size-4" aria-hidden="true" />
                      Pay {formatTaka(appointment.fee)} securely
                    </>
                  )}
                </Button>
                <Button asChild variant="ghost" size="sm" className="w-full">
                  <Link href={`/doctors/${doctor._id}`}>
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    Back to specialist profile
                  </Link>
                </Button>
              </div>
            )}

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-border/80 bg-background/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <p>{PAYMENTS_SANDBOX_NOTICE}</p>
            </div>

            {!isPaid && !isCancelled && !isRefunded ? (
              <p className="mt-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                Paying confirms you agree to attend the slot. Need to change plans?
                You can cancel from{" "}
                <Link
                  href="/dashboard/patient/appointments"
                  className="font-medium text-primary underline-offset-2 hover:underline"
                >
                  My Appointments
                </Link>
                .
              </p>
            ) : null}
          </aside>
        </div>
      </div>
    </div>
  );
}
