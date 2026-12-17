"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Ban,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Info,
  Loader2,
  Mail,
  Phone,
  Play,
  Receipt,
  Stethoscope,
  Undo2,
  UserCheck,
  UserX,
  type LucideIcon,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { ErrorState } from "@/components/common/error-state";
import { PdfDownloadButton } from "@/components/common/pdf-download-button";
import {
  AppointmentStatusBadge,
  AttendanceBadge,
  ModeBadge,
  PaymentStatusBadge,
} from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api";
import {
  invoiceFilename,
  invoicePath,
  isAppointmentPaid,
  prescriptionFilename,
  prescriptionPdfPath,
  sortAppointmentsDesc,
} from "@/lib/appointments";
import { getErrorMessage, toastApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import {
  cn,
  formatDateValue,
  formatTaka,
  formatTime,
} from "@/lib/utils";
import type {
  Appointment,
  AppointmentDetailResponse,
  AppointmentStatus,
  Attendance,
  Prescription,
} from "@/types/api";
import { appointmentPaymentStatus } from "./OperatorPatientCard";
import { PrescriptionForm } from "./PrescriptionForm";

/* -------------------------------------------------------------------------- */
/* Workflow metadata                                                           */
/* -------------------------------------------------------------------------- */

interface StatusStep {
  status: AppointmentStatus;
  label: string;
  busyLabel: string;
  toastMessage: string;
  description: string;
  icon: LucideIcon;
}

const NEXT_STEP: Partial<Record<AppointmentStatus, StatusStep>> = {
  pending: {
    status: "confirmed",
    label: "Confirm appointment",
    busyLabel: "Confirming…",
    toastMessage: "Appointment confirmed.",
    description:
      "Confirm once you're ready to see this patient. They'll see the update in their dashboard.",
    icon: CheckCircle2,
  },
  confirmed: {
    status: "in-progress",
    label: "Start consultation",
    busyLabel: "Starting…",
    toastMessage: "Consultation started.",
    description:
      "Start the consultation when the visit begins so you can mark attendance and issue a prescription.",
    icon: Play,
  },
  "in-progress": {
    status: "completed",
    label: "Complete consultation",
    busyLabel: "Completing…",
    toastMessage: "Consultation completed.",
    description:
      "Complete the consultation when the visit is over. Completed records are locked and become reviewable by the patient.",
    icon: ClipboardCheck,
  },
};

interface AttendanceOption {
  value: Attendance;
  label: string;
  busyLabel: string;
  toastMessage: string;
  icon: LucideIcon;
  activeClassName: string;
}

const ATTENDANCE_OPTIONS: AttendanceOption[] = [
  {
    value: "present",
    label: "Present",
    busyLabel: "Marking…",
    toastMessage: "Patient marked present.",
    icon: UserCheck,
    activeClassName:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:border-emerald-500/50 hover:bg-emerald-500/15 hover:text-emerald-700 dark:text-emerald-300 dark:hover:text-emerald-300",
  },
  {
    value: "absent",
    label: "Absent",
    busyLabel: "Marking…",
    toastMessage: "Patient marked absent.",
    icon: UserX,
    activeClassName:
      "border-rose-500/40 bg-rose-500/10 text-rose-700 hover:border-rose-500/50 hover:bg-rose-500/15 hover:text-rose-700 dark:text-rose-300 dark:hover:text-rose-300",
  },
  {
    value: "unmarked",
    label: "Clear mark",
    busyLabel: "Clearing…",
    toastMessage: "Attendance mark cleared.",
    icon: Undo2,
    activeClassName:
      "border-border bg-muted text-foreground hover:bg-muted hover:text-foreground",
  },
];

/* -------------------------------------------------------------------------- */
/* Small building blocks                                                       */
/* -------------------------------------------------------------------------- */

function RecordSection({
  title,
  icon: Icon,
  description,
  children,
}: {
  title: string;
  icon: LucideIcon;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border/80 bg-background/40 p-4 sm:p-5">
      <div className="flex items-start gap-2.5">
        <span
          className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
          aria-hidden="true"
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold tracking-tight text-foreground">
            {title}
          </h3>
          {description ? (
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

function DataCell({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-xs font-semibold leading-relaxed text-foreground">
        {children}
      </dd>
    </div>
  );
}

function RecordSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-background/40 p-4">
        <Skeleton className="size-12 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-40 max-w-full" />
          <Skeleton className="h-3 w-56 max-w-full" />
          <Skeleton className="h-3 w-44 max-w-full" />
        </div>
      </div>
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="space-y-3 rounded-2xl border border-border/70 bg-background/40 p-4"
        >
          <Skeleton className="h-4 w-36" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Cancel dialog                                                               */
/* -------------------------------------------------------------------------- */

const cancelSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Add a short reason (at least 3 characters).")
    .max(300, "Keep the reason under 300 characters."),
});

type CancelValues = z.infer<typeof cancelSchema>;

function CancelAppointmentDialog({
  appointment,
  pending,
  onClose,
  onConfirm,
}: {
  appointment: Appointment;
  pending: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [rootError, setRootError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<CancelValues>({
    resolver: zodResolver(cancelSchema),
    defaultValues: { reason: "" },
    mode: "onTouched",
  });

  const reason = useWatch({ control, name: "reason" }) ?? "";
  const patientName = appointment.patient?.name?.trim() || "this patient";

  const onSubmit = async (values: CancelValues) => {
    setRootError(null);
    clearErrors();
    try {
      await onConfirm(values.reason.trim());
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      const fieldErrors = error instanceof ApiError ? error.errors : [];
      let mapped = false;
      for (const item of fieldErrors) {
        if (item.path.split(".").pop() === "reason") {
          setError("reason", { type: "server", message: item.message });
          mapped = true;
        }
      }
      if (!mapped) {
        setRootError(
          getErrorMessage(
            error,
            "We couldn't cancel this appointment. Please try again or contact Vonmed support."
          )
        );
      }
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="mb-1 inline-flex size-11 items-center justify-center rounded-2xl bg-danger/10 text-danger">
            <Ban className="size-5" aria-hidden="true" />
          </span>
          <DialogTitle>Cancel this appointment?</DialogTitle>
          <DialogDescription>
            The appointment will be marked as cancelled and the patient will see
            your reason in their dashboard. This can&apos;t be undone from here.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-border/80 bg-background/60 p-3.5 text-xs leading-relaxed">
          <p className="text-sm font-semibold text-foreground">{patientName}</p>
          <p className="mt-0.5 text-muted-foreground">
            {formatDateValue(appointment.date, "EEEE, d MMM yyyy")} ·{" "}
            {formatTime(appointment.startTime)} – {formatTime(appointment.endTime)}
          </p>
          <p className="mt-0.5 text-muted-foreground">
            {appointment.mode === "online" ? "Online" : "In-person"} consultation
            · {formatTaka(appointment.fee)}
          </p>
        </div>

        {rootError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        ) : null}

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="operator-cancel-reason">
              Reason for cancelling <span className="text-danger">*</span>
            </Label>
            <Textarea
              id="operator-cancel-reason"
              rows={3}
              maxLength={300}
              placeholder="e.g. Emergency at the clinic — please rebook another slot."
              className="resize-y"
              disabled={pending}
              aria-invalid={errors.reason ? true : undefined}
              aria-describedby={
                errors.reason
                  ? "operator-cancel-reason-error operator-cancel-reason-count"
                  : "operator-cancel-reason-count"
              }
              {...register("reason")}
            />
            <div className="flex items-start justify-between gap-3">
              {errors.reason?.message ? (
                <p
                  id="operator-cancel-reason-error"
                  role="alert"
                  className="text-xs font-medium text-danger"
                >
                  {errors.reason.message}
                </p>
              ) : (
                <span />
              )}
              <p
                id="operator-cancel-reason-count"
                className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground"
              >
                {reason.length}/300
              </p>
            </div>
          </div>

          <DialogFooter className="border-t border-border/70 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={pending}
            >
              Keep appointment
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={pending}
              aria-busy={pending || undefined}
            >
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Cancelling…
                </>
              ) : (
                <>
                  <Ban className="size-4" aria-hidden="true" />
                  Cancel appointment
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/* Sheet                                                                       */
/* -------------------------------------------------------------------------- */

interface PatientRecordSheetProps {
  appointmentId: string;
  /** Summary from the list query, shown while the full record loads. */
  initial: Appointment;
  onClose: () => void;
}

export function PatientRecordSheet({
  appointmentId,
  initial,
  onClose,
}: PatientRecordSheetProps) {
  const queryClient = useQueryClient();
  const [cancelOpen, setCancelOpen] = React.useState(false);

  const detailKey = queryKeys.appointmentDetail("operator", appointmentId);

  const detailQuery = useQuery({
    queryKey: detailKey,
    queryFn: () =>
      apiFetch<AppointmentDetailResponse>(
        `/appointments/${encodeURIComponent(appointmentId)}`
      ),
  });

  const appointment = detailQuery.data?.appointment ?? initial;
  const patient = appointment.patient;
  const patientName = patient?.name?.trim() || "Patient";
  const paid = isAppointmentPaid(appointment);
  const paymentStatus = appointmentPaymentStatus(appointment);
  const attendance = appointment.attendance ?? "unmarked";
  const symptoms = appointment.symptoms?.trim();
  const prescription = appointment.prescription;
  const nextStep = NEXT_STEP[appointment.status];
  const canCancel =
    appointment.status === "pending" ||
    appointment.status === "confirmed" ||
    appointment.status === "in-progress";
  const canMarkAttendance = appointment.status !== "cancelled";
  const canPrescribe =
    appointment.status === "in-progress" || appointment.status === "completed";

  const refreshAppointmentData = async (id: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["appointments"] }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.appointmentDetail("operator", id),
      }),
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics("operator") }),
      queryClient.invalidateQueries({ queryKey: ["slots"] }),
    ]);
  };

  const statusMutation = useMutation({
    mutationFn: (input: {
      appointmentId: string;
      status: AppointmentStatus;
      reason?: string;
    }) =>
      apiFetch<unknown>(
        `/appointments/${encodeURIComponent(input.appointmentId)}/status`,
        {
          method: "PATCH",
          body:
            input.status === "cancelled"
              ? { status: input.status, reason: input.reason ?? "" }
              : { status: input.status },
        }
      ),
  });

  const attendanceMutation = useMutation({
    mutationFn: (input: { appointmentId: string; attendance: Attendance }) =>
      apiFetch<unknown>(
        `/appointments/${encodeURIComponent(input.appointmentId)}/attendance`,
        {
          method: "PATCH",
          body: { attendance: input.attendance },
        }
      ),
  });

  const statusBusy = statusMutation.isPending;
  const attendanceBusy = attendanceMutation.isPending;
  const busy = statusBusy || attendanceBusy;

  const history = React.useMemo(() => {
    const raw = detailQuery.data?.patientHistory;
    if (!Array.isArray(raw)) return null;
    return sortAppointmentsDesc(
      raw.filter((item) => item._id !== appointmentId)
    );
  }, [detailQuery.data, appointmentId]);

  const handleProgress = async (step: StatusStep) => {
    try {
      await statusMutation.mutateAsync({
        appointmentId,
        status: step.status,
      });
      toast.success(step.toastMessage);
      await refreshAppointmentData(appointmentId);
    } catch (error) {
      toastApiError(
        error,
        "We couldn't update this appointment's status. Please try again."
      );
    }
  };

  const handleAttendance = async (nextAttendance: Attendance) => {
    if (nextAttendance === attendance) return;
    const option = ATTENDANCE_OPTIONS.find(
      (item) => item.value === nextAttendance
    );
    try {
      await attendanceMutation.mutateAsync({
        appointmentId,
        attendance: nextAttendance,
      });
      toast.success(
        option?.toastMessage ?? "Attendance has been updated."
      );
      await refreshAppointmentData(appointmentId);
    } catch (error) {
      toastApiError(
        error,
        "We couldn't update attendance for this appointment. Please try again."
      );
    }
  };

  const handleCancel = async (reason: string) => {
    await statusMutation.mutateAsync({
      appointmentId,
      status: "cancelled",
      reason,
    });
    toast.success("Appointment cancelled.");
    setCancelOpen(false);
    void refreshAppointmentData(appointmentId);
  };

  const handlePrescriptionIssued = (
    issued: Prescription,
    updated?: Appointment
  ) => {
    if (updated) {
      queryClient.setQueryData<AppointmentDetailResponse>(
        detailKey,
        (previous) => (previous ? { ...previous, appointment: updated } : previous)
      );
    } else {
      queryClient.setQueryData<AppointmentDetailResponse>(
        detailKey,
        (previous) =>
          previous
            ? {
                ...previous,
                appointment: { ...previous.appointment, prescription: issued },
              }
            : previous
      );
    }
    void refreshAppointmentData(appointmentId);
  };

  const medications = Array.isArray(prescription?.medications)
    ? prescription?.medications ?? []
    : [];
  const advice = prescription?.advice?.trim();
  const notes = prescription?.notes?.trim();

  const pendingDetail = detailQuery.isPending;
  const showDetailError = detailQuery.isError && !detailQuery.data;

  return (
    <>
      <Sheet
        open
        onOpenChange={(open) => {
          if (!open && !busy) onClose();
        }}
      >
        <SheetContent className="w-[min(35rem,95vw)]">
          <SheetHeader className="bg-primary/[0.035]">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
              <ClipboardList className="size-3.5" aria-hidden="true" />
              Patient record
            </span>
            <SheetTitle className="truncate">{patientName}</SheetTitle>
            <SheetDescription className="text-xs">
              {formatDateValue(appointment.date, "EEEE, d MMM yyyy")} ·{" "}
              {formatTime(appointment.startTime)} – {formatTime(appointment.endTime)}
            </SheetDescription>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <AppointmentStatusBadge status={appointment.status} />
              <ModeBadge mode={appointment.mode} />
              <AttendanceBadge attendance={attendance} />
              <PaymentStatusBadge status={paymentStatus} />
            </div>
          </SheetHeader>

          {pendingDetail ? (
            <div
              className="flex-1 overflow-y-auto p-5 sm:p-6"
              aria-busy="true"
              aria-label="Loading patient record"
            >
              <RecordSkeleton />
            </div>
          ) : showDetailError ? (
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              <ErrorState
                compact
                title="We couldn't load this patient record"
                message="The full appointment details are temporarily unavailable. Please check your connection and try again."
                onRetry={() => void detailQuery.refetch()}
                retrying={detailQuery.isFetching}
              />
            </div>
          ) : (
            <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
              {/* Patient & contact */}
              <RecordSection title="Patient & contact" icon={Phone}>
                <div className="flex items-start gap-3">
                  <UserAvatar
                    src={patient?.image}
                    name={patientName}
                    className="size-12"
                    textClassName="text-sm"
                    sizes="96px"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-foreground">
                      {patientName}
                    </p>
                    <div className="mt-1.5 space-y-1.5 text-xs text-muted-foreground">
                      {patient?.phone ? (
                        <a
                          href={`tel:${patient.phone}`}
                          className="flex w-fit items-center gap-2 rounded-sm font-medium text-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
                        >
                          <Phone
                            className="size-3.5 text-primary"
                            aria-hidden="true"
                          />
                          {patient.phone}
                        </a>
                      ) : null}
                      {patient?.email ? (
                        <a
                          href={`mailto:${patient.email}`}
                          className="flex w-fit max-w-full items-center gap-2 rounded-sm font-medium text-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
                        >
                          <Mail
                            className="size-3.5 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span className="truncate">{patient.email}</span>
                        </a>
                      ) : null}
                      {!patient?.phone && !patient?.email ? (
                        <p>No phone number or email was shared.</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </RecordSection>

              {/* Consultation details */}
              <RecordSection title="Consultation details" icon={CalendarDays}>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5">
                  <DataCell label="Date">
                    {formatDateValue(appointment.date, "EEEE, d MMM yyyy")}
                  </DataCell>
                  <DataCell label="Time">
                    {formatTime(appointment.startTime)} –{" "}
                    {formatTime(appointment.endTime)}
                  </DataCell>
                  <DataCell label="Mode">
                    <ModeBadge mode={appointment.mode} />
                  </DataCell>
                  <DataCell label="Consultation fee">
                    <span className="tabular-nums">
                      {formatTaka(appointment.fee)}
                    </span>
                  </DataCell>
                  <DataCell label="Symptoms shared" className="col-span-2">
                    {symptoms ? (
                      <span className="block rounded-xl border border-border/70 bg-surface px-3.5 py-3 font-normal leading-relaxed text-muted-foreground">
                        {symptoms}
                      </span>
                    ) : (
                      <span className="font-normal text-muted-foreground">
                        No symptoms were shared when this appointment was booked.
                      </span>
                    )}
                  </DataCell>
                </dl>
              </RecordSection>

              {/* Workflow & attendance */}
              <RecordSection
                title="Workflow & attendance"
                icon={Stethoscope}
                description={
                  nextStep?.description ??
                  (appointment.status === "completed"
                    ? "This consultation is completed and the record is locked."
                    : "Cancelled appointments can no longer be modified.")
                }
              >
                {nextStep ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => void handleProgress(nextStep)}
                      disabled={busy}
                      aria-busy={
                        statusBusy &&
                        statusMutation.variables?.status === nextStep.status
                          ? true
                          : undefined
                      }
                    >
                      {statusBusy &&
                      statusMutation.variables?.status === nextStep.status ? (
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <nextStep.icon className="size-4" aria-hidden="true" />
                      )}
                      {statusBusy &&
                      statusMutation.variables?.status === nextStep.status
                        ? nextStep.busyLabel
                        : nextStep.label}
                    </Button>
                    {canCancel ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger/[0.06] hover:text-danger"
                        onClick={() => setCancelOpen(true)}
                        disabled={busy}
                      >
                        <Ban className="size-4" aria-hidden="true" />
                        Cancel appointment
                      </Button>
                    ) : null}
                  </div>
                ) : (
                  <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                    <Info
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {appointment.status === "completed"
                      ? "Completed consultations are kept as a permanent record and can't be edited online."
                      : "This appointment has been cancelled and can't be modified."}
                  </p>
                )}

                {appointment.status === "cancelled" ? (
                  <p className="mt-3 rounded-xl border border-rose-500/20 bg-rose-500/[0.04] px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      Cancellation reason:{" "}
                    </span>
                    {appointment.cancelReason?.trim() ||
                      "No reason was recorded."}
                  </p>
                ) : null}

                <div className="mt-4 border-t border-border/70 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Attendance
                    </p>
                    <AttendanceBadge attendance={attendance} />
                  </div>
                  {canMarkAttendance ? (
                    <>
                      <div
                        className="mt-2.5 flex flex-wrap items-center gap-2"
                        role="group"
                        aria-label="Mark patient attendance"
                      >
                        {ATTENDANCE_OPTIONS.filter(
                          (option) =>
                            option.value !== "unmarked" ||
                            attendance !== "unmarked"
                        ).map((option) => {
                          const active = attendance === option.value;
                          const optionBusy =
                            attendanceBusy &&
                            attendanceMutation.variables?.attendance ===
                              option.value;
                          const Icon = option.icon;
                          return (
                            <Button
                              key={option.value}
                              type="button"
                              size="sm"
                              variant="outline"
                              aria-pressed={active}
                              disabled={attendanceBusy || statusBusy}
                              onClick={() => void handleAttendance(option.value)}
                              className={cn(
                                active
                                  ? option.activeClassName
                                  : "text-muted-foreground hover:text-foreground",
                                active && "shadow-none"
                              )}
                            >
                              {optionBusy ? (
                                <Loader2
                                  className="size-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Icon className="size-3.5" aria-hidden="true" />
                              )}
                              {optionBusy ? option.busyLabel : option.label}
                            </Button>
                          );
                        })}
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                        Attendance is saved to this appointment immediately.
                      </p>
                    </>
                  ) : (
                    <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                      Attendance can&apos;t be marked because this appointment was
                      cancelled.
                    </p>
                  )}
                </div>
              </RecordSection>

              {/* Payment */}
              <RecordSection title="Payment & invoice" icon={Receipt}>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-surface px-3.5 py-3">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Amount
                    </p>
                    <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums tracking-tight text-foreground">
                      {formatTaka(appointment.payment?.amount ?? appointment.fee)}
                    </p>
                  </div>
                  <PaymentStatusBadge status={paymentStatus} />
                </div>

                <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3.5">
                  <DataCell label="Booking reference" className="col-span-2">
                    <span className="break-all font-mono text-[11px]">
                      {appointment.payment?.bookingRef || "—"}
                    </span>
                  </DataCell>
                  <DataCell label="Transaction ID" className="col-span-2">
                    <span className="break-all font-mono text-[11px]">
                      {appointment.payment?.transactionId ||
                        "No transaction recorded yet"}
                    </span>
                  </DataCell>
                  <DataCell label="Paid at">
                    {appointment.payment?.paidAt
                      ? formatDateValue(
                          appointment.payment.paidAt,
                          "d MMM yyyy, h:mm a"
                        )
                      : "Not paid yet"}
                  </DataCell>
                  <DataCell label="Gateway">SSLCommerz</DataCell>
                </dl>

                {paid ? (
                  <PdfDownloadButton
                    className="mt-4"
                    path={invoicePath(appointment._id)}
                    filename={invoiceFilename(appointment)}
                    label="Download invoice PDF"
                    successMessage="Invoice PDF downloaded."
                  />
                ) : (
                  <p className="mt-3.5 flex items-start gap-2 rounded-xl border border-border/70 bg-background/50 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
                    <Info
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {appointment.status === "cancelled"
                      ? "This appointment was cancelled, so no paid invoice is available."
                      : paymentStatus === "failed"
                        ? "The last payment attempt failed. The patient can retry checkout from their dashboard."
                        : "Payment hasn't been completed yet. It will be recorded here once SSLCommerz confirms the transaction."}
                  </p>
                )}
              </RecordSection>

              {/* Prescription */}
              <RecordSection
                title="Prescription"
                icon={FileText}
                description={
                  prescription
                    ? "This prescription is saved with the appointment and available to the patient as a PDF."
                    : canPrescribe
                      ? "Add medications, advice and notes. The patient can download the PDF as soon as it's issued."
                      : undefined
                }
              >
                {prescription ? (
                  <div className="space-y-3.5">
                    {medications.length > 0 ? (
                      <ul className="space-y-2.5">
                        {medications.map((medication, index) => (
                          <li
                            key={`${medication.name}-${index}`}
                            className="rounded-xl border border-border/70 bg-surface p-3.5"
                          >
                            <p className="text-sm font-bold text-foreground">
                              {medication.name}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                              {medication.dosage} · {medication.frequency} ·{" "}
                              {medication.duration}
                            </p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No medications are listed on this prescription.
                      </p>
                    )}

                    {advice ? (
                      <div className="rounded-xl border border-border/70 bg-surface px-3.5 py-3 text-xs leading-relaxed">
                        <p className="font-semibold text-foreground">Advice</p>
                        <p className="mt-1 whitespace-pre-line text-muted-foreground">
                          {advice}
                        </p>
                      </div>
                    ) : null}

                    {notes ? (
                      <div className="rounded-xl border border-border/70 bg-surface px-3.5 py-3 text-xs leading-relaxed">
                        <p className="font-semibold text-foreground">
                          Clinical notes
                        </p>
                        <p className="mt-1 whitespace-pre-line text-muted-foreground">
                          {notes}
                        </p>
                      </div>
                    ) : null}

                    <PdfDownloadButton
                      path={prescriptionPdfPath(appointment._id)}
                      filename={prescriptionFilename(appointment)}
                      label="Download prescription PDF"
                      successMessage="Prescription PDF downloaded."
                    />
                  </div>
                ) : canPrescribe ? (
                  <PrescriptionForm
                    appointmentId={appointment._id}
                    onIssued={handlePrescriptionIssued}
                  />
                ) : (
                  <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                    <Info
                      className="mt-0.5 size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    {appointment.status === "cancelled"
                      ? "Cancelled appointments can't receive a prescription."
                      : appointment.status === "pending"
                        ? "Confirm this appointment and start the consultation to issue a prescription."
                        : "Start the consultation to issue a prescription for this patient."}
                  </p>
                )}
              </RecordSection>

              {/* Patient history (only when the API provides it) */}
              {history ? (
                <RecordSection
                  title="Visit history"
                  icon={ClipboardList}
                  description={
                    history.length > 0
                      ? `${history.length} other consultation${
                          history.length === 1 ? "" : "s"
                        } on Vonmed.`
                      : undefined
                  }
                >
                  {history.length === 0 ? (
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      No other consultations with this patient yet.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {history.slice(0, 6).map((item) => (
                        <li
                          key={item._id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-surface px-3.5 py-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-foreground">
                              {formatDateValue(item.date, "d MMM yyyy")} ·{" "}
                              {formatTime(item.startTime)}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                              {item.doctor?.name ?? "Specialist"} ·{" "}
                              {item.doctor?.department?.name ?? "Consultation"}
                              {item.prescription ? " · Prescription issued" : ""}
                            </p>
                          </div>
                          <AppointmentStatusBadge
                            status={item.status}
                            className="shrink-0"
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                  {history.length > 6 ? (
                    <p className="mt-2.5 text-[11px] text-muted-foreground">
                      Showing the 6 most recent visits.
                    </p>
                  ) : null}
                </RecordSection>
              ) : null}
            </div>
          )}

          <SheetFooter className="flex-row items-center justify-between gap-3 sm:justify-between">
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Updates are saved to the appointment immediately.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={busy}
            >
              Close
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {cancelOpen ? (
        <CancelAppointmentDialog
          appointment={appointment}
          pending={statusBusy}
          onClose={() => {
            if (!statusBusy) setCancelOpen(false);
          }}
          onConfirm={handleCancel}
        />
      ) : null}
    </>
  );
}
