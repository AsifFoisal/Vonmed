"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Clock,
  Edit3,
  Trash2,
  AlertCircle,
  Loader2,
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, ApiClientError } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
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
import { cn, formatBdt, formatDateDisplay, formatMode } from "@/lib/utils";
import type { Slot } from "@/types/vonmed";

function addDaysYmd(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function OperatorSchedulePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const daysStrip = useMemo(
    () => Array.from({ length: 7 }).map((_, i) => addDaysYmd(i)),
    []
  );
  const [selectedDate, setSelectedDate] = useState<string>("all");

  // Modal state for Create / Edit
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState<Slot | null>(null);
  const [date, setDate] = useState(addDaysYmd(1));
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("10:30");
  const [fee, setFee] = useState(String(user?.doctorProfile?.fee ?? 1500));
  const [mode, setMode] = useState<"in-person" | "online">("online");
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Slot | null>(null);

  const fromDate = daysStrip[0];
  const toDate = addDaysYmd(14);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["slots", "mine", fromDate, toDate],
    queryFn: () =>
      apiFetch<{ slots: Slot[] }>(
        `/slots/mine?from=${fromDate}&to=${toDate}`
      ),
  });

  const openCreateModal = () => {
    setEditingSlot(null);
    setDate(selectedDate !== "all" ? selectedDate : addDaysYmd(1));
    setStartTime("10:00");
    setEndTime("10:30");
    setFee(String(user?.doctorProfile?.fee ?? 1500));
    setMode("online");
    setFormError(null);
    setDialogOpen(true);
  };

  const openEditModal = (slot: Slot) => {
    setEditingSlot(slot);
    setDate(slot.date);
    setStartTime(slot.startTime);
    setEndTime(slot.endTime);
    setFee(String(slot.fee));
    setMode(slot.mode);
    setFormError(null);
    setDialogOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: async (payload: {
      date: string;
      startTime: string;
      endTime: string;
      fee: number;
      mode: "in-person" | "online";
    }) => {
      if (editingSlot) {
        return apiFetch<{ slot: Slot }>(`/slots/${editingSlot._id}`, {
          method: "PATCH",
          body: payload,
        });
      }
      return apiFetch<{ slot: Slot }>("/slots", {
        method: "POST",
        body: payload,
      });
    },
    onSuccess: () => {
      toast.success(
        editingSlot ? "Consultation slot updated." : "New slot published!"
      );
      setDialogOpen(false);
      setFormError(null);
      void queryClient.invalidateQueries({ queryKey: ["slots"] });
    },
    onError: (err) => {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Could not save consultation slot.";
      setFormError(msg);
      toast.error(msg);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (slotId: string) =>
      apiFetch(`/slots/${slotId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Slot removed.");
      setDeleteTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["slots"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleSubmitSlot = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (date < daysStrip[0]) {
      setFormError("Slot date cannot be in the past.");
      return;
    }
    if (endTime <= startTime) {
      setFormError("End time must be after start time.");
      return;
    }
    const feeNum = Number(fee);
    if (!feeNum || feeNum <= 0) {
      setFormError("Consultation fee must be greater than 0.");
      return;
    }

    saveMutation.mutate({
      date,
      startTime,
      endTime,
      fee: feeNum,
      mode,
    });
  };

  const allSlots = data?.slots ?? [];
  const filteredSlots =
    selectedDate === "all"
      ? allSlots
      : allSlots.filter((s) => s.date === selectedDate);

  const verificationStatus = user?.doctorProfile?.verificationStatus;

  return (
    <div className="space-y-6">
      {verificationStatus && verificationStatus !== "approved" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm">
          <div className="flex items-start gap-2.5 text-foreground">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <span>
              Your profile is under admin review; it will appear in public
              search after approval.
            </span>
          </div>
          <Button size="sm" variant="outline" asChild>
            <Link href="/profile">Update Credentials</Link>
          </Button>
        </div>
      )}

      {/* Header + Create Button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">
            Consultation Schedule
          </h2>
          <p className="text-xs text-muted">
            Publish open time windows for the next 14 days.
          </p>
        </div>
        <Button type="button" onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Create Slot
        </Button>
      </div>

      {/* 7-day Date Strip */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedDate("all")}
          className={cn(
            "cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors",
            selectedDate === "all"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-surface text-muted hover:text-foreground"
          )}
        >
          All Upcoming ({allSlots.length})
        </button>
        {daysStrip.map((d) => {
          const count = allSlots.filter((s) => s.date === d).length;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDate(d)}
              className={cn(
                "cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors",
                selectedDate === d
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-surface text-muted hover:text-foreground"
              )}
            >
              {formatDateDisplay(d, "EEE dd MMM")} ({count})
            </button>
          );
        })}
      </div>

      {/* Slots List */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-muted">Unable to load slots.</p>
          <Button className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : filteredSlots.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="font-display text-base font-semibold text-foreground">
            No consultation slots for this selection
          </p>
          <p className="mt-1 text-sm text-muted">
            Click &ldquo;Create Slot&rdquo; to publish open appointment windows.
          </p>
          <Button className="mt-4" onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Create Slot
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredSlots.map((slot) => (
            <div
              key={slot._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center"
            >
              <div className="flex flex-wrap items-center gap-4">
                <div className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground">
                  {formatDateDisplay(slot.date, "EEE, dd MMM yyyy")}
                </div>
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Clock className="h-4 w-4 text-primary" />
                  {slot.startTime} – {slot.endTime}
                </div>
                <Badge variant="secondary" className="uppercase">
                  {formatMode(slot.mode)}
                </Badge>
                <span className="font-display text-sm font-bold text-primary">
                  {formatBdt(slot.fee)}
                </span>
                <Badge
                  variant={
                    slot.status === "open"
                      ? "success"
                      : slot.status === "booked"
                      ? "info"
                      : "outline"
                  }
                  className="capitalize"
                >
                  {slot.status}
                </Badge>
              </div>

              <div className="flex items-center gap-2">
                {slot.status === "open" ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openEditModal(slot)}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="text-danger hover:bg-danger/5"
                      onClick={() => setDeleteTarget(slot)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </>
                ) : (
                  <span className="text-xs font-medium text-muted">
                    Booked — cannot modify
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Slot Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingSlot ? "Edit Consultation Slot" : "Create Consultation Slot"}
            </DialogTitle>
            <DialogDescription>
              Set the date, time window, fee, and consultation mode.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitSlot} className="space-y-4">
            <div className="flex items-start gap-2 rounded-xl border border-primary/20 bg-elevated/40 p-3 text-xs text-primary-deep dark:text-primary">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Doctor, clinic and identity are applied automatically from your
                account.
              </span>
            </div>

            <div>
              <Label htmlFor="slot-date">Date</Label>
              <Input
                id="slot-date"
                type="date"
                min={daysStrip[0]}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1.5"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="slot-start">Start Time</Label>
                <Input
                  id="slot-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="mt-1.5"
                  required
                />
              </div>
              <div>
                <Label htmlFor="slot-end">End Time</Label>
                <Input
                  id="slot-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="mt-1.5"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="slot-fee">Fee (BDT ৳)</Label>
                <Input
                  id="slot-fee"
                  type="number"
                  min={100}
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="mt-1.5"
                  required
                />
              </div>
              <div>
                <Label>Mode</Label>
                <Select
                  value={mode}
                  onValueChange={(v) => setMode(v as "in-person" | "online")}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="online">Online Video</SelectItem>
                    <SelectItem value="in-person">In-Person Clinic</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {formError && (
              <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {editingSlot ? "Save Changes" : "Publish Slot"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Slot AlertDialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete open slot?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the{" "}
              {deleteTarget
                ? `${deleteTarget.date} (${deleteTarget.startTime}–${deleteTarget.endTime})`
                : ""}{" "}
              slot from public booking.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Slot</AlertDialogCancel>
            <AlertDialogAction
              className="bg-danger hover:bg-danger/90"
              onClick={() =>
                deleteTarget && deleteMutation.mutate(deleteTarget._id)
              }
            >
              Delete Slot
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
