"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CreditCard,
  ShieldCheck,
  CalendarDays,
  Clock,
  MapPin,
  Loader2,
  XCircle,
  ArrowLeft,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { RoleGuard } from "@/components/auth/role-guard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatBdt, formatDateDisplay, formatMode, getStatusBadgeClasses } from "@/lib/utils";
import type { Appointment } from "@/types/vonmed";

export default function CheckoutPage() {
  const params = useParams<{ appointmentId: string }>();
  const appointmentId = params?.appointmentId;
  const router = useRouter();
  const queryClient = useQueryClient();

  const [cancelReason, setCancelReason] = useState("");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["appointment", appointmentId],
    queryFn: () =>
      apiFetch<{ appointment: Appointment }>(`/appointments/${appointmentId}`),
    enabled: Boolean(appointmentId),
  });

  const appointment = data?.appointment;

  useEffect(() => {
    if (
      appointment &&
      (appointment.paymentStatus === "paid" ||
        appointment.status === "completed")
    ) {
      router.replace(
        `/payments/success?appointmentId=${encodeURIComponent(appointment._id)}`
      );
    }
  }, [appointment, router]);

  const payMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ gatewayUrl: string }>("/payments/init", {
        method: "POST",
        body: { appointmentId },
      }),
    onSuccess: (res) => {
      window.location.assign(res.gatewayUrl);
    },
    onError: (err: Error) => {
      toast.error(err.message || "Could not initialize payment.", {
        action: {
          label: "Retry",
          onClick: () => payMutation.mutate(),
        },
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ appointment: Appointment }>(
        `/appointments/${appointmentId}/cancel`,
        {
          method: "PATCH",
          body: { reason: cancelReason.trim() || "Cancelled during checkout" },
        }
      ),
    onSuccess: () => {
      toast.success("Appointment cancelled and slot released.");
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      router.push("/dashboard/patient/appointments");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <RoleGuard allowedRoles={["user"]}>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
          <Button variant="ghost" size="sm" asChild className="mb-6">
            <Link href="/dashboard/patient/appointments">
              <ArrowLeft className="h-4 w-4" />
              Back to My Appointments
            </Link>
          </Button>

          {isLoading ? (
            <Skeleton className="h-96 rounded-2xl" />
          ) : isError || !appointment ? (
            <div className="rounded-2xl border border-border bg-surface p-8 text-center">
              <h1 className="font-display text-xl font-bold text-foreground">
                Checkout item not found
              </h1>
              <p className="mt-2 text-sm text-muted">
                We couldn&apos;t load this appointment. Please retry or open
                your appointments list.
              </p>
              <Button className="mt-4" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-12">
              {/* Appointment Summary */}
              <section className="space-y-5 rounded-2xl border border-border bg-surface p-6 md:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                  <h1 className="font-display text-xl font-bold text-foreground">
                    Consultation Checkout
                  </h1>
                  <Badge className={getStatusBadgeClasses(appointment.status)}>
                    {appointment.status}
                  </Badge>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-wider text-muted">
                    Specialist
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold text-foreground">
                    {appointment.doctor.name}
                  </p>
                  <p className="text-sm text-muted">
                    {appointment.doctor.department.name} •{" "}
                    {appointment.doctor.licenseNumber}
                  </p>
                </div>

                <div className="grid gap-3 rounded-xl border border-border bg-background p-4 text-sm">
                  <div className="flex items-center gap-2 text-foreground">
                    <CalendarDays className="h-4 w-4 text-primary" />
                    <span>
                      {formatDateDisplay(appointment.date, "EEEE, dd MMM yyyy")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-foreground">
                    <Clock className="h-4 w-4 text-primary" />
                    <span>
                      {appointment.startTime} – {appointment.endTime} (
                      <span className="capitalize">{formatMode(appointment.mode)}</span>)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-muted">
                    <MapPin className="h-4 w-4 text-primary" />
                    <span>{appointment.doctor.clinicName}</span>
                  </div>
                </div>

                {appointment.symptoms && (
                  <div className="rounded-xl border border-border bg-background/70 p-3.5 text-xs">
                    <span className="font-semibold text-foreground">
                      Notes shared:
                    </span>{" "}
                    <span className="text-muted">{appointment.symptoms}</span>
                  </div>
                )}
              </section>

              {/* Fee Breakdown & Payment */}
              <section className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-6 md:col-span-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    Payment Summary
                  </h2>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex justify-between text-muted">
                      <span>Consultation Fee</span>
                      <span className="font-medium text-foreground">
                        {formatBdt(appointment.fee)}
                      </span>
                    </div>
                    <div className="flex justify-between text-muted">
                      <span>Platform Fee</span>
                      <span className="font-medium text-success">৳0</span>
                    </div>
                    <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-foreground">
                      <span>Total Payable</span>
                      <span className="text-primary">
                        {formatBdt(appointment.fee)}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted">
                      Billed in USD by Stripe at the current conversion rate.
                    </p>
                  </div>
                </div>

                <div className="mt-8 space-y-3">
                  <Button
                    type="button"
                    variant="coral"
                    size="lg"
                    className="w-full"
                    disabled={
                      payMutation.isPending ||
                      appointment.status === "cancelled"
                    }
                    onClick={() => payMutation.mutate()}
                  >
                    {payMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    Pay {formatBdt(appointment.fee)} with Stripe
                  </Button>

                  {appointment.status === "pending" && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full text-danger hover:bg-danger/5"
                        >
                          <XCircle className="h-4 w-4" />
                          Cancel Appointment
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Cancel this pending appointment?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            This releases the reserved slot back to other
                            patients.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <Textarea
                          value={cancelReason}
                          maxLength={300}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="Optional reason for cancelling..."
                        />
                        <AlertDialogFooter>
                          <AlertDialogCancel>Keep Slot</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-danger hover:bg-danger/90"
                            onClick={() => cancelMutation.mutate()}
                          >
                            Yes, Cancel Booking
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}

                  <p className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-muted">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    Secure checkout powered by Stripe
                  </p>
                </div>
              </section>
            </div>
          )}
        </main>
      </RoleGuard>
      <Footer />
    </div>
  );
}
