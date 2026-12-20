"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import {
  CheckCircle2,
  Download,
  CalendarCheck,
  LayoutDashboard,
  Clock,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, downloadPdfBlob } from "@/lib/api";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBdt, formatDateDisplay } from "@/lib/utils";
import type { Appointment } from "@/types/vonmed";

function PaymentSuccessContent() {
  const sp = useSearchParams();
  const appointmentId = sp.get("appointmentId") || "";
  const sessionId = sp.get("session_id") || "";
  const queryRef = sp.get("tran_id") || sessionId;
  const prefersReduced = useReducedMotion();
  const queryClient = useQueryClient();
  const [downloading, setDownloading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const confirmAttemptedRef = useRef(false);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["appointment", appointmentId],
    queryFn: () =>
      apiFetch<{ appointment: Appointment }>(`/appointments/${appointmentId}`),
    enabled: Boolean(appointmentId),
  });

  const apt = data?.appointment;
  const isVerifiedPaid = apt?.paymentStatus === "paid";

  const confirmAndRefresh = async () => {
    if (sessionId) {
      const res = await apiFetch<{ outcome: string }>("/payments/confirm", {
        method: "POST",
        body: { sessionId },
      }).catch(() => null);
      if (res && (res.outcome === "paid" || res.outcome === "already-paid")) {
        await queryClient.invalidateQueries({
          queryKey: ["appointment", appointmentId],
        });
      }
    }
    await refetch();
  };

  // Close the race before the Stripe webhook lands: sync-confirm the Session.
  useEffect(() => {
    if (!sessionId || !appointmentId || confirmAttemptedRef.current) return;
    confirmAttemptedRef.current = true;
    setVerifying(true);
    void apiFetch<{ outcome: string }>("/payments/confirm", {
      method: "POST",
      body: { sessionId },
    })
      .then(async (res) => {
        if (res.outcome === "paid" || res.outcome === "already-paid") {
          await queryClient.invalidateQueries({
            queryKey: ["appointment", appointmentId],
          });
          await refetch();
        }
      })
      .catch(() => {})
      .finally(() => setVerifying(false));
  }, [sessionId, appointmentId, queryClient, refetch]);

  const handleInvoiceDownload = async () => {
    if (!apt) return;
    setDownloading(true);
    try {
      const ref = apt.payment?.bookingRef || apt._id.slice(-6).toUpperCase();
      await downloadPdfBlob(
        `/appointments/${apt._id}/invoice`,
        `Vonmed-Invoice-${ref}.pdf`
      );
      toast.success("Invoice PDF downloaded.");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not download invoice."
      );
    } finally {
      setDownloading(false);
    }
  };

  if (isLoading || (verifying && !isVerifiedPaid)) {
    return (
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16">
        <Skeleton className="h-80 rounded-3xl" />
      </main>
    );
  }

  if (!apt) {
    return (
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold">
          Appointment verification unavailable
        </h1>
        <p className="mt-2 text-sm text-muted">
          Please check your appointment list inside your patient dashboard.
        </p>
        <Button className="mt-6" asChild>
          <Link href="/dashboard/patient/appointments">
            View My Appointments
          </Link>
        </Button>
      </main>
    );
  }

  if (!isVerifiedPaid) {
    return (
      <main className="mx-auto w-full max-w-lg flex-1 px-4 py-20">
        <div className="rounded-3xl border border-border bg-surface p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-warning/15 text-warning">
            <Clock className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Payment Processing
          </h1>
          <p className="mt-2 text-sm text-muted">
            We have not received final confirmation from Stripe yet. Click
            refresh in a few moments to check verified status.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button
              onClick={() => {
                setVerifying(true);
                void confirmAndRefresh().finally(() => setVerifying(false));
              }}
              disabled={isFetching || verifying}
            >
              <RefreshCw
                className={`h-4 w-4 ${isFetching || verifying ? "animate-spin" : ""}`}
              />
              Refresh Payment Status
            </Button>
            <Button variant="outline" asChild>
              <Link href={`/checkout/${apt._id}`}>Back to Checkout</Link>
            </Button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-14 sm:px-6">
      <div className="rounded-3xl border border-border bg-surface p-8 shadow-sm sm:p-10">
        <motion.div
          initial={prefersReduced ? false : { scale: 0.5, opacity: 0 }}
          animate={prefersReduced ? false : { scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
          className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-success"
        >
          <CheckCircle2 className="h-9 w-9" />
        </motion.div>

        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-success">
            Payment Verified & Confirmed
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-foreground">
            Consultation Confirmed!
          </h1>
          <p className="mt-2 text-sm text-muted">
            Your appointment with <strong>{apt.doctor.name}</strong> is locked
            in.
          </p>
        </div>

        <div className="mt-8 space-y-3 rounded-2xl border border-border bg-background p-5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Booking Reference</span>
            <span className="font-mono font-semibold text-foreground">
              {apt.payment?.bookingRef || `VM-${apt._id.slice(-6).toUpperCase()}`}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Transaction ID</span>
            <span className="font-mono text-xs text-foreground">
              {apt.payment?.transactionId || queryRef || "Verified"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Specialist</span>
            <span className="font-medium text-foreground">
              {apt.doctor.name} ({apt.doctor.department.name})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Date & Time</span>
            <span className="font-medium text-foreground">
              {formatDateDisplay(apt.date, "dd MMM yyyy")} • {apt.startTime}
            </span>
          </div>
          <div className="flex justify-between border-t border-border pt-3 text-base font-bold">
            <span>Amount Paid</span>
            <span className="text-success">
              {formatBdt(apt.payment?.amount ?? apt.fee)}
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            onClick={handleInvoiceDownload}
            disabled={downloading}
          >
            <Download className="h-4 w-4" />
            {downloading ? "Downloading..." : "Download Invoice PDF"}
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard/patient/appointments">
              <CalendarCheck className="h-4 w-4" />
              View Appointments
            </Link>
          </Button>
          <Button variant="ghost" asChild>
            <Link href="/dashboard/patient">
              <LayoutDashboard className="h-4 w-4" />
              Dashboard
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <Suspense fallback={<div className="flex-1" />}>
        <PaymentSuccessContent />
      </Suspense>
      <Footer />
    </div>
  );
}
