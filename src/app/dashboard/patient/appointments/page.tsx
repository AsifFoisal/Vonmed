"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  Clock,
  Download,
  Star,
  FileText,
  Eye,
  XCircle,
  CreditCard,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, ApiClientError, downloadPdfBlob } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn, formatBdt, formatDateDisplay, formatMode, getStatusBadgeClasses } from "@/lib/utils";
import type { Appointment, PaginationMeta } from "@/types/vonmed";

export default function PatientAppointmentsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"upcoming" | "completed" | "cancelled">(
    "upcoming"
  );
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [reviewTarget, setReviewTarget] = useState<Appointment | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [detailTarget, setDetailTarget] = useState<Appointment | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  // The API does not expose a per-appointment `hasReview` flag. Remember locally
  // which completed consultations were reviewed (or rejected as duplicates with 409).
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(() => new Set());

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["appointments", "user", tab],
    queryFn: () =>
      apiFetch<{ appointments: Appointment[]; meta: PaginationMeta }>(
        `/appointments/mine?status=${tab}&limit=30`
      ),
  });

  const cancelMutation = useMutation({
    mutationFn: (payload: { id: string; reason?: string }) =>
      apiFetch(`/appointments/${payload.id}/cancel`, {
        method: "PATCH",
        body: { reason: payload.reason },
      }),
    onSuccess: () => {
      toast.success("Appointment cancelled.");
      setCancelTarget(null);
      setCancelReason("");
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const reviewMutation = useMutation({
    mutationFn: (payload: {
      appointmentId: string;
      rating: number;
      comment: string;
    }) =>
      apiFetch("/reviews", {
        method: "POST",
        body: payload,
      }),
    onSuccess: (_data, variables) => {
      toast.success("Thank you! Your review has been published.");
      setReviewedIds((prev) => new Set(prev).add(variables.appointmentId));
      setReviewTarget(null);
      setRating(5);
      setComment("");
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: (err: Error, variables) => {
      if (err instanceof ApiClientError && err.status === 409) {
        setReviewedIds((prev) => new Set(prev).add(variables.appointmentId));
        setReviewTarget(null);
      }
      toast.error(err.message);
    },
  });

  const handleInvoice = async (apt: Appointment) => {
    setDownloadingId(`inv_${apt._id}`);
    try {
      const ref = apt.payment?.bookingRef || apt._id.slice(-6).toUpperCase();
      await downloadPdfBlob(
        `/appointments/${apt._id}/invoice`,
        `Vonmed-Invoice-${ref}.pdf`
      );
      toast.success("Invoice PDF downloaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Download failed.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePrescription = async (apt: Appointment) => {
    setDownloadingId(`rx_${apt._id}`);
    try {
      await downloadPdfBlob(
        `/appointments/${apt._id}/prescription.pdf`,
        `Vonmed-Prescription-${apt._id}.pdf`
      );
      toast.success("Prescription PDF downloaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Download failed.");
    } finally {
      setDownloadingId(null);
    }
  };

  const appointments = data?.appointments ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          value={tab}
          onValueChange={(v) =>
            setTab(v as "upcoming" | "completed" | "cancelled")
          }
        >
          <TabsList>
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>
        </Tabs>

        <Button size="sm" asChild>
          <Link href="/doctors">Book New Consultation</Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-muted">Could not load appointments.</p>
          <Button className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : appointments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="font-display text-base font-semibold text-foreground">
            No {tab} appointments
          </p>
          <p className="mt-1 text-sm text-muted">
            Explore our verified specialists to schedule a consultation.
          </p>
          <Button className="mt-4" asChild>
            <Link href="/doctors">Find Specialists</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((apt) => (
            <article
              key={apt._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={getStatusBadgeClasses(apt.status)}>
                    {apt.status}
                  </Badge>
                  <Badge
                    variant={
                      apt.paymentStatus === "paid"
                        ? "success"
                        : apt.paymentStatus === "refunded"
                        ? "info"
                        : "warning"
                    }
                  >
                    {apt.paymentStatus}
                  </Badge>
                  <span className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium uppercase text-muted">
                    {formatMode(apt.mode)}
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    {apt.doctor.name}
                  </h3>
                  <p className="text-xs text-muted">
                    {apt.doctor.department.name} • {apt.doctor.clinicName}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-muted">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-primary" />
                    {formatDateDisplay(apt.date)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    {apt.startTime} – {apt.endTime}
                  </span>
                  <span className="font-semibold text-foreground">
                    {formatBdt(apt.fee)}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2">
                {apt.status === "pending" && apt.paymentStatus === "unpaid" && (
                  <Button size="sm" variant="coral" asChild>
                    <Link href={`/checkout/${apt._id}`}>
                      <CreditCard className="h-3.5 w-3.5" />
                      Pay Now
                    </Link>
                  </Button>
                )}

                {apt.status === "pending" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-danger hover:bg-danger/5"
                    onClick={() => setCancelTarget(apt)}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancel
                  </Button>
                )}

                {apt.paymentStatus === "paid" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={downloadingId === `inv_${apt._id}`}
                    onClick={() => handleInvoice(apt)}
                  >
                    <Download className="h-3.5 w-3.5" />
                    Invoice
                  </Button>
                )}

                {apt.status === "completed" &&
                  !reviewedIds.has(apt._id) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setReviewTarget(apt)}
                  >
                    <Star className="h-3.5 w-3.5" />
                    Leave Review
                  </Button>
                )}

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setDetailTarget(apt)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Details
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Cancel AlertDialog */}
      <AlertDialog
        open={Boolean(cancelTarget)}
        onOpenChange={(open) => !open && setCancelTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this appointment?</AlertDialogTitle>
            <AlertDialogDescription>
              This frees the slot with {cancelTarget?.doctor.name}. Only pending
              appointments can be cancelled.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            value={cancelReason}
            maxLength={300}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Optional cancellation reason..."
          />
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Appointment</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger hover:bg-danger/90"
              onClick={() =>
                cancelTarget &&
                cancelMutation.mutate({
                  id: cancelTarget._id,
                  reason: cancelReason.trim() || undefined,
                })
              }
            >
              Confirm Cancel
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Review Dialog */}
      <Dialog
        open={Boolean(reviewTarget)}
        onOpenChange={(open) => !open && setReviewTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review Consultation</DialogTitle>
            <DialogDescription>
              Share your experience with {reviewTarget?.doctor.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Rating</Label>
              <div className="mt-2 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setRating(star)}
                    className="cursor-pointer p-1"
                  >
                    <Star
                      className={cn(
                        "h-6 w-6",
                        star <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-border"
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label htmlFor="review-comment">Comment</Label>
              <Textarea
                id="review-comment"
                value={comment}
                maxLength={500}
                onChange={(e) => setComment(e.target.value)}
                placeholder="How was the specialist's guidance and punctuality?"
                className="mt-1.5"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewTarget(null)}>
              Cancel
            </Button>
            <Button
              disabled={reviewMutation.isPending || comment.trim().length < 5}
              onClick={() =>
                reviewTarget &&
                reviewMutation.mutate({
                  appointmentId: reviewTarget._id,
                  rating,
                  comment: comment.trim(),
                })
              }
            >
              {reviewMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Submit Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Details & Prescription Dialog */}
      <Dialog
        open={Boolean(detailTarget)}
        onOpenChange={(open) => !open && setDetailTarget(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Consultation Details</DialogTitle>
            <DialogDescription>
              {detailTarget?.doctor.name} •{" "}
              {formatDateDisplay(detailTarget?.date)} ({detailTarget?.startTime})
            </DialogDescription>
          </DialogHeader>

          {detailTarget && (
            <div className="space-y-4 text-sm">
              {detailTarget.symptoms && (
                <div className="rounded-xl border border-border bg-background p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Reported Symptoms
                  </p>
                  <p className="mt-1 text-foreground">
                    {detailTarget.symptoms}
                  </p>
                </div>
              )}

              {detailTarget.cancelReason && (
                <div className="rounded-xl border border-danger/25 bg-danger/10 p-3.5 text-xs text-danger">
                  Cancellation Note: {detailTarget.cancelReason}
                </div>
              )}

              {detailTarget.prescription ? (
                <div className="space-y-3 rounded-xl border border-primary/20 bg-elevated/35 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display flex items-center gap-1.5 font-semibold text-foreground">
                      <FileText className="h-4 w-4 text-primary" />
                      Issued Digital Prescription
                    </h4>
                    <Button
                      size="sm"
                      disabled={downloadingId === `rx_${detailTarget._id}`}
                      onClick={() => handlePrescription(detailTarget)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Prescription PDF
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {detailTarget.prescription.medications.map((med, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-border bg-surface p-2.5 text-xs"
                      >
                        <p className="font-semibold text-foreground">
                          {med.name} — {med.dosage}
                        </p>
                        <p className="text-muted">
                          {med.frequency} • {med.duration}
                        </p>
                      </div>
                    ))}
                  </div>

                  {detailTarget.prescription.advice && (
                    <p className="text-xs text-muted">
                      <strong className="text-foreground">Advice:</strong>{" "}
                      {detailTarget.prescription.advice}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted">
                  No prescription issued yet for this appointment.
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
