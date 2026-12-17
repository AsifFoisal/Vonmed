"use client";

import * as React from "react";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  FileText,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import {
  useFieldArray,
  useForm,
  useWatch,
  type FieldPath,
} from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import type {
  Appointment,
  Prescription,
  PrescriptionResponse,
} from "@/types/api";

const MAX_MEDICATIONS = 10;
const ADVICE_MAX = 600;
const NOTES_MAX = 400;

const medicationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter the medicine name.")
    .max(100, "Keep the medicine name under 100 characters."),
  dosage: z
    .string()
    .trim()
    .min(1, "Add the dosage, e.g. 500 mg.")
    .max(60, "Keep the dosage under 60 characters."),
  frequency: z
    .string()
    .trim()
    .min(2, "Add how often it should be taken.")
    .max(80, "Keep the frequency under 80 characters."),
  duration: z
    .string()
    .trim()
    .min(1, "Add how long it should be taken.")
    .max(60, "Keep the duration under 60 characters."),
});

const prescriptionSchema = z.object({
  medications: z
    .array(medicationSchema)
    .min(1, "Add at least one medication.")
    .max(MAX_MEDICATIONS, `A prescription can list up to ${MAX_MEDICATIONS} medications.`),
  advice: z
    .string()
    .trim()
    .max(ADVICE_MAX, `Keep advice under ${ADVICE_MAX} characters.`),
  notes: z
    .string()
    .trim()
    .max(NOTES_MAX, `Keep notes under ${NOTES_MAX} characters.`),
});

type PrescriptionFormValues = z.infer<typeof prescriptionSchema>;

const EMPTY_MEDICATION = {
  name: "",
  dosage: "",
  frequency: "",
  duration: "",
} as const;

export function PrescriptionForm({
  appointmentId,
  onIssued,
}: {
  appointmentId: string;
  onIssued: (prescription: Prescription, updated?: Appointment) => void;
}) {
  const [rootError, setRootError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<PrescriptionFormValues>({
    resolver: zodResolver(prescriptionSchema),
    defaultValues: {
      medications: [{ ...EMPTY_MEDICATION }],
      advice: "",
      notes: "",
    },
    mode: "onTouched",
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "medications",
  });

  const adviceValue = useWatch({ control, name: "advice" }) ?? "";
  const notesValue = useWatch({ control, name: "notes" }) ?? "";
  const medicationCount = useWatch({ control, name: "medications" })?.length ?? 0;

  const mutation = useMutation({
    mutationFn: async (payload: Prescription) => {
      const response = await apiFetch<PrescriptionResponse>(
        `/appointments/${encodeURIComponent(appointmentId)}/prescription`,
        { method: "POST", body: payload }
      );
      return { payload, response };
    },
  });

  const pending = mutation.isPending;

  const onSubmit = async (values: PrescriptionFormValues) => {
    setRootError(null);
    clearErrors();
    const payload: Prescription = {
      medications: values.medications.map((medication) => ({
        name: medication.name.trim(),
        dosage: medication.dosage.trim(),
        frequency: medication.frequency.trim(),
        duration: medication.duration.trim(),
      })),
      ...(values.advice.trim() ? { advice: values.advice.trim() } : {}),
      ...(values.notes.trim() ? { notes: values.notes.trim() } : {}),
    };

    try {
      const result = await mutation.mutateAsync(payload);
      toast.success("Prescription issued to the patient.");
      onIssued(result.payload, result.response?.appointment ?? undefined);
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      const fieldErrors = error instanceof ApiError ? error.errors : [];
      let mapped = false;
      for (const item of fieldErrors) {
        const path = item.path.replace(/^body\./, "");
        if (
          /^medications\.\d+\.(name|dosage|frequency|duration)$/.test(path) ||
          path === "advice" ||
          path === "notes"
        ) {
          setError(path as FieldPath<PrescriptionFormValues>, {
            type: "server",
            message: item.message,
          });
          mapped = true;
        }
      }
      if (!mapped) {
        setRootError(
          getErrorMessage(
            error,
            "We couldn't issue this prescription. Please check the details and try again."
          )
        );
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {rootError ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{rootError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-3">
        {fields.map((field, index) => {
          const fieldErrors = errors.medications?.[index];
          const nameError = fieldErrors?.name?.message;
          const dosageError = fieldErrors?.dosage?.message;
          const frequencyError = fieldErrors?.frequency?.message;
          const durationError = fieldErrors?.duration?.message;
          return (
            <div
              key={field.id}
              className="rounded-xl border border-border/80 bg-background/50 p-3.5"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Medication {index + 1}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-danger hover:bg-danger/10 hover:text-danger"
                  onClick={() => remove(index)}
                  disabled={pending || fields.length <= 1}
                  title={
                    fields.length <= 1
                      ? "A prescription needs at least one medication."
                      : "Remove this medication"
                  }
                  aria-label={`Remove medication ${index + 1}`}
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  Remove
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor={`medication-${index}-name`}>
                    Medicine name <span className="text-danger">*</span>
                  </Label>
                  <Input
                    id={`medication-${index}-name`}
                    placeholder="e.g. Napa Extend"
                    autoComplete="off"
                    disabled={pending}
                    aria-invalid={nameError ? true : undefined}
                    aria-describedby={
                      nameError ? `medication-${index}-name-error` : undefined
                    }
                    {...register(`medications.${index}.name`)}
                  />
                  {nameError ? (
                    <p
                      id={`medication-${index}-name-error`}
                      role="alert"
                      className="text-xs font-medium text-danger"
                    >
                      {nameError}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`medication-${index}-dosage`}>
                    Dosage <span className="text-danger">*</span>
                  </Label>
                  <Input
                    id={`medication-${index}-dosage`}
                    placeholder="e.g. 500 mg"
                    autoComplete="off"
                    disabled={pending}
                    aria-invalid={dosageError ? true : undefined}
                    aria-describedby={
                      dosageError ? `medication-${index}-dosage-error` : undefined
                    }
                    {...register(`medications.${index}.dosage`)}
                  />
                  {dosageError ? (
                    <p
                      id={`medication-${index}-dosage-error`}
                      role="alert"
                      className="text-xs font-medium text-danger"
                    >
                      {dosageError}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`medication-${index}-duration`}>
                    Duration <span className="text-danger">*</span>
                  </Label>
                  <Input
                    id={`medication-${index}-duration`}
                    placeholder="e.g. 5 days"
                    autoComplete="off"
                    disabled={pending}
                    aria-invalid={durationError ? true : undefined}
                    aria-describedby={
                      durationError
                        ? `medication-${index}-duration-error`
                        : undefined
                    }
                    {...register(`medications.${index}.duration`)}
                  />
                  {durationError ? (
                    <p
                      id={`medication-${index}-duration-error`}
                      role="alert"
                      className="text-xs font-medium text-danger"
                    >
                      {durationError}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor={`medication-${index}-frequency`}>
                    Frequency <span className="text-danger">*</span>
                  </Label>
                  <Input
                    id={`medication-${index}-frequency`}
                    placeholder="e.g. Twice daily after meals"
                    autoComplete="off"
                    disabled={pending}
                    aria-invalid={frequencyError ? true : undefined}
                    aria-describedby={
                      frequencyError
                        ? `medication-${index}-frequency-error`
                        : undefined
                    }
                    {...register(`medications.${index}.frequency`)}
                  />
                  {frequencyError ? (
                    <p
                      id={`medication-${index}-frequency-error`}
                      role="alert"
                      className="text-xs font-medium text-danger"
                    >
                      {frequencyError}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {errors.medications?.message &&
      typeof errors.medications.message === "string" ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {errors.medications.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ ...EMPTY_MEDICATION })}
          disabled={pending || fields.length >= MAX_MEDICATIONS}
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Add medication
        </Button>
        <span className="text-[11px] tabular-nums text-muted-foreground">
          {medicationCount}/{MAX_MEDICATIONS} medications
        </span>
      </div>

      <div className="space-y-2">
        <Label htmlFor="prescription-advice">Advice (optional)</Label>
        <Textarea
          id="prescription-advice"
          rows={3}
          maxLength={ADVICE_MAX}
          placeholder="e.g. Take rest, drink plenty of fluids, and return if fever lasts beyond 3 days."
          className="resize-y"
          disabled={pending}
          aria-invalid={errors.advice ? true : undefined}
          aria-describedby={
            errors.advice ? "prescription-advice-error prescription-advice-count" : "prescription-advice-count"
          }
          {...register("advice")}
        />
        <div className="flex items-start justify-between gap-3">
          {errors.advice?.message ? (
            <p
              id="prescription-advice-error"
              role="alert"
              className="text-xs font-medium text-danger"
            >
              {errors.advice.message}
            </p>
          ) : (
            <span />
          )}
          <p
            id="prescription-advice-count"
            className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground"
          >
            {adviceValue.length}/{ADVICE_MAX}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="prescription-notes">Notes (optional)</Label>
        <Textarea
          id="prescription-notes"
          rows={2}
          maxLength={NOTES_MAX}
          placeholder="e.g. Review after 1 week with a blood pressure log."
          className="resize-y"
          disabled={pending}
          aria-invalid={errors.notes ? true : undefined}
          aria-describedby={
            errors.notes ? "prescription-notes-error prescription-notes-count" : "prescription-notes-count"
          }
          {...register("notes")}
        />
        <div className="flex items-start justify-between gap-3">
          {errors.notes?.message ? (
            <p
              id="prescription-notes-error"
              role="alert"
              className="text-xs font-medium text-danger"
            >
              {errors.notes.message}
            </p>
          ) : (
            <span />
          )}
          <p
            id="prescription-notes-count"
            className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground"
          >
            {notesValue.length}/{NOTES_MAX}
          </p>
        </div>
      </div>

      <Button type="submit" disabled={pending} aria-busy={pending || undefined} className="w-full sm:w-auto">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Issuing prescription…
          </>
        ) : (
          <>
            <FileText className="size-4" aria-hidden="true" />
            Issue prescription
          </>
        )}
      </Button>
    </form>
  );
}
