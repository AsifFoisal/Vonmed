"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Loader2, RefreshCw, Save } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  DepartmentIcon,
  resolveDepartmentIconKey,
} from "@/components/common/department-icon";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api";
import { DEPARTMENT_ICON_OPTIONS } from "@/lib/constants";
import { getErrorMessage } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import { slugify } from "@/lib/utils";
import type { Department, DepartmentPayload } from "@/types/api";

const ICON_VALUES = DEPARTMENT_ICON_OPTIONS.map(
  (option) => option.value
) as [string, ...string[]];

const ICON_LABEL_BY_VALUE: Record<string, string> =
  Object.fromEntries(
    DEPARTMENT_ICON_OPTIONS.map((option) => [option.value, option.label])
  );

const departmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter a specialty name of at least 2 characters.")
    .max(60, "Keep the specialty name under 60 characters."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Enter a slug of at least 2 characters.")
    .max(60, "Keep the slug under 60 characters.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Use lowercase letters, numbers and single hyphens only (e.g. cardiology)."
    ),
  icon: z
    .string()
    .refine((value) => ICON_VALUES.includes(value), "Choose an icon for this specialty."),
  description: z
    .string()
    .trim()
    .min(10, "Describe this specialty in at least 10 characters.")
    .max(400, "Keep the description under 400 characters."),
  isActive: z.boolean(),
});

type DepartmentFormValues = z.infer<typeof departmentSchema>;

const FIELD_NAMES = new Set<keyof DepartmentFormValues>([
  "name",
  "slug",
  "icon",
  "description",
  "isActive",
]);

/** Invalidate every query that renders departments or depends on them. */
export async function invalidateDepartmentQueries(
  queryClient: ReturnType<typeof useQueryClient>
): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.departments() }),
    queryClient.invalidateQueries({ queryKey: ["doctors"] }),
    queryClient.invalidateQueries({ queryKey: ["doctor"] }),
    queryClient.invalidateQueries({ queryKey: ["admin"] }),
    queryClient.invalidateQueries({ queryKey: queryKeys.analytics("admin") }),
  ]);
}

/* -------------------------------------------------------------------------- */
/* Form                                                                        */
/* -------------------------------------------------------------------------- */

function DepartmentForm({
  department,
  onClose,
}: {
  department: Department | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [rootError, setRootError] = React.useState<string | null>(null);
  const slugTouchedRef = React.useRef(Boolean(department));

  const initialValues = React.useMemo<DepartmentFormValues>(
    () => ({
      name: department?.name ?? "",
      slug: department?.slug ?? "",
      icon: department
        ? resolveDepartmentIconKey(department.icon, department.slug)
        : DEPARTMENT_ICON_OPTIONS[0].value,
      description: department?.description ?? "",
      isActive: department?.isActive ?? true,
    }),
    [department]
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: initialValues,
    mode: "onTouched",
  });

  const nameValue = useWatch({ control, name: "name" }) ?? "";
  const slugValue = useWatch({ control, name: "slug" }) ?? "";
  const iconValue = useWatch({ control, name: "icon" }) ?? "";
  const descriptionValue = useWatch({ control, name: "description" }) ?? "";
  const isActiveValue = useWatch({ control, name: "isActive" });

  const mutation = useMutation({
    mutationFn: (payload: DepartmentPayload) =>
      department
        ? apiFetch<unknown>(
            `/departments/${encodeURIComponent(department._id)}`,
            { method: "PATCH", body: payload }
          )
        : apiFetch<unknown>("/departments", {
            method: "POST",
            body: payload,
          }),
  });

  const pending = mutation.isPending;

  const nameField = register("name");
  const slugField = register("slug");

  const handleSlugRegenerate = () => {
    slugTouchedRef.current = false;
    setValue("slug", slugify(getValues("name")), {
      shouldValidate: true,
      shouldDirty: true,
    });
  };

  const submit = async (values: DepartmentFormValues) => {
    setRootError(null);
    clearErrors();
    const payload: DepartmentPayload = {
      name: values.name.trim(),
      slug: values.slug.trim().toLowerCase(),
      icon: values.icon,
      description: values.description.trim(),
      isActive: values.isActive,
    };
    try {
      await mutation.mutateAsync(payload);
      toast.success(
        department ? "Department updated." : "Department created."
      );
      await invalidateDepartmentQueries(queryClient);
      onClose();
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      const fieldErrors = error instanceof ApiError ? error.errors : [];
      let mapped = false;
      for (const item of fieldErrors) {
        const key = item.path.split(".").pop() ?? "";
        if (FIELD_NAMES.has(key as keyof DepartmentFormValues)) {
          setError(key as keyof DepartmentFormValues, {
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
            department
              ? "We couldn't update this department. Please try again."
              : "We couldn't create this department. Please try again."
          )
        );
      }
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate className="space-y-5">
      {rootError ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{rootError}</AlertDescription>
        </Alert>
      ) : null}

      {/* Name */}
      <div className="space-y-2">
        <Label htmlFor="department-name">
          Specialty name <span className="text-danger">*</span>
        </Label>
        <Input
          id="department-name"
          placeholder="e.g. Cardiology"
          maxLength={60}
          autoComplete="off"
          disabled={pending}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "department-name-error" : undefined}
          {...nameField}
          onChange={(event) => {
            nameField.onChange(event);
            if (!slugTouchedRef.current) {
              setValue("slug", slugify(event.target.value), {
                shouldValidate: true,
                shouldDirty: true,
              });
            }
          }}
        />
        {errors.name?.message ? (
          <p
            id="department-name-error"
            role="alert"
            className="text-xs font-medium text-danger"
          >
            {errors.name.message}
          </p>
        ) : null}
      </div>

      {/* Slug */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="department-slug">
            URL slug <span className="text-danger">*</span>
          </Label>
          <button
            type="button"
            onClick={handleSlugRegenerate}
            disabled={pending || !nameValue.trim()}
            className="inline-flex items-center gap-1 rounded-md text-[11px] font-semibold text-primary underline-offset-4 outline-none transition-colors hover:underline focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className="size-3" aria-hidden="true" />
            Regenerate from name
          </button>
        </div>
        <Input
          id="department-slug"
          placeholder="e.g. cardiology"
          maxLength={60}
          autoComplete="off"
          spellCheck={false}
          disabled={pending}
          className="font-mono text-xs"
          aria-invalid={errors.slug ? true : undefined}
          aria-describedby={
            errors.slug ? "department-slug-error department-slug-help" : "department-slug-help"
          }
          {...slugField}
          onChange={(event) => {
            slugTouchedRef.current = true;
            slugField.onChange(event);
          }}
        />
        {errors.slug?.message ? (
          <p
            id="department-slug-error"
            role="alert"
            className="text-xs font-medium text-danger"
          >
            {errors.slug.message}
          </p>
        ) : null}
        <p id="department-slug-help" className="text-[11px] leading-relaxed text-muted-foreground">
          Used in the public catalogue link like{" "}
          <span className="font-mono text-foreground">
            /doctors?department={slugValue.trim() || "slug"}
          </span>
          . Lowercase letters, numbers and hyphens only — it must be unique.
        </p>
      </div>

      {/* Icon */}
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="department-icon">
            Catalogue icon <span className="text-danger">*</span>
          </Label>
          <Controller
            control={control}
            name="icon"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                }}
                disabled={pending}
              >
                <SelectTrigger
                  id="department-icon"
                  aria-label="Choose a catalogue icon"
                  aria-invalid={errors.icon ? true : undefined}
                >
                  <SelectValue placeholder="Choose an icon" />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENT_ICON_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      <span className="inline-flex items-center gap-2">
                        <DepartmentIcon
                          icon={option.value}
                          className="size-4 shrink-0"
                        />
                        {option.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.icon?.message ? (
            <p role="alert" className="text-xs font-medium text-danger">
              {errors.icon.message}
            </p>
          ) : null}
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-border/70 bg-background/45 px-3.5 py-2.5">
          <span
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <DepartmentIcon icon={iconValue} className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Preview
            </p>
            <p className="truncate text-xs font-semibold text-foreground">
              {ICON_LABEL_BY_VALUE[iconValue] ?? "Specialty icon"}
            </p>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2">
        <Label htmlFor="department-description">
          Description <span className="text-danger">*</span>
        </Label>
        <Textarea
          id="department-description"
          rows={4}
          maxLength={400}
          placeholder="e.g. Heart and cardiovascular care — blood pressure, chest pain, arrhythmia and long-term cardiac follow-up."
          className="resize-y bg-surface"
          disabled={pending}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={
            errors.description
              ? "department-description-error department-description-count"
              : "department-description-count"
          }
          {...register("description")}
        />
        <div className="flex items-start justify-between gap-3">
          {errors.description?.message ? (
            <p
              id="department-description-error"
              role="alert"
              className="text-xs font-medium text-danger"
            >
              {errors.description.message}
            </p>
          ) : (
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Shown on the specialties strip and doctor search filters.
            </p>
          )}
          <p
            id="department-description-count"
            className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground"
          >
            {descriptionValue.length}/400
          </p>
        </div>
      </div>

      {/* Visibility */}
      <div className="flex items-start justify-between gap-4 rounded-xl border border-border/70 bg-background/45 p-3.5">
        <div className="min-w-0">
          <Label
            htmlFor="department-active"
            className="text-sm font-semibold text-foreground"
          >
            Visible in public catalogue
          </Label>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {isActiveValue
              ? "Active — patients can filter doctors by this specialty and see it in the catalogue."
              : "Hidden — kept for existing doctors and records, but removed from public filters and listings."}
          </p>
        </div>
        <Controller
          control={control}
          name="isActive"
          render={({ field }) => (
            <Switch
              id="department-active"
              checked={field.value}
              onCheckedChange={field.onChange}
              disabled={pending}
              className="mt-0.5 shrink-0"
              aria-label="Visible in public catalogue"
            />
          )}
        />
      </div>

      <DialogFooter className="border-t border-border/70 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={pending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={pending} aria-busy={pending || undefined}>
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {department ? "Saving changes…" : "Creating…"}
            </>
          ) : (
            <>
              <Save className="size-4" aria-hidden="true" />
              {department ? "Save changes" : "Create department"}
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* Dialog wrapper                                                              */
/* -------------------------------------------------------------------------- */

export function DepartmentFormDialog({
  department,
  onClose,
}: {
  /** `null` opens the create form; an existing department opens edit mode. */
  department: Department | null;
  onClose: () => void;
}) {
  const isEdit = Boolean(department);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            {isEdit ? "Edit specialty" : "New specialty"}
          </span>
          <DialogTitle className="mt-0.5">
            {isEdit ? department?.name || "Edit department" : "Add a department"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update how this specialty appears to patients across search, doctor profiles and the specialties catalogue."
              : "Create a specialty patients can browse and doctors can be listed under. You can change any of these details later."}
          </DialogDescription>
        </DialogHeader>

        <DepartmentForm
          key={department?._id ?? "new"}
          department={department}
          onClose={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}
