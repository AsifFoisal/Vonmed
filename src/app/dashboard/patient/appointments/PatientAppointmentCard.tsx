"use client";

import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  FileText,
  Star,
  XCircle,
} from "lucide-react";
import { PdfDownloadButton } from "@/components/common/pdf-download-button";
import {
  AppointmentStatusBadge,
  AttendanceBadge,
  ModeBadge,
  PaymentStatusBadge,
} from "@/components/common/status-badges";
import { Button } from "@/components/ui/button";
import {
  invoiceFilename,
  invoicePath,
  isAppointmentPaid,
  prescriptionFilename,
  prescriptionPdfPath,
} from "@/lib/appointments";
import {
  formatDateValue,
  formatShortDay,
  formatTaka,
  formatTime,
  truncateText,
} from "@/lib/utils";
import type { Appointment, PaymentStatus } from "@/types/api";

function paymentBadgeStatus(appointment: Appointment): PaymentStatus {
  if (isAppointmentPaid(appointment)) return "paid";
  if (appointment.paymentStatus === "refunded") return "refunded";
  if (appointment.status === "cancelled") {
    return appointment.payment?.status ?? "cancelled";
  }
  return appointment.payment?.status ?? "pending";
}

interface PatientAppointmentCardProps {
  appointment: Appointment;
  reviewed: boolean;
  onCancel: (appointment: Appointment) => void;
  onReview: (appointment: Appointment) => void;
}

/** One booking row in the patient's appointment history. */
export function PatientAppointmentCard({
  appointment,
  reviewed,
  onCancel,
  onReview,
}: PatientAppointmentCardProps) {
  const dateParts = formatShortDay(appointment.date);
  const paid = isAppointmentPaid(appointment);
  const canCancel =
    appointment.status === "pending" || appointment.status === "confirmed";
  const completed = appointment.status === "completed";
  const cancelled = appointment.status === "cancelled";
  const inProgress = appointment.status === "in-progress";
  const prescription = appointment.prescription;
  const medications = Array.isArray(prescription?.medications)
    ? prescription?.medications ?? []
    : [];
  const doctorHref = `/doctors/${encodeURIComponent(appointment.doctor?._id ?? "")}`;

  return (
    <article className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card transition-shadow duration-200 hover:shadow-lift sm:p-6">
      {/* Header */}
      <div className="flex items-start gap-3.5">
        <div
          className="flex size-[58px] shrink-0 flex-col items-center justify-center rounded-2xl border border-primary/15 bg-primary/[0.06] text-primary"
          aria-hidden="true"
        >
          <span className="text-[10px] font-bold uppercase tracking-[0.12em]">
            {dateParts.weekday}
          </span>
          <span className="font-display text-xl font-extrabold leading-none">
            {dateParts.day}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wide">
            {dateParts.month}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-display text-lg font-bold tracking-tight text-foreground">
                {appointment.doctor?.name ?? "Specialist"}
              </h3>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {appointment.doctor?.department?.name ?? "Specialist"}
                {appointment.doctor?.clinicName
                  ? ` · ${appointment.doctor.clinicName}`
                  : ""}
              </p>
            </div>
            <AppointmentStatusBadge status={appointment.status} />
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <ModeBadge mode={appointment.mode} />
            <PaymentStatusBadge status={paymentBadgeStatus(appointment)} />
            {appointment.attendance && appointment.attendance !== "unmarked" ? (
              <AttendanceBadge attendance={appointment.attendance} />
            ) : null}
          </div>
        </div>
      </div>

      {/* Key facts */}
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border/70 bg-background/45 p-3.5 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Time
          </dt>
          <dd className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-foreground">
            <Clock className="size-3.5 text-primary" aria-hidden="true" />
            {formatTime(appointment.startTime)} – {formatTime(appointment.endTime)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Consultation fee
          </dt>
          <dd className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-foreground">
            <Banknote className="size-3.5 text-primary" aria-hidden="true" />
            {formatTaka(appointment.fee)}
          </dd>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {appointment.payment?.bookingRef ? "Booking reference" : "Appointment date"}
          </dt>
          <dd className="mt-0.5 truncate font-mono text-[11px] font-semibold text-foreground sm:text-xs">
            {appointment.payment?.bookingRef ||
              formatDateValue(appointment.date, "d MMM yyyy")}
          </dd>
        </div>
      </dl>

      {/* Context blocks */}
      <div className="mt-3.5 space-y-2.5">
        {appointment.symptoms ? (
          <p className="rounded-xl border border-border/70 bg-background/45 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <span className="font-semibold text-foreground">Symptoms shared: </span>
            {truncateText(appointment.symptoms, 220)}
          </p>
        ) : null}

        {prescription ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.05] px-3.5 py-3">
            <FileText
              className="mt-0.5 size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
              aria-hidden="true"
            />
            <div className="min-w-0 text-xs leading-relaxed">
              <p className="font-semibold text-foreground">Prescription issued</p>
              <p className="mt-0.5 text-muted-foreground">
                {medications.length} medication{medications.length === 1 ? "" : "s"} prescribed
                {prescription.advice
                  ? ` · ${truncateText(prescription.advice, 90)}`
                  : ""}
              </p>
            </div>
          </div>
        ) : null}

        {cancelled ? (
          <p className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.04] px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <XCircle className="mt-0.5 size-3.5 shrink-0 text-rose-600 dark:text-rose-300" aria-hidden="true" />
            <span>
              <span className="font-semibold text-foreground">Cancellation reason: </span>
              {appointment.cancelReason?.trim() || "No reason was provided."}
            </span>
          </p>
        ) : null}
      </div>

      {/* Actions pinned to the bottom */}
      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
          {!paid && canCancel ? (
            <Button asChild size="sm">
              <Link href={`/checkout/${encodeURIComponent(appointment._id)}`}>
                Complete payment
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
          ) : null}

          {paid ? (
            <PdfDownloadButton
              path={invoicePath(appointment._id)}
              filename={invoiceFilename(appointment)}
              label="Invoice PDF"
              size="sm"
            />
          ) : null}

          {prescription ? (
            <PdfDownloadButton
              path={prescriptionPdfPath(appointment._id)}
              filename={prescriptionFilename(appointment)}
              label="Prescription PDF"
              size="sm"
            />
          ) : null}

          {completed && !reviewed ? (
            <Button
              type="button"
              size="sm"
              variant={paid || prescription ? "outline" : "default"}
              onClick={() => onReview(appointment)}
            >
              <Star aria-hidden="true" />
              Leave a review
            </Button>
          ) : null}

          {completed && reviewed ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              Review submitted
            </span>
          ) : null}

          {canCancel ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger/[0.06] hover:text-danger"
              onClick={() => onCancel(appointment)}
            >
              <XCircle aria-hidden="true" />
              Cancel appointment
            </Button>
          ) : null}

          {inProgress || completed ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled
              title={
                inProgress
                  ? "This consultation is already in progress and can no longer be modified."
                  : "Completed consultations can no longer be modified online."
              }
            >
              Booked — cannot modify
            </Button>
          ) : null}

          {cancelled ? (
            <p className="text-[11px] text-muted-foreground">
              Cancelled visits are kept for your records.
            </p>
          ) : null}

          <Button asChild variant="ghost" size="sm" className="ml-auto">
            <Link href={doctorHref}>View specialist</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
