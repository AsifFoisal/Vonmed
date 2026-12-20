"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Download, Eye } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, downloadPdfBlob } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatBdt, formatDateDisplay, formatMode, getStatusBadgeClasses } from "@/lib/utils";
import type { Appointment, PaginationMeta } from "@/types/vonmed";

export default function AdminAppointmentsPage() {
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);
  const [detailTarget, setDetailTarget] = useState<Appointment | null>(null);

  const qs = new URLSearchParams();
  if (status !== "all") qs.set("status", status);
  if (date) qs.set("date", date);
  qs.set("page", String(page));
  qs.set("limit", "15");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin", "appointments", status, date, page],
    queryFn: () =>
      apiFetch<{ appointments: Appointment[]; meta: PaginationMeta }>(
        `/admin/appointments?${qs.toString()}`
      ),
  });

  const handleInvoice = async (apt: Appointment) => {
    try {
      const ref = apt.payment?.bookingRef || apt._id.slice(-6).toUpperCase();
      await downloadPdfBlob(
        `/appointments/${apt._id}/invoice`,
        `Vonmed-Invoice-${ref}.pdf`
      );
      toast.success("Invoice PDF downloaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Download failed.");
    }
  };

  const appointments = data?.appointments ?? [];
  const meta = data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="in-progress">In-Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex items-center gap-2">
          <Input
            type="date"
            aria-label="Filter bookings by date"
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setPage(1);
            }}
            className="w-44"
          />
          {date && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setDate("");
                setPage(1);
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-muted">
            Unable to load bookings right now.
          </p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="font-display text-base font-semibold text-foreground">
            No bookings match these filters
          </p>
          <p className="mt-1 text-sm text-muted">
            Try another status or clear the date filter.
          </p>
          {(status !== "all" || date) && (
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setStatus("all");
                setDate("");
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
                    <th className="px-4 py-3 font-semibold">Patient</th>
                    <th className="px-4 py-3 font-semibold">Specialist</th>
                    <th className="px-4 py-3 font-semibold">Schedule</th>
                    <th className="px-4 py-3 font-semibold">Fee</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {appointments.map((apt) => (
                    <tr key={apt._id}>
                      <td data-label="Patient" className="px-4 py-3 font-medium">
                        {apt.patient.name}
                      </td>
                      <td data-label="Specialist" className="px-4 py-3">
                        <p className="font-medium text-foreground">
                          {apt.doctor.name}
                        </p>
                        <p className="text-xs text-muted">
                          {apt.doctor.department.name}
                        </p>
                      </td>
                      <td data-label="Schedule" className="px-4 py-3 text-xs text-muted">
                        {formatDateDisplay(apt.date, "dd MMM yyyy")} •{" "}
                        {apt.startTime}
                      </td>
                      <td data-label="Fee" className="px-4 py-3 font-semibold">
                        {formatBdt(apt.fee)}
                      </td>
                      <td data-label="Status" className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          <Badge className={getStatusBadgeClasses(apt.status)}>
                            {apt.status}
                          </Badge>
                          <Badge
                            variant={
                              apt.paymentStatus === "paid"
                                ? "success"
                                : "warning"
                            }
                          >
                            {apt.paymentStatus}
                          </Badge>
                        </div>
                      </td>
                      <td data-label="Actions" className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setDetailTarget(apt)}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                          {apt.paymentStatus === "paid" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleInvoice(apt)}
                            >
                              <Download className="h-3.5 w-3.5" />
                              Invoice
                            </Button>
                          )}
                        </div>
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

      <Dialog
        open={Boolean(detailTarget)}
        onOpenChange={(open) => !open && setDetailTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Booking Record</DialogTitle>
            <DialogDescription>
              ID: {detailTarget?._id}
            </DialogDescription>
          </DialogHeader>
          {detailTarget && (
            <div className="space-y-3 text-sm">
              <p>
                <strong>Patient:</strong> {detailTarget.patient.name} (
                {detailTarget.patient.email || "N/A"})
              </p>
              <p>
                <strong>Specialist:</strong> {detailTarget.doctor.name} (
                {detailTarget.doctor.clinicName})
              </p>
              <p>
                <strong>Time:</strong> {formatDateDisplay(detailTarget.date)} •{" "}
                {detailTarget.startTime} – {detailTarget.endTime} (
                {formatMode(detailTarget.mode)})
              </p>
              <p>
                <strong>Symptoms:</strong>{" "}
                {detailTarget.symptoms || "None recorded"}
              </p>
              {detailTarget.payment && (
                <p>
                  <strong>Payment Ref:</strong>{" "}
                  <span className="font-mono text-xs">
                    {detailTarget.payment.bookingRef} /{" "}
                    {detailTarget.payment.transactionId}
                  </span>
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
