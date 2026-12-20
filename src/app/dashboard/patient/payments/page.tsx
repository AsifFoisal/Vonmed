"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Download, Receipt } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, downloadPdfBlob } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { VonmedLoaderPanel } from "@/components/brand/vonmed-loader";
import { formatBdt, formatDateDisplay, getStatusBadgeClasses } from "@/lib/utils";
import type { Payment } from "@/types/vonmed";

export default function PatientPaymentsPage() {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["payments", "mine"],
    queryFn: () => apiFetch<{ payments: Payment[] }>("/payments/mine"),
  });

  const payments = useMemo(() => data?.payments ?? [], [data]);

  const totalPaid = useMemo(
    () =>
      payments
        .filter((p) => p.status === "paid")
        .reduce((acc, p) => acc + p.amount, 0),
    [payments]
  );

  const handleReceipt = async (p: Payment) => {
    if (!p.appointment?._id) {
      toast.error("Receipt is unavailable because the linked appointment was not found.");
      return;
    }
    setDownloadingId(p._id);
    try {
      await downloadPdfBlob(
        `/appointments/${p.appointment._id}/invoice`,
        `Vonmed-Invoice-${p.bookingRef}.pdf`
      );
      toast.success("Receipt PDF downloaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Download failed.");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Chips */}
      <div className="flex flex-wrap gap-3">
        <div className="rounded-2xl border border-border bg-surface px-5 py-3">
          <span className="text-xs text-muted">Total Paid</span>
          <p className="font-display text-xl font-bold text-primary">
            {formatBdt(totalPaid)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface px-5 py-3">
          <span className="text-xs text-muted">Transactions</span>
          <p className="font-display text-xl font-bold text-foreground">
            {payments.length}
          </p>
        </div>
      </div>

      {isLoading ? (
        <VonmedLoaderPanel
          className="min-h-[260px]"
          label="Loading payment history"
        />
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-muted">Unable to load payment history.</p>
          <Button className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : payments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <Receipt className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-2 font-display text-base font-semibold text-foreground">
            No payments recorded yet
          </p>
          <p className="mt-1 text-sm text-muted">
            Book and pay for a specialist consultation to see receipts here.
          </p>
          <Button className="mt-4" asChild>
            <Link href="/doctors">Find Specialists</Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="responsive-table w-full text-left text-sm">
              <thead className="border-b border-border bg-background/60 text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Booking Ref</th>
                  <th className="px-4 py-3 font-semibold">Transaction ID</th>
                  <th className="px-4 py-3 font-semibold">Specialist</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Receipt
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p._id} className="hover:bg-background/40">
                    <td data-label="Booking Ref" className="px-4 py-3 font-mono text-xs font-semibold">
                      {p.bookingRef}
                    </td>
                    <td data-label="Transaction ID" className="px-4 py-3 font-mono text-xs text-muted">
                      {p.transactionId}
                    </td>
                    <td data-label="Specialist" className="px-4 py-3 font-medium text-foreground">
                      {p.appointment?.doctor?.name || "—"}
                    </td>
                    <td data-label="Amount" className="px-4 py-3 font-semibold text-foreground">
                      {formatBdt(p.amount)}
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <Badge className={getStatusBadgeClasses(p.status)}>
                        {p.status}
                      </Badge>
                    </td>
                    <td data-label="Date" className="px-4 py-3 text-xs text-muted">
                      {formatDateDisplay(
                        (p.paidAt || p.createdAt).slice(0, 10),
                        "dd MMM yyyy"
                      )}
                    </td>
                    <td data-label="Receipt" className="px-4 py-3 text-right">
                      {p.status === "paid" && p.appointment?._id ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={downloadingId === p._id}
                          onClick={() => handleReceipt(p)}
                        >
                          <Download className="h-3.5 w-3.5" />
                          Receipt PDF
                        </Button>
                      ) : (
                        <span className="text-xs text-muted">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
