"use client";

import * as React from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  Building2,
  Info,
  Loader2,
  Video,
} from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ApiError } from "@/lib/api";
import { SLOT_MODE_LABEL } from "@/lib/constants";
import { getErrorMessage } from "@/lib/errors";
import {
  addDaysISO,
  cn,
  formatDateValue,
  formatTime,
  parseDateSafe,
  timeToMinutes,
  todayISO,
} from "@/lib/utils";
import type { Slot, SlotMode, SlotPayload } from "@/types/api";

const SLOT_FORM_ID = "slot-form";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^\d{2}:\d{2}$/;

const DURATION_PRESETS = [15, 30, 45, 60] as const;
const MIN_SLOT_MINUTES = 10;
const MAX_SLOT_MINUTES = 8 * 60;
const MIN_FEE = 100;
const MAX_FEE = 100_000;

const slotSchema = z
  .object({
    date: z.string().regex(DATE_PATTERN, "Choose a consultation date."),
    startTime: z.string().regex(TIME_PATTERN, "Choose a start time."),
    endTime: z.string().regex(TIME_PATTERN, "Choose an end time."),
    fee: z
      .number({ error: "Enter the consultation fee in BDT." })
      .min(MIN_FEE, `Consultation fee must be at least ৳${MIN_FEE}.`)
      .max(MAX_FEE, `Consultation fee can't exceed ৳${MAX_FEE.toLocaleString("en-US")}.`),
    mode: z.enum(["in-person", "online"], {
      error: "Choose how this consultation takes place.",
    }),
  })
  .superRefine((values, ctx) => {
    if (DATE_PATTERN.test(values.date)) {
      const today = todayISO();
      if (values.date < today) {
        ctx.addIssue({
          code: "custom",
          path: ["date"],
          message: "Choose today or a future date.",
        });
      }
    }

    const start = timeToMinutes(values.startTime);
    const end = timeToMinutes(values.endTime);
    if (start === null || end === null) return;

    if (end <= start) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "End time must be after the start time.",
      });
      return;
    }
    const duration = end - start;
    if (duration < MIN_SLOT_MINUTES) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: `Slots must be at least ${MIN_SLOT_MINUTES} minutes long.`,
      });
    } else if (duration > MAX_SLOT_MINUTES) {
      ctx.addIssue({
        code: "custom",
        path: ["endTime"],
        message: "Keep a single slot under 8 hours — split longer sessions.",
      });
    }
  });

type SlotFormValues = z.infer<typeof slotSchema>;

type FieldName = keyof SlotFormValues;
const FIELD_NAMES: readonly FieldName[] = [
  "date",
  "startTime",
  "endTime",
  "fee",
  "mode",
];

function isFieldName(value: string): value is FieldName {
  return (FIELD_NAMES as readonly string[]).includes(value);
}

function addMinutesToTime(time: string, minutes: number): string {
  const base = timeToMinutes(time);
  if (base === null) return time;
  const next = Math.min(base + minutes, 23 * 60 + 59);
  const hours = Math.floor(next / 60);
  const mins = next % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function normalizeSlotDateKey(value: string): string {
  if (DATE_PATTERN.test(value.slice(0, 10))) return value.slice(0, 10);
  const parsed = parseDateSafe(value);
  if (!parsed) return value;
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface SlotFormDialogProps {
  mode: "create" | "edit";
  /** Prefilled date for a new slot (`YYYY-MM-DD`). */
  initialDate: string;
  /** Existing slot when editing. */
  slot?: Slot;
  /** Suggested fee from the doctor's profile. */
  defaultFee: number;
  pending: boolean;
  onClose: () => void;
  onSubmit: (payload: SlotPayload) => Promise<void>;
}

/**
 * Create / edit dialog for a consultation slot. Enforces client-side time
 * rules, submits `{date, startTime, endTime, fee, mode}` and maps server field
 * errors + 409 scheduling conflicts inline.
 */
export function SlotFormDialog({
  mode,
  initialDate,
  slot,
  defaultFee,
  pending,
  onClose,
  onSubmit,
}: SlotFormDialogProps) {
  const [rootError, setRootError] = React.useState<string | null>(null);
  const isEdit = mode === "edit" && Boolean(slot);
  const today = todayISO();

  const defaultValues = React.useMemo<SlotFormValues>(() => {
    if (isEdit && slot) {
      const feeValue = Number(slot.fee);
      return {
        date: normalizeSlotDateKey(slot.date),
        startTime: slot.startTime.slice(0, 5),
        endTime: slot.endTime.slice(0, 5),
        fee: Number.isFinite(feeValue) ? feeValue : defaultFee,
        mode: slot.mode === "online" ? "online" : "in-person",
      };
    }
    return {
      date: initialDate,
      startTime: "10:00",
      endTime: "10:30",
      fee: Number.isFinite(defaultFee) && defaultFee >= MIN_FEE ? defaultFee : 800,
      mode: "in-person",
    };
  }, [isEdit, slot, initialDate, defaultFee]);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<SlotFormValues>({
    resolver: zodResolver(slotSchema),
    defaultValues,
    mode: "onTouched",
  });

  const startTime = useWatch({ control, name: "startTime" }) ?? "";
  const endTime = useWatch({ control, name: "endTime" }) ?? "";
  const feeValue = useWatch({ control, name: "fee" });

  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  const durationMinutes =
    startMinutes !== null && endMinutes !== null && endMinutes > startMinutes
      ? endMinutes - startMinutes
      : null;

  const handleDurationPreset = (minutes: number) => {
    if (startMinutes === null) {
      setValue("startTime", "10:00", { shouldValidate: true, shouldDirty: true });
      const nextStart = timeToMinutes("10:00") ?? 600;
      const nextEnd = Math.min(nextStart + minutes, 23 * 60 + 59);
      const hours = Math.floor(nextEnd / 60);
      const mins = nextEnd % 60;
      setValue(
        "endTime",
        `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`,
        { shouldValidate: true, shouldDirty: true }
      );
      clearErrors(["startTime", "endTime"]);
      return;
    }
    setValue("endTime", addMinutesToTime(startTime, minutes), {
      shouldValidate: true,
      shouldDirty: true,
    });
    clearErrors("endTime");
  };

  const submit = async (values: SlotFormValues) => {
    setRootError(null);
    clearErrors();
    const payload: SlotPayload = {
      date: values.date,
      startTime: values.startTime,
      endTime: values.endTime,
      fee: Math.round(values.fee),
      mode: values.mode as SlotMode,
    };
    try {
      await onSubmit(payload);
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      const fieldErrors = error instanceof ApiError ? error.errors : [];
      const isConflict = error instanceof ApiError && error.status === 409;
      let mapped = false;
      for (const item of fieldErrors) {
        const field = item.path.split(".").pop() ?? "";
        if (isFieldName(field)) {
          setError(field, { type: "server", message: item.message });
          mapped = true;
        }
      }
      if (isConflict) {
        setRootError(
          getErrorMessage(
            error,
            "This slot overlaps with an existing slot or booking. Adjust the date or time and try again."
          )
        );
        return;
      }
      if (!mapped) {
        setRootError(
          getErrorMessage(
            error,
            "We couldn't save this slot. Please check the details and try again."
          )
        );
      }
    }
  };

  const previewDate = normalizeSlotDateKey(defaultValues.date);
  const conflictCopy = isEdit
    ? "Booked slots can't be edited or removed — patients rely on the confirmed time."
    : "New slots are instantly visible to patients when your profile is approved.";

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <span className="mb-1 inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Building2 className="size-5" aria-hidden="true" />
          </span>
          <DialogTitle>
            {isEdit ? "Edit consultation slot" : "Add a consultation slot"}
          </DialogTitle>
          <DialogDescription>{conflictCopy}</DialogDescription>
        </DialogHeader>

        {isEdit && slot ? (
          <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5 text-xs leading-relaxed">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0">
              <p className="font-semibold text-foreground">
                Currently scheduled
              </p>
              <p className="mt-0.5 text-muted-foreground">
                {formatDateValue(slot.date, "EEEE, d MMM yyyy")} ·{" "}
                {formatTime(slot.startTime)} – {formatTime(slot.endTime)} ·{" "}
                {SLOT_MODE_LABEL[slot.mode] ?? slot.mode}
              </p>
            </div>
          </div>
        ) : null}

        {rootError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        ) : null}

        <form id={SLOT_FORM_ID} onSubmit={handleSubmit(submit)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="slot-date">
              Date <span className="text-danger">*</span>
            </Label>
            <Input
              id="slot-date"
              type="date"
              min={today}
              disabled={pending}
              aria-invalid={errors.date ? true : undefined}
              aria-describedby={errors.date ? "slot-date-error" : undefined}
              {...register("date")}
            />
            {errors.date?.message ? (
              <p id="slot-date-error" role="alert" className="text-xs font-medium text-danger">
                {errors.date.message}
              </p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                {previewDate && previewDate >= today
                  ? formatDateValue(previewDate, "EEEE, d MMMM yyyy")
                  : "Pick today or any future day."}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="slot-start">
                Start time <span className="text-danger">*</span>
              </Label>
              <Input
                id="slot-start"
                type="time"
                step={300}
                disabled={pending}
                aria-invalid={errors.startTime ? true : undefined}
                aria-describedby={errors.startTime ? "slot-start-error" : undefined}
                {...register("startTime")}
              />
              {errors.startTime?.message ? (
                <p id="slot-start-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.startTime.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="slot-end">
                  End time <span className="text-danger">*</span>
                </Label>
                {durationMinutes !== null ? (
                  <span className="text-[11px] font-semibold text-primary">
                    {durationMinutes} min
                  </span>
                ) : null}
              </div>
              <Input
                id="slot-end"
                type="time"
                step={300}
                disabled={pending}
                aria-invalid={errors.endTime ? true : undefined}
                aria-describedby={errors.endTime ? "slot-end-error" : "slot-duration-presets"}
                {...register("endTime")}
              />
              {errors.endTime?.message ? (
                <p id="slot-end-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.endTime.message}
                </p>
              ) : null}
            </div>
          </div>

          <div id="slot-duration-presets" className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Quick duration
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DURATION_PRESETS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  disabled={pending}
                  onClick={() => handleDurationPreset(minutes)}
                  className={cn(
                    "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-60",
                    durationMinutes === minutes
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-muted-foreground hover:border-primary/35 hover:text-foreground"
                  )}
                >
                  {minutes} min
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="slot-fee">
                Consultation fee (BDT) <span className="text-danger">*</span>
              </Label>
              <div className="relative">
                <span
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground"
                  aria-hidden="true"
                >
                  ৳
                </span>
                <Input
                  id="slot-fee"
                  type="number"
                  inputMode="numeric"
                  min={MIN_FEE}
                  max={MAX_FEE}
                  step={50}
                  disabled={pending}
                  className="pl-8 tabular-nums"
                  aria-invalid={errors.fee ? true : undefined}
                  aria-describedby={
                    errors.fee ? "slot-fee-error" : "slot-fee-hint"
                  }
                  {...register("fee", { valueAsNumber: true })}
                />
              </div>
              {errors.fee?.message ? (
                <p id="slot-fee-error" role="alert" className="text-xs font-medium text-danger">
                  {errors.fee.message}
                </p>
              ) : (
                <p id="slot-fee-hint" className="text-[11px] text-muted-foreground">
                  {typeof feeValue === "number" && Number.isFinite(feeValue) && feeValue >= MIN_FEE
                    ? `Patients pay ৳${feeValue.toLocaleString("en-US")} for this slot.`
                    : "Shown in BDT on your public profile."}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label>
                Consultation mode <span className="text-danger">*</span>
              </Label>
              <Controller
                control={control}
                name="mode"
                render={({ field }) => (
                  <RadioGroup
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={pending}
                    className="grid grid-cols-2 gap-2.5"
                    aria-label="Consultation mode"
                    aria-invalid={errors.mode ? true : undefined}
                  >
                    {(["in-person", "online"] as const).map((option) => {
                      const Icon = option === "online" ? Video : Building2;
                      const active = field.value === option;
                      return (
                        <label
                          key={option}
                          className={cn(
                            "flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold outline-none transition-colors focus-within:ring-2 focus-within:ring-ring/50",
                            active
                              ? "border-primary bg-primary/[0.07] text-foreground"
                              : "border-border bg-background text-muted-foreground hover:border-primary/35"
                          )}
                        >
                          <RadioGroupItem value={option} />
                          <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
                          <span className="truncate">
                            {SLOT_MODE_LABEL[option] ?? option}
                          </span>
                        </label>
                      );
                    })}
                  </RadioGroup>
                )}
              />
              {errors.mode?.message ? (
                <p role="alert" className="text-xs font-medium text-danger">
                  {errors.mode.message}
                </p>
              ) : null}
            </div>
          </div>

          <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-background/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>
              Doctor, clinic and identity are applied automatically from your
              account.
            </span>
          </p>

          <DialogFooter className="border-t border-border/70 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending} aria-busy={pending || undefined}>
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : isEdit ? (
                "Save changes"
              ) : (
                "Publish slot"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Days helper kept alongside the form so callers can default to a valid day. */
export function defaultSlotDate(weekStartISO: string, preferredDate?: string): string {
  const today = todayISO();
  if (preferredDate && preferredDate >= today) return preferredDate;
  if (weekStartISO > today) return weekStartISO;
  const weekEnd = addDaysISO(weekStartISO, 6);
  if (today >= weekStartISO && today <= weekEnd) return today;
  return today;
}
