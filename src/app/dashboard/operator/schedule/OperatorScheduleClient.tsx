"use client";

import * as React from "react";
import Link from "next/link";
import { startOfWeek } from "date-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Info,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { ModeBadge } from "@/components/common/status-badges";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
import { OperatorVerificationBanner } from "@/components/dashboard/verification-banner";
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
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import { SLOT_MODE_LABEL } from "@/lib/constants";
import { toastApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import {
  addDaysISO,
  cn,
  formatDateValue,
  formatNumber,
  formatShortDay,
  formatTaka,
  formatTime,
  parseDateSafe,
  timeToMinutes,
  toISODate,
  todayISO,
} from "@/lib/utils";
import type {
  Slot,
  SlotPayload,
  SlotResponse,
  SlotStatus,
  SlotsResponse,
} from "@/types/api";
import {
  SlotFormDialog,
  defaultSlotDate,
  normalizeSlotDateKey,
} from "./SlotFormDialog";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

const SLOT_STATUS_LABEL: Record<SlotStatus, string> = {
  open: "Open",
  booked: "Booked",
  closed: "Closed",
};

const SLOT_STATUS_STYLES: Record<SlotStatus, string> = {
  open: "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  booked: "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  closed: "border-border bg-muted text-muted-foreground",
};

function SlotStatusBadge({ status }: { status: SlotStatus }) {
  const key = (status in SLOT_STATUS_STYLES ? status : "open") as SlotStatus;
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-5",
        SLOT_STATUS_STYLES[key]
      )}
    >
      {SLOT_STATUS_LABEL[key] ?? status}
    </span>
  );
}

function currentWeekStartISO(): string {
  return toISODate(startOfWeek(new Date(), { weekStartsOn: 0 }));
}

type ScheduleDialogState =
  | { mode: "create"; date: string }
  | { mode: "edit"; slot: Slot };

/* -------------------------------------------------------------------------- */
/* Skeleton                                                                    */
/* -------------------------------------------------------------------------- */

function PlannerSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, dayIndex) => (
        <div
          key={dayIndex}
          className="rounded-2xl border border-border/80 bg-background/40 p-4 sm:p-5"
        >
          <div className="mb-4 flex items-center gap-3">
            <Skeleton className="size-12 shrink-0 rounded-xl" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-44 max-w-full" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
          <div className="space-y-2.5">
            {Array.from({ length: dayIndex === 1 ? 2 : 1 }).map((_, slotIndex) => (
              <div
                key={slotIndex}
                className="flex flex-col gap-3 rounded-xl border border-border/70 bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="size-10 shrink-0 rounded-xl" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-48 max-w-full" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-20 rounded-lg" />
                  <Skeleton className="h-9 w-24 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slot row                                                                    */
/* -------------------------------------------------------------------------- */

function SlotRow({
  slot,
  onEdit,
  onDelete,
}: {
  slot: Slot;
  onEdit: (slot: Slot) => void;
  onDelete: (slot: Slot) => void;
}) {
  const editable = slot.status === "open";
  const ModeIcon = slot.mode === "online" ? Video : Building2;
  const lockedLabel =
    slot.status === "booked" ? "Booked — cannot modify" : "Closed — cannot modify";
  const lockedTitle =
    slot.status === "booked"
      ? "This slot has been booked by a patient and can't be edited or removed."
      : "This slot is closed and can't be edited or removed.";

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-border/80 bg-surface p-3.5 transition-colors hover:border-primary/25 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span
          className={cn(
            "inline-flex size-10 shrink-0 items-center justify-center rounded-xl",
            slot.mode === "online"
              ? "bg-teal-500/10 text-teal-700 dark:text-teal-300"
              : "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300"
          )}
          aria-hidden="true"
        >
          <ModeIcon className="size-[18px]" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold tabular-nums tracking-tight text-foreground">
            {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <ModeBadge mode={slot.mode} />
            <SlotStatusBadge status={slot.status} />
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
              <Banknote className="size-3.5 text-primary" aria-hidden="true" />
              {formatTaka(slot.fee)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
        {editable ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEdit(slot)}
              aria-label={`Edit slot from ${formatTime(slot.startTime)} to ${formatTime(slot.endTime)}`}
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger/[0.06] hover:text-danger"
              onClick={() => onDelete(slot)}
              aria-label={`Remove slot from ${formatTime(slot.startTime)} to ${formatTime(slot.endTime)}`}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Remove
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled
            title={lockedTitle}
          >
            {lockedLabel}
          </Button>
        )}
      </div>
    </li>
  );
}

/* -------------------------------------------------------------------------- */
/* Day section                                                                 */
/* -------------------------------------------------------------------------- */

function DaySection({
  date,
  slots,
  isToday,
  canAdd,
  onAdd,
  onEdit,
  onDelete,
}: {
  date: string;
  slots: Slot[];
  isToday: boolean;
  canAdd: boolean;
  onAdd: (date: string) => void;
  onEdit: (slot: Slot) => void;
  onDelete: (slot: Slot) => void;
}) {
  const parts = formatShortDay(date);
  const headingId = `schedule-day-${date}`;

  return (
    <section
      aria-labelledby={headingId}
      className={cn(
        "rounded-2xl border p-4 sm:p-5",
        isToday
          ? "border-primary/30 bg-primary/[0.035]"
          : "border-border/80 bg-background/40"
      )}
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border",
              isToday
                ? "border-primary bg-primary text-primary-foreground"
                : "border-primary/15 bg-primary/[0.07] text-primary"
            )}
            aria-hidden="true"
          >
            <span className="text-[9px] font-bold uppercase tracking-[0.12em]">
              {parts.weekday}
            </span>
            <span className="font-display text-lg font-extrabold leading-none">
              {parts.day}
            </span>
          </span>
          <div className="min-w-0">
            <h3
              id={headingId}
              className="truncate font-display text-base font-bold tracking-tight text-foreground"
            >
              {formatDateValue(date, "EEEE, d MMMM yyyy")}
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {isToday ? "Today · " : ""}
              {slots.length} slot{slots.length === 1 ? "" : "s"} published
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onAdd(date)}
          disabled={!canAdd}
          title={canAdd ? `Add a slot on ${formatDateValue(date, "d MMM yyyy")}` : "Past dates can't be scheduled."}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Add slot
        </Button>
      </div>

      <ul className="space-y-2.5">
        {slots.map((slot) => (
          <SlotRow
            key={slot._id}
            slot={slot}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </ul>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

export function OperatorScheduleClient() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [weekStart, setWeekStart] = React.useState<string>(() =>
    currentWeekStartISO()
  );
  const [dialogState, setDialogState] =
    React.useState<ScheduleDialogState | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Slot | null>(null);

  const today = todayISO();
  const from = weekStart;
  const to = addDaysISO(weekStart, 6);

  const slotsQuery = useQuery({
    queryKey: queryKeys.operatorSlots(from, to),
    queryFn: () =>
      apiFetch<SlotsResponse>(
        `/slots/mine?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
      ),
  });

  const slots = React.useMemo<Slot[]>(
    () => (Array.isArray(slotsQuery.data?.slots) ? slotsQuery.data.slots : []),
    [slotsQuery.data]
  );

  const summary = React.useMemo(() => {
    let open = 0;
    let booked = 0;
    let closed = 0;
    for (const slot of slots) {
      if (slot.status === "booked") booked += 1;
      else if (slot.status === "closed") closed += 1;
      else open += 1;
    }
    return { total: slots.length, open, booked, closed };
  }, [slots]);

  const groupedDays = React.useMemo(() => {
    const map = new Map<string, Slot[]>();
    for (const slot of slots) {
      const key = normalizeSlotDateKey(slot.date);
      const list = map.get(key);
      if (list) list.push(slot);
      else map.set(key, [slot]);
    }
    return Array.from(map.entries())
      .sort(([firstDate], [secondDate]) => firstDate.localeCompare(secondDate))
      .map(([date, items]) => ({
        date,
        items: [...items].sort(
          (first, second) =>
            (timeToMinutes(first.startTime) ?? 0) -
            (timeToMinutes(second.startTime) ?? 0)
        ),
      }));
  }, [slots]);

  const profileFee = Number(user?.doctorProfile?.fee);
  const defaultFee =
    Number.isFinite(profileFee) && profileFee >= 100 ? profileFee : 800;

  const createMutation = useMutation({
    mutationFn: (payload: SlotPayload) =>
      apiFetch<SlotResponse>("/slots", { method: "POST", body: payload }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SlotPayload }) =>
      apiFetch<SlotResponse>(`/slots/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<unknown>(`/slots/${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
  });

  const saving = createMutation.isPending || updateMutation.isPending;

  const shiftWeek = (days: number) => {
    setWeekStart((previous) => addDaysISO(previous, days));
  };

  const goToCurrentWeek = () => {
    setWeekStart(currentWeekStartISO());
    slotsQuery.refetch().catch(() => {
      // The query layer surfaces any failure through its error state.
    });
  };

  const openCreateDialog = (preferredDate?: string) => {
    setDialogState({
      mode: "create",
      date: defaultSlotDate(weekStart, preferredDate),
    });
  };

  const handleSaveSlot = async (payload: SlotPayload) => {
    if (!dialogState) return;
    if (dialogState.mode === "edit") {
      await updateMutation.mutateAsync({
        id: dialogState.slot._id,
        payload,
      });
      toast.success("Slot updated.");
    } else {
      await createMutation.mutateAsync(payload);
      toast.success("Slot published to your schedule.");
    }
    const targetDate = parseDateSafe(payload.date);
    if (targetDate) {
      setWeekStart(toISODate(startOfWeek(targetDate, { weekStartsOn: 0 })));
    }
    void queryClient.invalidateQueries({ queryKey: ["slots"] });
    setDialogState(null);
  };

  const handleDeleteSlot = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget._id);
      toast.success("Slot removed from your schedule.");
      void queryClient.invalidateQueries({ queryKey: ["slots"] });
    } catch (error) {
      toastApiError(
        error,
        "We couldn't remove this slot. It may already be booked — refresh and try again."
      );
      void queryClient.invalidateQueries({ queryKey: ["slots"] });
    } finally {
      setDeleteTarget(null);
    }
  };

  const isLoading = slotsQuery.isPending;
  const isError = slotsQuery.isError;
  const rangeLabel = `${formatDateValue(from, "d MMM")} – ${formatDateValue(
    to,
    "d MMM yyyy"
  )}`;

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Schedule"
        title="My Schedule"
        icon={CalendarClock}
        description="Publish bookable consultation slots, adjust fees and modes, and keep your week organised. Booked slots lock automatically so patients never lose a confirmed time."
        actions={
          <Button type="button" onClick={() => openCreateDialog()}>
            <Plus aria-hidden="true" />
            Add slot
          </Button>
        }
      />

      <OperatorVerificationBanner className="mb-6" />

      {isError ? (
        <ErrorState
          title="We couldn't load your schedule"
          message="Your published slots are temporarily unavailable. Please check your connection and try again."
          onRetry={() => void slotsQuery.refetch()}
          retrying={slotsQuery.isFetching}
        />
      ) : (
        <>
          {/* Summary */}
          <section aria-label="Schedule summary" className="mb-6">
            <div className="grid auto-rows-fr gap-4 sm:grid-cols-3">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <StatCardSkeleton key={index} />
                ))
              ) : (
                <>
                  <StatCard
                    label="Slots this week"
                    value={formatNumber(summary.total)}
                    hint={`${formatNumber(groupedDays.length)} day${
                      groupedDays.length === 1 ? "" : "s"
                    } with published slots`}
                    icon={CalendarDays}
                    tone="primary"
                  />
                  <StatCard
                    label="Open for booking"
                    value={formatNumber(summary.open)}
                    hint="Patients can book these times right now"
                    icon={CheckCircle2}
                    tone="success"
                  />
                  <StatCard
                    label="Booked"
                    value={formatNumber(summary.booked)}
                    hint={
                      summary.closed > 0
                        ? `Plus ${formatNumber(summary.closed)} closed slot${
                            summary.closed === 1 ? "" : "s"
                          }`
                        : "Locked — booked slots can't be modified"
                    }
                    icon={Clock}
                    tone="info"
                  />
                </>
              )}
            </div>
          </section>

          {/* Week planner */}
          <section
            aria-labelledby="week-planner-heading"
            className="rounded-card border border-border bg-surface shadow-card"
          >
            <div className="flex flex-col gap-3 border-b border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
              <div className="min-w-0">
                <h2
                  id="week-planner-heading"
                  className="font-display text-lg font-bold tracking-tight text-foreground"
                >
                  Week planner
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground" aria-live="polite">
                  {rangeLabel}
                  {!isLoading && !isError
                    ? ` · ${formatNumber(summary.total)} slot${
                        summary.total === 1 ? "" : "s"
                      }`
                    : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => shiftWeek(-7)}
                  aria-label="Previous week"
                  title="Previous week"
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={goToCurrentWeek}
                >
                  This week
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => shiftWeek(7)}
                  aria-label="Next week"
                  title="Next week"
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
              </div>
            </div>

            <div className="p-4 sm:p-6">
              {isLoading ? (
                <PlannerSkeleton />
              ) : slots.length === 0 ? (
                <EmptyState
                  icon={CalendarClock}
                  title="No slots published this week"
                  description="Add consultation slots so patients can book in-person or online visits. You can publish as many slots per day as your schedule allows."
                  action={
                    <Button type="button" onClick={() => openCreateDialog()}>
                      <Plus aria-hidden="true" />
                      Add a slot
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-4">
                  {groupedDays.map((group) => (
                    <DaySection
                      key={group.date}
                      date={group.date}
                      slots={group.items}
                      isToday={group.date === today}
                      canAdd={group.date >= today}
                      onAdd={(date) => openCreateDialog(date)}
                      onEdit={(slot) => setDialogState({ mode: "edit", slot })}
                      onDelete={setDeleteTarget}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          <p className="mt-6 flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              Slot times are stored in Bangladesh local time (GMT+6). Slots that
              patients have already booked show{" "}
              <span className="font-semibold text-foreground">
                “Booked — cannot modify”
              </span>{" "}
              and can&apos;t be edited or removed. You can update your default
              consultation fee from{" "}
              <Link
                href="/profile?tab=credentials"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Profile &amp; credentials
              </Link>
              .
            </span>
          </p>
        </>
      )}

      {/* Create / edit dialog */}
      {dialogState ? (
        <SlotFormDialog
          key={
            dialogState.mode === "edit"
              ? `edit-${dialogState.slot._id}`
              : `create-${dialogState.date}`
          }
          mode={dialogState.mode}
          initialDate={
            dialogState.mode === "create"
              ? dialogState.date
              : normalizeSlotDateKey(dialogState.slot.date)
          }
          slot={dialogState.mode === "edit" ? dialogState.slot : undefined}
          defaultFee={defaultFee}
          pending={saving}
          onClose={() => {
            if (!saving) setDialogState(null);
          }}
          onSubmit={handleSaveSlot}
        />
      ) : null}

      {/* Delete confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <span className="mb-1 inline-flex size-11 items-center justify-center rounded-2xl bg-danger/10 text-danger">
              <Trash2 className="size-5" aria-hidden="true" />
            </span>
            <AlertDialogTitle>Remove this slot?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget ? (
                <>
                  {formatDateValue(deleteTarget.date, "EEEE, d MMM yyyy")} ·{" "}
                  {formatTime(deleteTarget.startTime)} –{" "}
                  {formatTime(deleteTarget.endTime)} ·{" "}
                  {SLOT_MODE_LABEL[deleteTarget.mode] ?? deleteTarget.mode} ·{" "}
                  {formatTaka(deleteTarget.fee)}. Patients will no longer be able
                  to book this time and this can&apos;t be undone.
                </>
              ) : (
                "Patients will no longer be able to book this time."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Keep slot
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleDeleteSlot();
              }}
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Removing…
                </>
              ) : (
                <>
                  <Trash2 className="size-4" aria-hidden="true" />
                  Remove slot
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
