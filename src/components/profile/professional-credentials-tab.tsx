"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  BadgeCheck,
  BriefcaseMedical,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileImage,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Stethoscope,
  Upload,
  X,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/common/empty-state";
import { SafeImage } from "@/components/common/safe-image";
import { VerificationStatusBadge } from "@/components/common/status-badges";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch, uploadImage } from "@/lib/api";
import {
  CONDITION_SUGGESTIONS,
  MAX_UPLOAD_BYTES,
  SUPPORTED_IMAGE_TYPES,
} from "@/lib/constants";
import { getErrorMessage, toastApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import { cn, isPreviewableImageUrl } from "@/lib/utils";
import type {
  AuthUser,
  DepartmentsResponse,
  Role,
  UpdateProfilePayload,
} from "@/types/api";

const credentialsSchema = z.object({
  department: z.string().trim().min(1, "Select your specialty department."),
  licenseNumber: z
    .string()
    .trim()
    .min(3, "Enter your BMDC registration number.")
    .max(60, "Registration number must be 60 characters or fewer."),
  licenseDocumentUrl: z
    .string()
    .trim()
    .min(1, "Upload or paste your BMDC licence document.")
    .refine(
      (value) => /^https?:\/\/\S+$/i.test(value),
      "Enter a valid document URL starting with http:// or https://."
    ),
  clinicName: z
    .string()
    .trim()
    .min(2, "Enter your clinic or chamber name.")
    .max(100, "Clinic name must be 100 characters or fewer."),
  experienceYears: z
    .string()
    .trim()
    .min(1, "Enter your years of experience.")
    .refine((value) => {
      const parsed = Number(value);
      return Number.isInteger(parsed) && parsed >= 0 && parsed <= 70;
    }, "Enter a whole number between 0 and 70."),
  fee: z
    .string()
    .trim()
    .min(1, "Enter your consultation fee.")
    .refine((value) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) && parsed >= 1 && parsed <= 100000;
    }, "Enter a consultation fee between ৳1 and ৳100,000."),
});

type CredentialsValues = z.infer<typeof credentialsSchema>;

const CREDENTIAL_FIELDS = [
  "department",
  "licenseNumber",
  "licenseDocumentUrl",
  "clinicName",
  "experienceYears",
  "fee",
] as const;

const MAX_CONDITIONS = 20;

function FieldMessage({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs font-medium text-danger" role="alert">
      {message}
    </p>
  );
}

function credentialDefaults(user: AuthUser): CredentialsValues {
  const profile = user.doctorProfile;
  return {
    department: profile?.department?._id ?? "",
    licenseNumber: profile?.licenseNumber ?? "",
    licenseDocumentUrl: profile?.licenseDocumentUrl ?? "",
    clinicName: profile?.clinicName ?? "",
    experienceYears:
      typeof profile?.experienceYears === "number" ? String(profile.experienceYears) : "",
    fee: typeof profile?.fee === "number" ? String(profile.fee) : "",
  };
}

/** Shown in the credentials tab for patients and admins. */
export function CredentialsUnavailable({ role }: { role: Role }) {
  const isAdmin = role === "admin";
  return (
    <EmptyState
      icon={BriefcaseMedical}
      title={
        isAdmin
          ? "Specialist credentials are for doctor accounts"
          : "Specialist credentials are for doctor / operator accounts"
      }
      description={
        isAdmin
          ? "Admin accounts don't publish a public specialist profile. You can review licence documents and verify doctors from the admin dashboard."
          : "Patient accounts don't need professional credentials. If you're a practising doctor, register a Doctor / Operator account to publish your chambers and slots."
      }
      action={
        isAdmin ? (
          <Button asChild>
            <Link href="/dashboard/admin/doctors">
              Review specialist applications
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link href="/doctors">Browse verified specialists</Link>
          </Button>
        )
      }
    />
  );
}

export function ProfessionalCredentialsTab({ user }: { user: AuthUser }) {
  const { refreshUser } = useAuth();
  const profile = user.doctorProfile;
  const docInputRef = React.useRef<HTMLInputElement>(null);
  const [uploadingDoc, setUploadingDoc] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [rootError, setRootError] = React.useState<string | null>(null);
  const [conditions, setConditions] = React.useState<string[]>(() =>
    Array.isArray(profile?.conditionsTreated)
      ? profile.conditionsTreated.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      : []
  );
  const [conditionInput, setConditionInput] = React.useState("");

  const departmentsQuery = useQuery({
    queryKey: queryKeys.departments(),
    queryFn: () => apiFetch<DepartmentsResponse>("/departments"),
    staleTime: 5 * 60_000,
  });

  const departmentOptions = React.useMemo(() => {
    const all = Array.isArray(departmentsQuery.data?.departments)
      ? departmentsQuery.data.departments
      : [];
    const active = all.filter((department) => department.isActive !== false);
    const current = profile?.department;
    if (current && !active.some((department) => department._id === current._id)) {
      return [current, ...active];
    }
    return active;
  }, [departmentsQuery.data, profile?.department]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    setValue,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<CredentialsValues>({
    resolver: zodResolver(credentialsSchema),
    defaultValues: credentialDefaults(user),
    mode: "onTouched",
  });

  const documentUrl = useWatch({ control, name: "licenseDocumentUrl" }) ?? "";
  const previewDocument = isPreviewableImageUrl(documentUrl) ? documentUrl.trim() : undefined;

  const verificationStatus = profile?.verificationStatus ?? "pending";
  const verificationFeedback = profile?.verificationFeedback;

  const applyServerErrors = React.useCallback(
    (error: unknown) => {
      const apiErrors =
        error && typeof error === "object" && "errors" in error
          ? ((error as { errors?: Array<{ path: string; message: string }> }).errors ?? [])
          : [];
      let mapped = false;
      for (const item of apiErrors) {
        const segments = item.path.split(".");
        const candidate = segments[segments.length - 1] ?? "";
        if ((CREDENTIAL_FIELDS as readonly string[]).includes(candidate)) {
          setError(candidate as keyof CredentialsValues, {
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
            "We couldn't update your professional credentials. Please review the details and try again."
          )
        );
      }
    },
    [setError]
  );

  const handleDocFile = async (file: File) => {
    if (!(SUPPORTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Upload a JPG, PNG, WebP or GIF image of your BMDC licence.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }
    setUploadingDoc(true);
    try {
      const url = await uploadImage(file);
      setValue("licenseDocumentUrl", url, { shouldDirty: true, shouldValidate: true });
      clearErrors("licenseDocumentUrl");
      toast.success("Licence document uploaded — save to submit it for review.");
    } catch (error) {
      toastApiError(error, "We couldn't upload your licence document. Please try again.");
    } finally {
      setUploadingDoc(false);
      if (docInputRef.current) docInputRef.current.value = "";
    }
  };

  const addCondition = (raw: string) => {
    const value = raw.trim().replace(/\s+/g, " ");
    if (!value) return;
    if (value.length > 40) {
      toast.info("Keep each condition under 40 characters.");
      return;
    }
    if (conditions.length >= MAX_CONDITIONS) {
      toast.info(`You can list up to ${MAX_CONDITIONS} conditions treated.`);
      return;
    }
    if (conditions.some((item) => item.toLowerCase() === value.toLowerCase())) {
      setConditionInput("");
      return;
    }
    setConditions((previous) => [...previous, value]);
    setConditionInput("");
  };

  const removeCondition = (value: string) => {
    setConditions((previous) => previous.filter((item) => item !== value));
  };

  const handleRefreshStatus = async () => {
    setRefreshing(true);
    try {
      const updated = await refreshUser();
      if (updated) {
        const nextConditions = updated.doctorProfile?.conditionsTreated;
        if (Array.isArray(nextConditions)) {
          setConditions(
            nextConditions.filter(
              (item): item is string => typeof item === "string" && item.trim().length > 0
            )
          );
        }
        reset(credentialDefaults(updated));
        toast.success("Verification status refreshed.");
      }
    } finally {
      setRefreshing(false);
    }
  };

  const onSubmit = async (values: CredentialsValues) => {
    setRootError(null);
    clearErrors();
    const payload: UpdateProfilePayload = {
      doctorProfile: {
        department: values.department,
        licenseNumber: values.licenseNumber.trim(),
        licenseDocumentUrl: values.licenseDocumentUrl.trim(),
        clinicName: values.clinicName.trim(),
        experienceYears: Number(values.experienceYears),
        fee: Number(values.fee),
        conditionsTreated: conditions,
      },
    };
    try {
      await apiFetch<unknown>("/users/me", { method: "PATCH", body: payload });
      const updated = await refreshUser();
      const nextDefaults = updated ? credentialDefaults(updated) : values;
      reset(nextDefaults);
      toast.success("Profile updated — verification will be reviewed again.");
    } catch (error) {
      applyServerErrors(error);
    }
  };

  const remainingSuggestions = CONDITION_SUGGESTIONS.filter(
    (suggestion) =>
      !conditions.some((item) => item.toLowerCase() === suggestion.toLowerCase())
  );

  const busy = isSubmitting || uploadingDoc;

  return (
    <div className="space-y-6">
      {/* Verification status */}
      <section
        aria-labelledby="verification-status-heading"
        className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span
              className={cn(
                "inline-flex size-11 shrink-0 items-center justify-center rounded-2xl",
                verificationStatus === "approved" && "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                verificationStatus === "pending" && "bg-amber-500/12 text-amber-700 dark:text-amber-300",
                verificationStatus === "rejected" && "bg-danger/10 text-danger"
              )}
            >
              {verificationStatus === "approved" ? (
                <BadgeCheck className="size-5" aria-hidden="true" />
              ) : verificationStatus === "rejected" ? (
                <AlertCircle className="size-5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="size-5" aria-hidden="true" />
              )}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="verification-status-heading"
                  className="font-display text-lg font-bold tracking-tight text-foreground"
                >
                  Verification status
                </h2>
                <VerificationStatusBadge status={verificationStatus} />
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Admin review keeps Vonmed&apos;s specialist directory trustworthy for
                patients and protects your professional reputation.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {verificationStatus === "approved" ? (
              <Button asChild variant="outline" size="sm">
                <Link href={`/doctors/${user._id}`}>
                  View public profile
                  <ExternalLink className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleRefreshStatus()}
              disabled={refreshing}
            >
              <RefreshCw
                className={cn("size-3.5", refreshing && "animate-spin")}
                aria-hidden="true"
              />
              {refreshing ? "Refreshing…" : "Refresh status"}
            </Button>
          </div>
        </div>

        <div className="mt-4">
          {verificationStatus === "pending" ? (
            <Alert variant="warning">
              <Clock aria-hidden="true" />
              <AlertDescription>
                <span className="font-semibold">Your profile is being reviewed.</span>{" "}
                Your profile is under admin review; it will appear in public search
                after approval. You can keep publishing slots from your dashboard in the
                meantime.
              </AlertDescription>
            </Alert>
          ) : verificationStatus === "rejected" ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>
                <span className="font-semibold">Your last submission wasn&apos;t approved.</span>{" "}
                {verificationFeedback
                  ? `Reviewer feedback: ${verificationFeedback}`
                  : "Please check your BMDC registration number and licence document, update the details below and save to resubmit for review."}
              </AlertDescription>
            </Alert>
          ) : (
            <Alert variant="success">
              <CheckCircle2 aria-hidden="true" />
              <AlertDescription>
                <span className="font-semibold">You&apos;re verified and live.</span>{" "}
                Your profile appears in public search and patients can book your open
                slots. Saving changes to your credentials will send the profile back
                for review.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </section>

      {/* Credentials form */}
      <section
        aria-labelledby="credentials-heading"
        className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-7"
      >
        <div className="mb-6">
          <h2
            id="credentials-heading"
            className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
          >
            <Stethoscope className="size-5 text-primary" aria-hidden="true" />
            Professional credentials
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            These details power your public specialist profile. Name, email, photo and
            city are taken from your account in the Personal tab.
          </p>
        </div>

        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-blue-500/25 bg-blue-500/[0.05] px-3.5 py-3 text-xs leading-relaxed text-blue-900 dark:text-blue-200">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <p>
            Saving any change here resets your verification to pending and sends your
            profile back to the admin team for review.
          </p>
        </div>

        {rootError ? (
          <Alert variant="destructive" className="mb-5">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cred-department">Specialty department</Label>
              <Controller
                control={control}
                name="department"
                render={({ field }) => (
                  <Select
                    value={field.value || undefined}
                    onValueChange={(value) => {
                      field.onChange(value);
                      clearErrors("department");
                    }}
                    disabled={departmentsQuery.isPending || busy}
                  >
                    <SelectTrigger
                      id="cred-department"
                      aria-invalid={errors.department ? true : undefined}
                      aria-describedby={
                        errors.department ? "cred-department-error" : undefined
                      }
                    >
                      <SelectValue
                        placeholder={
                          departmentsQuery.isPending
                            ? "Loading departments…"
                            : "Select your specialty"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {departmentOptions.length === 0 ? (
                        <SelectItem value="__none" disabled>
                          No departments available yet
                        </SelectItem>
                      ) : (
                        departmentOptions.map((department) => (
                          <SelectItem key={department._id} value={department._id}>
                            {department.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldMessage
                id="cred-department-error"
                message={errors.department?.message}
              />
              {departmentsQuery.isError ? (
                <p className="text-xs text-muted-foreground">
                  Departments couldn&apos;t load.{" "}
                  <button
                    type="button"
                    onClick={() => void departmentsQuery.refetch()}
                    className="font-semibold text-primary underline underline-offset-2"
                  >
                    Retry
                  </button>
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="cred-license">BMDC registration number</Label>
              <div className="relative">
                <BadgeCheck
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="cred-license"
                  placeholder="e.g. A-12345"
                  autoComplete="off"
                  className="h-11 pl-10"
                  aria-invalid={errors.licenseNumber ? true : undefined}
                  aria-describedby={
                    errors.licenseNumber ? "cred-license-error" : undefined
                  }
                  {...register("licenseNumber")}
                />
              </div>
              <FieldMessage
                id="cred-license-error"
                message={errors.licenseNumber?.message}
              />
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cred-clinic">Clinic / chamber name</Label>
              <div className="relative">
                <BriefcaseMedical
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="cred-clinic"
                  placeholder="e.g. City Heart Chamber, Dhanmondi"
                  autoComplete="organization"
                  className="h-11 pl-10"
                  aria-invalid={errors.clinicName ? true : undefined}
                  aria-describedby={errors.clinicName ? "cred-clinic-error" : undefined}
                  {...register("clinicName")}
                />
              </div>
              <FieldMessage id="cred-clinic-error" message={errors.clinicName?.message} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cred-experience">Experience (years)</Label>
                <Input
                  id="cred-experience"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={70}
                  step={1}
                  placeholder="e.g. 12"
                  className="h-11"
                  aria-invalid={errors.experienceYears ? true : undefined}
                  aria-describedby={
                    errors.experienceYears ? "cred-experience-error" : undefined
                  }
                  {...register("experienceYears")}
                />
                <FieldMessage
                  id="cred-experience-error"
                  message={errors.experienceYears?.message}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="cred-fee">Fee (৳)</Label>
                <Input
                  id="cred-fee"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100000}
                  step={1}
                  placeholder="e.g. 1000"
                  className="h-11"
                  aria-invalid={errors.fee ? true : undefined}
                  aria-describedby={errors.fee ? "cred-fee-error" : undefined}
                  {...register("fee")}
                />
                <FieldMessage id="cred-fee-error" message={errors.fee?.message} />
              </div>
            </div>
          </div>

          {/* Licence document */}
          <div className="space-y-2.5 rounded-2xl border border-border/80 bg-background/50 p-4 sm:p-5">
            <div>
              <Label htmlFor="cred-document">BMDC licence document</Label>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Upload a clear image of your BMDC certificate or registration card.
                Only the admin review team can see it.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="relative aspect-[4/3] w-full max-w-[210px] shrink-0 overflow-hidden rounded-xl border border-dashed border-border bg-surface">
                {previewDocument ? (
                  <SafeImage
                    src={previewDocument}
                    alt="BMDC licence document preview"
                    fill
                    sizes="210px"
                    className="object-contain"
                  />
                ) : (
                  <span className="flex h-full flex-col items-center justify-center gap-1.5 px-3 text-center text-[11px] leading-relaxed text-muted-foreground">
                    <FileImage className="size-6 text-muted-foreground/70" aria-hidden="true" />
                    No document preview yet
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-2.5">
                <input
                  ref={docInputRef}
                  id="cred-document-file"
                  type="file"
                  accept={SUPPORTED_IMAGE_TYPES.join(",")}
                  className="sr-only"
                  aria-label="Upload BMDC licence image"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void handleDocFile(file);
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => docInputRef.current?.click()}
                    disabled={busy}
                  >
                    {uploadingDoc ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                        Uploading…
                      </>
                    ) : (
                      <>
                        <Upload className="size-3.5" aria-hidden="true" />
                        {previewDocument ? "Replace image" : "Upload licence image"}
                      </>
                    )}
                  </Button>
                  {previewDocument ? (
                    <a
                      href={previewDocument}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      Open full image
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
                <Label
                  htmlFor="cred-document"
                  className="block pt-1 text-xs font-medium text-muted-foreground"
                >
                  Or paste a document image URL
                </Label>
                <Input
                  id="cred-document"
                  type="url"
                  inputMode="url"
                  placeholder="https://i.ibb.co/…/bmdc-licence.jpg"
                  aria-invalid={errors.licenseDocumentUrl ? true : undefined}
                  aria-describedby={
                    errors.licenseDocumentUrl ? "cred-document-error" : "cred-document-hint"
                  }
                  {...register("licenseDocumentUrl")}
                />
                <FieldMessage
                  id="cred-document-error"
                  message={errors.licenseDocumentUrl?.message}
                />
                <p id="cred-document-hint" className="text-[11px] leading-relaxed text-muted-foreground">
                  JPG, PNG, WebP or GIF up to 5 MB. Uploading fills the URL field — save
                  your changes to submit the new document for verification.
                </p>
              </div>
            </div>
          </div>

          {/* Conditions treated */}
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-medium text-foreground">
              Conditions treated
            </legend>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Add the conditions you commonly treat so patients can find you by symptom
              or diagnosis. Press Enter or comma to add.
            </p>
            {conditions.length > 0 ? (
              <ul className="flex flex-wrap gap-2" aria-label="Selected conditions">
                {conditions.map((condition) => (
                  <li key={condition}>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/[0.07] py-1 pl-3 pr-1.5 text-xs font-medium text-primary">
                      {condition}
                      <button
                        type="button"
                        onClick={() => removeCondition(condition)}
                        disabled={busy}
                        className="inline-flex size-4 items-center justify-center rounded-full transition-colors hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                        aria-label={`Remove ${condition}`}
                      >
                        <X className="size-3" aria-hidden="true" />
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-border bg-background/50 px-3.5 py-3 text-xs text-muted-foreground">
                No conditions added yet. You can add up to {MAX_CONDITIONS}.
              </p>
            )}
            <div className="flex flex-col gap-2 min-[420px]:flex-row">
              <Input
                id="cred-condition-input"
                value={conditionInput}
                onChange={(event) => setConditionInput(event.target.value.slice(0, 40))}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === ",") {
                    event.preventDefault();
                    addCondition(conditionInput);
                  }
                }}
                placeholder="e.g. Hypertension"
                maxLength={40}
                disabled={busy || conditions.length >= MAX_CONDITIONS}
                className="h-10"
                aria-label="Add a condition treated"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => addCondition(conditionInput)}
                disabled={!conditionInput.trim() || busy || conditions.length >= MAX_CONDITIONS}
                className="shrink-0"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add condition
              </Button>
            </div>
            {remainingSuggestions.length > 0 ? (
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Suggestions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {remainingSuggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => addCondition(suggestion)}
                      disabled={busy || conditions.length >= MAX_CONDITIONS}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/[0.05] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
                    >
                      <Plus className="size-3" aria-hidden="true" />
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </fieldset>

          <div className="flex flex-col-reverse gap-3 border-t border-border/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground sm:max-w-sm">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
              Submitting updated credentials sends your profile for admin review before
              it appears in public search.
            </p>
            <Button type="submit" size="lg" disabled={busy} aria-busy={busy}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Saving credentials…
                </>
              ) : (
                <>
                  <Save className="size-4" aria-hidden="true" />
                  Save credentials
                </>
              )}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
