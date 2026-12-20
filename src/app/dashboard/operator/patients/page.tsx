"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  UserCheck,
  UserX,
  PlayCircle,
  CheckCircle2,
  XCircle,
  FileText,
  Download,
  Plus,
  Trash2,
  X,
  Loader2,
  History,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, downloadPdfBlob } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { VonmedLoaderPanel } from "@/components/brand/vonmed-loader";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { formatBdt, formatDateDisplay, formatMode, getStatusBadgeClasses } from "@/lib/utils";
import type {
  Appointment,
  PaginationMeta,
  PrescriptionMedication,
} from "@/types/vonmed";

function ConsultDrawerBody({
  activeApt,
  patientHistory,
  activeId,
}: {
  activeApt: Appointment;
  patientHistory: Appointment[];
  activeId: string;
}) {
  const queryClient = useQueryClient();

  const [medications, setMedications] = useState<PrescriptionMedication[]>(() =>
    activeApt.prescription?.medications.length
      ? activeApt.prescription.medications
      : [{ name: "", dosage: "", frequency: "", duration: "" }]
  );
  const [advice, setAdvice] = useState(() => activeApt.prescription?.advice || "");
  const [notes, setNotes] = useState(() => activeApt.prescription?.notes || "");
  const [downloadingRx, setDownloadingRx] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  const attendanceMutation = useMutation({
    mutationFn: (payload: { id: string; attendance: "present" | "absent" }) =>
      apiFetch<{ appointment: Appointment }>(
        `/appointments/${payload.id}/attendance`,
        {
          method: "PATCH",
          body: { attendance: payload.attendance },
        }
      ),
    onSuccess: () => {
      toast.success("Attendance updated.");
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["appointment", activeId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      status: "in-progress" | "completed" | "cancelled";
      cancelReason?: string;
    }) =>
      apiFetch<{ appointment: Appointment }>(
        `/appointments/${payload.id}/status`,
        {
          method: "PATCH",
          body: {
            status: payload.status,
            ...(payload.status === "cancelled" && payload.cancelReason?.trim()
              ? { cancelReason: payload.cancelReason.trim() }
              : {}),
          },
        }
      ),
    onSuccess: (_res, vars) => {
      toast.success(`Consultation marked ${vars.status}.`);
      if (vars.status === "cancelled") {
        setCancelOpen(false);
        setCancelReason("");
      }
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["appointment", activeId] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", "operator"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const prescriptionMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      medications: PrescriptionMedication[];
      advice?: string;
      notes?: string;
    }) =>
      apiFetch<{ appointment: Appointment }>(
        `/appointments/${payload.id}/prescription`,
        {
          method: "POST",
          body: {
            medications: payload.medications,
            advice: payload.advice || undefined,
            notes: payload.notes || undefined,
          },
        }
      ),
    onSuccess: () => {
      toast.success("Digital prescription issued and saved!");
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["appointment", activeId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const canStartConsult = activeApt.status === "confirmed";
  const canCompleteConsult = activeApt.status === "in-progress";
  const canCancelConsult = activeApt.status === "confirmed";
  const canRecordAttendance = ["confirmed", "in-progress", "completed"].includes(
    activeApt.status
  );
  const canIssuePrescription = ["in-progress", "completed"].includes(
    activeApt.status
  );
  const isMutating =
    attendanceMutation.isPending ||
    statusMutation.isPending ||
    prescriptionMutation.isPending;

  const handleSavePrescription = (e: React.FormEvent) => {
    e.preventDefault();
    const validMeds = medications.filter(
      (m) =>
        m.name.trim() &&
        m.dosage.trim() &&
        m.frequency.trim() &&
        m.duration.trim()
    );
    if (validMeds.length === 0) {
      toast.error("Please fill all fields for at least one medication.");
      return;
    }
    prescriptionMutation.mutate({
      id: activeApt._id,
      medications: validMeds,
      advice: advice.trim(),
      notes: notes.trim(),
    });
  };

  const handleDownloadRxPdf = async () => {
    setDownloadingRx(true);
    try {
      await downloadPdfBlob(
        `/appointments/${activeApt._id}/prescription.pdf`,
        `Vonmed-Prescription-${activeApt._id}.pdf`
      );
      toast.success("Prescription PDF downloaded.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Download failed.");
    } finally {
      setDownloadingRx(false);
    }
  };

  return (
    <div className="mt-5 space-y-6 pb-8">
      <div className="rounded-2xl border border-border bg-background p-4 text-sm space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted">
            {formatDateDisplay(activeApt.date)} • {activeApt.startTime} –{" "}
            {activeApt.endTime} ({formatMode(activeApt.mode)})
          </span>
          <Badge className={getStatusBadgeClasses(activeApt.status)}>
            {activeApt.status}
          </Badge>
        </div>
        <p className="text-xs text-muted">
          Contact: {activeApt.patient.phone || "N/A"} •{" "}
          {activeApt.patient.email || "N/A"}
        </p>
        {activeApt.cancelReason && (
          <p className="text-xs text-danger">
            Cancellation reason: {activeApt.cancelReason}
          </p>
        )}
        <div className="border-t border-border pt-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Reported Symptoms
          </p>
          <p className="mt-1 text-foreground">
            {activeApt.symptoms || "No symptoms noted at booking."}
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-background p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Attendance ({activeApt.attendance})
          </p>
          <div className="mt-2.5 flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={activeApt.attendance === "present" ? "default" : "outline"}
              disabled={!canRecordAttendance || isMutating}
              onClick={() =>
                attendanceMutation.mutate({
                  id: activeApt._id,
                  attendance: "present",
                })
              }
            >
              <UserCheck className="h-3.5 w-3.5" />
              Present
            </Button>
            <Button
              type="button"
              size="sm"
              variant={
                activeApt.attendance === "absent" ? "destructive" : "outline"
              }
              disabled={!canRecordAttendance || isMutating}
              onClick={() =>
                attendanceMutation.mutate({
                  id: activeApt._id,
                  attendance: "absent",
                })
              }
            >
              <UserX className="h-3.5 w-3.5" />
              Absent
            </Button>
          </div>
          {!canRecordAttendance && (
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              {activeApt.status === "pending"
                ? "Attendance can be recorded once the appointment is confirmed."
                : "Attendance cannot be changed for a cancelled consultation."}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-background p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Consultation Progression
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {canStartConsult && (
              <Button
                type="button"
                size="sm"
                disabled={isMutating}
                onClick={() =>
                  statusMutation.mutate({
                    id: activeApt._id,
                    status: "in-progress",
                  })
                }
              >
                <PlayCircle className="h-3.5 w-3.5" />
                Start Consult
              </Button>
            )}
            {canCompleteConsult && (
              <Button
                type="button"
                size="sm"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                disabled={isMutating}
                onClick={() =>
                  statusMutation.mutate({
                    id: activeApt._id,
                    status: "completed",
                  })
                }
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Completed
              </Button>
            )}
            {canCancelConsult && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="text-danger hover:bg-danger/5"
                disabled={isMutating}
                onClick={() => {
                  setCancelReason("");
                  setCancelOpen(true);
                }}
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancel
              </Button>
            )}
          </div>
          {activeApt.status === "pending" && (
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              This booking is awaiting payment confirmation. The consultation
              can start once it is confirmed.
            </p>
          )}
          {activeApt.status === "in-progress" && (
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              Finish the consultation with Mark Completed. Cancellation is only
              available before a consultation starts.
            </p>
          )}
          {activeApt.status === "completed" && (
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              This consultation is completed and locked.
            </p>
          )}
          {activeApt.status === "cancelled" && (
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              This appointment has been cancelled and cannot be modified.
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-background p-4">
        <h3 className="font-display flex items-center gap-2 text-sm font-semibold text-foreground">
          <History className="h-4 w-4 text-primary" />
          Patient Visit History
        </h3>
        {patientHistory.length === 0 ? (
          <p className="mt-2 text-xs text-muted">
            No prior consultations on Vonmed for this patient.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {patientHistory.map((h) => (
              <div
                key={h._id}
                className="rounded-xl border border-border bg-surface p-3 text-xs"
              >
                <div className="flex justify-between font-semibold">
                  <span>
                    {formatDateDisplay(h.date, "dd MMM yyyy")} • {h.doctor.name}
                  </span>
                  <span className="capitalize text-muted">{h.status}</span>
                </div>
                {h.symptoms && (
                  <p className="mt-1 text-muted">Symptoms: {h.symptoms}</p>
                )}
                {h.prescription && (
                  <p className="mt-1 text-primary">
                    Rx:{" "}
                    {h.prescription.medications
                      .map((m) => `${m.name} (${m.dosage})`)
                      .join(", ")}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {!canIssuePrescription ? (
        <div className="rounded-2xl border border-border bg-background p-5">
          <h3 className="font-display flex items-center gap-2 text-base font-semibold text-foreground">
            <FileText className="h-4 w-4 text-primary" />
            Digital Prescription Builder
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            {activeApt.status === "cancelled"
              ? "Prescriptions cannot be issued for a cancelled consultation."
              : "Prescriptions can be issued once the consultation is in progress or completed."}
          </p>
        </div>
      ) : (
      <form
        onSubmit={handleSavePrescription}
        className="space-y-4 rounded-2xl border border-primary/20 bg-elevated/30 p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display flex items-center gap-2 text-base font-semibold text-foreground">
            <FileText className="h-4 w-4 text-primary" />
            Digital Prescription Builder
          </h3>
          {activeApt.prescription && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={downloadingRx}
              onClick={handleDownloadRxPdf}
            >
              <Download className="h-3.5 w-3.5" />
              Download Rx PDF
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {medications.map((med, idx) => (
            <div
              key={idx}
              className="grid gap-2 rounded-xl border border-border bg-surface p-3 sm:grid-cols-12"
            >
              <div className="sm:col-span-4">
                <Label className="text-[11px] text-muted">Medicine</Label>
                <Input
                  value={med.name}
                  onChange={(e) => {
                    const copy = [...medications];
                    copy[idx] = { ...copy[idx], name: e.target.value };
                    setMedications(copy);
                  }}
                  placeholder="Tab. Amlodipine"
                  maxLength={120}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <Label className="text-[11px] text-muted">Dosage</Label>
                <Input
                  value={med.dosage}
                  onChange={(e) => {
                    const copy = [...medications];
                    copy[idx] = { ...copy[idx], dosage: e.target.value };
                    setMedications(copy);
                  }}
                  placeholder="5mg"
                  maxLength={120}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div className="sm:col-span-3">
                <Label className="text-[11px] text-muted">Frequency</Label>
                <Input
                  value={med.frequency}
                  onChange={(e) => {
                    const copy = [...medications];
                    copy[idx] = { ...copy[idx], frequency: e.target.value };
                    setMedications(copy);
                  }}
                  placeholder="1+0+0 after meal"
                  maxLength={120}
                  className="mt-1 h-9 text-xs"
                />
              </div>
              <div className="flex items-end gap-1.5 sm:col-span-3">
                <div className="flex-1">
                  <Label className="text-[11px] text-muted">Duration</Label>
                  <Input
                    value={med.duration}
                    onChange={(e) => {
                      const copy = [...medications];
                      copy[idx] = { ...copy[idx], duration: e.target.value };
                      setMedications(copy);
                    }}
                    placeholder="30 days"
                    maxLength={120}
                    className="mt-1 h-9 text-xs"
                  />
                </div>
                {medications.length > 1 && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Remove medication"
                    onClick={() =>
                      setMedications((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="h-9 w-9 text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={medications.length >= 10}
          onClick={() =>
            setMedications((prev) => [
              ...prev,
              { name: "", dosage: "", frequency: "", duration: "" },
            ])
          }
        >
          <Plus className="h-3.5 w-3.5" />
          Add Medication Row ({medications.length}/10)
        </Button>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="rx-advice" className="text-xs">
              Clinical Advice
            </Label>
            <Textarea
              id="rx-advice"
              rows={2}
              maxLength={600}
              value={advice}
              onChange={(e) => setAdvice(e.target.value)}
              placeholder="Dietary guidance, hydration, follow-up tests..."
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="rx-notes" className="text-xs">
              Consultation Notes
            </Label>
            <Textarea
              id="rx-notes"
              rows={2}
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Examination observations..."
              className="mt-1"
            />
          </div>
        </div>

        <Button type="submit" disabled={isMutating}>
          {prescriptionMutation.isPending && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}
          Issue & Save Digital Prescription
        </Button>
      </form>
      )}

      <AlertDialog
        open={cancelOpen}
        onOpenChange={(open) => {
          if (statusMutation.isPending) return;
          setCancelOpen(open);
          if (!open) setCancelReason("");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this consultation?</AlertDialogTitle>
            <AlertDialogDescription>
              The appointment will be marked cancelled and the time slot will
              be released. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div>
            <Label
              htmlFor="operator-cancel-reason"
              className="text-xs text-muted"
            >
              Reason for cancellation <span className="text-danger">*</span>
            </Label>
            <Textarea
              id="operator-cancel-reason"
              rows={3}
              maxLength={300}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Emergency schedule conflict; please rebook another slot."
              className="mt-1.5"
            />
            <p className="mt-1.5 text-[11px] text-muted">
              Shared with the patient in their appointment details.
            </p>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={statusMutation.isPending}>
              Keep Appointment
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={statusMutation.isPending || !cancelReason.trim()}
              className="bg-danger text-white hover:bg-danger/90"
              onClick={(event) => {
                event.preventDefault();
                if (!cancelReason.trim()) return;
                statusMutation.mutate({
                  id: activeApt._id,
                  status: "cancelled",
                  cancelReason,
                });
              }}
            >
              {statusMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Cancel Consultation
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function OperatorPatientsQueuePage() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);

  const queryParams = new URLSearchParams();
  if (statusFilter !== "all") queryParams.set("status", statusFilter);
  if (dateFilter) queryParams.set("date", dateFilter);
  queryParams.set("limit", "40");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["appointments", "operator", statusFilter, dateFilter],
    queryFn: () =>
      apiFetch<{ appointments: Appointment[]; meta: PaginationMeta }>(
        `/appointments/operator?${queryParams.toString()}`
      ),
  });

  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ["appointment", activeId],
    queryFn: () =>
      apiFetch<{ appointment: Appointment; patientHistory?: Appointment[] }>(
        `/appointments/${activeId}`
      ),
    enabled: Boolean(activeId),
  });

  const activeApt = detailData?.appointment;
  const patientHistory = detailData?.patientHistory ?? [];
  const queue = data?.appointments ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs value={statusFilter} onValueChange={setStatusFilter}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="confirmed">Confirmed</TabsTrigger>
            <TabsTrigger value="in-progress">In-Progress</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
            <TabsTrigger value="pending">Pending</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          <Input
            type="date"
            aria-label="Filter by appointment date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-44"
          />
          {dateFilter && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setDateFilter("")}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {isLoading ? (
        <VonmedLoaderPanel
          className="min-h-[320px]"
          label="Loading patient queue"
        />
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-muted">Unable to load patient queue.</p>
          <Button className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : queue.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="font-display text-base font-semibold text-foreground">
            No patients in this filter
          </p>
          <p className="mt-1 text-sm text-muted">
            Switch status tabs or clear the date filter to see scheduled visits.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="responsive-table w-full text-left text-sm">
              <thead className="border-b border-border bg-background/60 text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Patient</th>
                  <th className="px-4 py-3 font-semibold">Schedule</th>
                  <th className="px-4 py-3 font-semibold">Mode / Fee</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Attendance</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {queue.map((apt) => (
                  <tr
                    key={apt._id}
                    onClick={() => setActiveId(apt._id)}
                    className="cursor-pointer transition-colors hover:bg-elevated/35"
                  >
                    <td data-label="Patient" className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage
                            src={apt.patient.image}
                            alt={apt.patient.name}
                          />
                          <AvatarFallback>
                            {apt.patient.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-semibold text-foreground">
                            {apt.patient.name}
                          </p>
                          <p className="text-xs text-muted">
                            {apt.patient.phone || apt.patient.email || "Patient"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td data-label="Schedule" className="px-4 py-3 text-xs">
                      <p className="font-medium text-foreground">
                        {formatDateDisplay(apt.date, "dd MMM yyyy")}
                      </p>
                      <p className="text-muted">
                        {apt.startTime} – {apt.endTime}
                      </p>
                    </td>
                    <td data-label="Mode / Fee" className="px-4 py-3 text-xs">
                      <span className="capitalize font-medium">{formatMode(apt.mode)}</span>
                      <p className="text-muted">
                        {formatBdt(apt.fee)} • {apt.paymentStatus}
                      </p>
                    </td>
                    <td data-label="Status" className="px-4 py-3">
                      <Badge className={getStatusBadgeClasses(apt.status)}>
                        {apt.status}
                      </Badge>
                    </td>
                    <td data-label="Attendance" className="px-4 py-3">
                      <Badge variant="outline" className="capitalize">
                        {apt.attendance}
                      </Badge>
                    </td>
                    <td data-label="Action" className="px-4 py-3 text-right">
                      <Button size="sm" variant="outline">
                        Manage
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeId && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setActiveId(null)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-border bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                  Consultation Workbench
                </p>
                <h2 className="font-display text-xl font-bold text-foreground">
                  {activeApt?.patient.name || "Loading patient..."}
                </h2>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close patient drawer"
                onClick={() => setActiveId(null)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {detailLoading || !activeApt ? (
              <VonmedLoaderPanel
                className="mt-6 min-h-[260px]"
                label="Loading consultation details"
              />
            ) : (
              <ConsultDrawerBody
                key={activeApt._id}
                activeApt={activeApt}
                patientHistory={patientHistory}
                activeId={activeId}
              />
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
