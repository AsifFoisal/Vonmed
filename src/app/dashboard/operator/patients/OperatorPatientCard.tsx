"use client";

import {
  Banknote,
  Clock,
  FileText,
  FolderOpen,
  Mail,
  Phone,
  UserRound,
} from "lucide-react";
import { PdfDownloadButton } from "@/components/common/pdf-download-button";
import {
  AppointmentStatusBadge,
  AttendanceBadge,
  ModeBadge,
  PaymentStatusBadge,
} from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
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

/** Best available payment status for a booking row. */
export function appointmentPaymentStatus(
  appointment: Appointment
): PaymentStatus {
  if (isAppointmentPaid(appointment)) return "paid";
  if (appointment.paymentStatus === "refunded") return "refunded";
  if (appointment.status === "cancelled") {
    return appointment.payment?.status ?? "cancelled";
  }
  return appointment.payment?.status ?? "pending";
}

interface OperatorPatientCardProps {
  appointment: Appointment;
  onOpen: (appointment: Appointment) => void;
}

/** One consultation card in the operator's patient queue. */
export function OperatorPatientCard({
  appointment,
  onOpen,
}: OperatorPatientCardProps) {
  const patient = appointment.patient;
  const patientName = patient?.name?.trim() || "Patient";
  const dateParts = formatShortDay(appointment.date);
  const paid = isAppointmentPaid(appointment);
  const prescription = appointment.prescription;
  const symptoms = appointment.symptoms?.trim();

  return (
    <article className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card transition-shadow duration-200 hover:shadow-lift sm:p-6">
      {/* Patient + status */}
      <div className="flex items-start gap-3.5">
        <div
          className="flex size-[54px] shrink-0 flex-col items-center justify-center rounded-2xl border border-primary/15 bg-primary/[0.06] text-primary"
          aria-hidden="true"
        >
          <span className="text-[9px] font-bold uppercase tracking-[0.12em]">
            {dateParts.weekday}
          </span>
          <span className="font-display text-xl font-extrabold leading-none">
            {dateParts.day}
          </span>
          <span className="text-[9px] font-semibold uppercase tracking-wide">
            {dateParts.month}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <UserAvatar
                src={patient?.image}
                name={patientName}
                className="size-9"
                textClassName="text-[11px]"
                sizes="72px"
              />
              <div className="min-w-0">
                <h3 className="truncate font-display text-lg font-bold tracking-tight text-foreground">
                  {patientName}
                </h3>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  {formatDateValue(appointment.date, "EEE, d MMM yyyy")} ·{" "}
                  {formatTime(appointment.startTime)} –{" "}
                  {formatTime(appointment.endTime)}
                </p>
              </div>
            </div>
            <AppointmentStatusBadge status={appointment.status} />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <ModeBadge mode={appointment.mode} />
            <AttendanceBadge attendance={appointment.attendance ?? "unmarked"} />
            <PaymentStatusBadge
              status={appointmentPaymentStatus(appointment)}
            />
          </div>
        </div>
      </div>

      {/* Key facts */}
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border/70 bg-background/45 p-3.5 text-xs">
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Consultation fee
          </dt>
          <dd className="mt-1 inline-flex items-center gap-1.5 font-semibold tabular-nums text-foreground">
            <Banknote className="size-3.5 text-primary" aria-hidden="true" />
            {formatTaka(appointment.fee)}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Booking reference
          </dt>
          <dd className="mt-1 truncate font-mono text-[11px] font-semibold text-foreground">
            {appointment.payment?.bookingRef ||
              appointment._id.slice(-8).toUpperCase()}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Patient contact
          </dt>
          <dd className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-foreground">
            {patient?.phone ? (
              <a
                href={`tel:${patient.phone}`}
                className="inline-flex items-center gap-1.5 rounded-sm outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <Phone className="size-3.5 text-primary" aria-hidden="true" />
                {patient.phone}
              </a>
            ) : null}
            {patient?.email ? (
              <a
                href={`mailto:${patient.email}`}
                className="inline-flex min-w-0 items-center gap-1.5 rounded-sm outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <Mail
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span className="truncate">{patient.email}</span>
              </a>
            ) : null}
            {!patient?.phone && !patient?.email ? (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <UserRound className="size-3.5" aria-hidden="true" />
                No contact details shared
              </span>
            ) : null}
          </dd>
        </div>
      </dl>

      {/* Symptoms */}
      {symptoms ? (
        <p className="mt-3.5 rounded-xl border border-border/70 bg-background/45 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">
            Symptoms shared:{" "}
          </span>
          {truncateText(symptoms, 180)}
        </p>
      ) : (
        <p className="mt-3.5 flex items-center gap-2 rounded-xl border border-dashed border-border/80 px-3.5 py-3 text-xs text-muted-foreground">
          <Clock className="size-3.5 shrink-0" aria-hidden="true" />
          No symptoms were shared when this appointment was booked.
        </p>
      )}

      {appointment.prescription ? (
        <p className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          <FileText className="size-3.5" aria-hidden="true" />
          Prescription issued
        </p>
      ) : null}

      {/* Actions pinned to the bottom */}
      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
          <Button
            type="button"
            size="sm"
            onClick={() => onOpen(appointment)}
          >
            <FolderOpen aria-hidden="true" />
            Open record
          </Button>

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
        </div>
      </div>
    </article>
  );
}
