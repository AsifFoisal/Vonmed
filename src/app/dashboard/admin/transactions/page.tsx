"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatBdt, formatDateDisplay, getStatusBadgeClasses } from "@/lib/utils";
import type { PaginationMeta, Payment } from "@/types/vonmed";

export default function AdminTransactionsPage() {
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  const qs = new URLSearchParams();
  if (status !== "all") qs.set("status", status);
  if (from) qs.set("from", from);
  if (to) qs.set("to", to);
  qs.set("page", String(page));
  qs.set("limit", "15");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin", "transactions", status, from, to, page],
    queryFn: () =>
      apiFetch<{
        payments: Payment[];
        meta: PaginationMeta;
        summary: { totalAmount: number; paidAmount: number };
      }>(`/admin/transactions?${qs.toString()}`),
  });

  const payments = data?.payments ?? [];
  const meta = data?.meta;
  const summary = data?.summary;

  return (
    <div className="space-y-6">
      {/* Summary Chips */}
      <div className="flex flex-wrap gap-3">
        <div className="rounded-2xl border border-border bg-surface px-5 py-3">
          <span className="text-xs text-muted">Total Processed</span>
          <p className="font-display text-xl font-bold text-foreground">
            {formatBdt(summary?.totalAmount ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface px-5 py-3">
          <span className="text-xs text-muted">Settled Paid Amount</span>
          <p className="font-display text-xl font-bold text-primary">
            {formatBdt(summary?.paidAmount ?? 0)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-surface p-4">
        <div>
          <Label className="text-xs text-muted">Status</Label>
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="mt-1 w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="tx-from" className="text-xs text-muted">
            From Date
          </Label>
          <Input
            id="tx-from"
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-40"
          />
        </div>

        <div>
          <Label htmlFor="tx-to" className="text-xs text-muted">
            To Date
          </Label>
          <Input
            id="tx-to"
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            className="mt-1 w-40"
          />
        </div>

        {(status !== "all" || from || to) && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setStatus("all");
              setFrom("");
              setTo("");
              setPage(1);
            }}
          >
            Reset
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-muted">
            Unable to load transactions right now.
          </p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : payments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="font-display text-base font-semibold text-foreground">
            No transactions match these filters
          </p>
          <p className="mt-1 text-sm text-muted">
            Try a different status or date range.
          </p>
          {(status !== "all" || from || to) && (
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setStatus("all");
                setFrom("");
                setTo("");
                setPage(1);
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="overflow-x-auto">
              <table className="responsive-table w-full text-left text-sm">
                <thead className="border-b border-border bg-background/60 text-xs uppercase text-muted">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Transaction ID</th>
                    <th className="px-4 py-3 font-semibold">Booking Ref</th>
                    <th className="px-4 py-3 font-semibold">Patient</th>
                    <th className="px-4 py-3 font-semibold">Doctor</th>
                    <th className="px-4 py-3 font-semibold">Amount</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Paid At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {payments.map((p) => (
                    <tr key={p._id}>
                      <td data-label="Transaction ID" className="px-4 py-3 font-mono text-xs text-muted">
                        {p.transactionId}
                      </td>
                      <td data-label="Booking Ref" className="px-4 py-3 font-mono text-xs font-semibold">
                        {p.bookingRef}
                      </td>
                      <td data-label="Patient" className="px-4 py-3 text-foreground">
                        {p.patient?.name || "Patient"}
                      </td>
                      <td data-label="Doctor" className="px-4 py-3 text-foreground">
                        {p.appointment?.doctor?.name || p.doctor?.name || "—"}
                      </td>
                      <td data-label="Amount" className="px-4 py-3 font-semibold">
                        {formatBdt(p.amount)}
                      </td>
                      <td data-label="Status" className="px-4 py-3">
                        <Badge className={getStatusBadgeClasses(p.status)}>
                          {p.status}
                        </Badge>
                      </td>
                      <td data-label="Paid At" className="px-4 py-3 text-xs text-muted">
                        {p.paidAt
                          ? formatDateDisplay(p.paidAt.slice(0, 10), "dd MMM yyyy")
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {meta && meta.totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
