"use client";

import React, { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Ban, RotateCcw, LifeBuoy } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";

function CancelContent() {
  const sp = useSearchParams();
  const appointmentId = sp.get("appointmentId") || "";
  const refId = sp.get("tran_id") || sp.get("session_id") || "";

  useEffect(() => {
    toast.info("Payment was cancelled before completion.");
  }, []);

  return (
    <main className="mx-auto w-full max-w-lg flex-1 px-4 py-20">
      <div className="rounded-3xl border border-border bg-surface p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/15 text-amber-600">
          <Ban className="h-8 w-8" />
        </div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Payment Cancelled
        </h1>
        <p className="mt-2 text-sm text-muted">
          You cancelled the Stripe Checkout session. No funds were charged.
        </p>
        {refId && (
          <p className="mt-4 rounded-xl bg-background px-3 py-2 font-mono text-xs text-muted">
            Session Ref: {refId}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {appointmentId && (
            <Button asChild>
              <Link href={`/checkout/${appointmentId}`}>
                <RotateCcw className="h-4 w-4" />
                Return to Checkout
              </Link>
            </Button>
          )}
          <Button variant="outline" asChild>
            <Link href="/contact">
              <LifeBuoy className="h-4 w-4" />
              Contact Support
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

export default function PaymentCancelPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <Suspense fallback={<div className="flex-1" />}>
        <CancelContent />
      </Suspense>
      <Footer />
    </div>
  );
}
