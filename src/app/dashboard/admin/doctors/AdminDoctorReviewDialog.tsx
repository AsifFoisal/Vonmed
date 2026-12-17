"use client";

import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  BadgeCheck,
  Ban,
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  RotateCcw,
  ShieldCheck,
  UserX,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { RatingStars } from "@/components/common/rating-stars";
import { SafeImage } from "@/components/common/safe-image";
import { VerificationStatusBadge } from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api";
import { getErrorMessage, toastApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import {
  formatDateValue,
  formatTaka,
  truncateText,
} from "@/lib/utils";
import type {
  AdminDoctor,
  VerificationStatus,
} from "@/types/api";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function normalizeVerificationStatus(value: unknown): VerificationStatus {
  return value === "approved" || value === "rejected" ? value : "pending";
}

/** Allow only http(s) and inline image URLs to be opened as licence docs. */
function getSafeDocumentUrl(raw?: string | null): string | null {
  const value = raw?.trim();
  if (!value) return null;
  if (/^https?:\/\//i.test(value) || /^data:image\//i.test(value)) return value;
  return null;
}

function isPdfDocumentUrl(url: string): boolean {
  return /\.pdf(?:$|[?#])/i.test(url);
}

const VERIFICATION_COPY: Record<VerificationStatus, string> = {
  pending:
    "Approving lists this doctor in public search. Rejecting keeps the profile hidden and shares your feedback so they can fix their credentials.",
  approved:
    "This profile is approved and can appear in public search. Revoking approval hides it from patients until it is approved again.",
  rejected:
    "This profile is hidden from public search. Approve it once the doctor has resolved your feedback.",
};

function ReviewPanel({
  title,
  icon: Icon,
  action,
  children,
}: {
  title: string;
  icon: LucideIcon;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border/80 bg-background/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold tracking-tight text-foreground">
          <span
            className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <Icon className="size-4" />
          </span>
          {title}
        </h3>
        {action}
      </div>
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Rejection feedback form                                                     */
/* -------------------------------------------------------------------------- */

const rejectSchema = z.object({
  feedback: z
    .string()
    .trim()
    .min(10, "Give the doctor at least 10 characters of feedback.")
    .max(500, "Keep the feedback under 500 characters."),
});

type RejectValues = z.infer<typeof rejectSchema>;

function RejectDoctorForm({
  initialFeedback,
  pending,
  submitLabel,
  submittingLabel,
  onCancel,
  onSubmit,
}: {
  initialFeedback: string;
  pending: boolean;
  submitLabel: string;
  submittingLabel: string;
  onCancel: () => void;
  onSubmit: (feedback: string) => Promise<void>;
}) {
  const [rootError, setRootError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<RejectValues>({
    resolver: zodResolver(rejectSchema),
    defaultValues: { feedback: initialFeedback },
    mode: "onTouched",
  });

  const feedback = useWatch({ control, name: "feedback" }) ?? "";

  const submit = async (values: RejectValues) => {
    setRootError(null);
    clearErrors();
    try {
      await onSubmit(values.feedback.trim());
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      const fieldErrors = error instanceof ApiError ? error.errors : [];
      let mapped = false;
      for (const item of fieldErrors) {
        if (item.path.split(".").pop() === "feedback") {
          setError("feedback", { type: "server", message: item.message });
          mapped = true;
        }
      }
      if (!mapped) {
        setRootError(
          getErrorMessage(
            error,
            "We couldn't save this verification decision. Please try again."
          )
        );
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit(submit)}
      noValidate
      className="space-y-3.5 rounded-xl border border-danger/25 bg-danger/[0.04] p-3.5"
    >
      <p className="text-xs leading-relaxed text-muted-foreground">
        Explain what needs to be corrected — for example, an unclear BMDC
        licence upload or a mismatched registration number. The doctor sees this
        feedback on their profile and can resubmit.
      </p>

      {rootError ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{rootError}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="reject-feedback">
          Feedback for the doctor <span className="text-danger">*</span>
        </Label>
        <Textarea
          id="reject-feedback"
          rows={4}
          maxLength={500}
          placeholder="e.g. The BMDC licence image is blurry and the registration number doesn't match. Please upload a clear photo of the certificate."
          className="resize-y bg-surface"
          disabled={pending}
          aria-invalid={errors.feedback ? true : undefined}
          aria-describedby={
            errors.feedback
              ? "reject-feedback-error reject-feedback-count"
              : "reject-feedback-count"
          }
          {...register("feedback")}
        />
        <div className="flex items-start justify-between gap-3">
          {errors.feedback?.message ? (
            <p
              id="reject-feedback-error"
              role="alert"
              className="text-xs font-medium text-danger"
            >
              {errors.feedback.message}
            </p>
          ) : (
            <span />
          )}
          <p
            id="reject-feedback-count"
            className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground"
          >
            {feedback.length}/500
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="submit"
          size="sm"
          variant="destructive"
          disabled={pending}
          aria-busy={pending || undefined}
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              {submittingLabel}
            </>
          ) : (
            <>
              <XCircle className="size-4" aria-hidden="true" />
              {submitLabel}
            </>
          )}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onCancel}
          disabled={pending}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* Review dialog                                                               */
/* -------------------------------------------------------------------------- */

interface AdminDoctorReviewDialogProps {
  initial: AdminDoctor;
  onClose: () => void;
}

/**
 * Full verification file for one doctor: BMDC licence preview, approval /
 * rejection with feedback, verified badge toggle and account suspension.
 */
export function AdminDoctorReviewDialog({
  initial,
  onClose,
}: AdminDoctorReviewDialogProps) {
  const queryClient = useQueryClient();
  const [doctor, setDoctor] = React.useState<AdminDoctor>(initial);
  const [rejectMode, setRejectMode] = React.useState(false);
  const [confirmSuspend, setConfirmSuspend] = React.useState(false);

  const status = normalizeVerificationStatus(
    doctor.doctorProfile?.verificationStatus
  );
  const feedback = doctor.doctorProfile?.verificationFeedback?.trim() ?? "";
  const licenseUrl = doctor.doctorProfile?.licenseDocumentUrl?.trim() ?? "";
  const safeLicenseUrl = getSafeDocumentUrl(licenseUrl);
  const licenseNumber =
    doctor.doctorProfile?.licenseNumber?.trim() ||
    doctor.licenseNumber?.trim() ||
    "";
  const departmentName = doctor.department?.name ?? "Unassigned department";
  const experience = Number(doctor.experienceYears);
  const conditions = Array.isArray(doctor.conditionsTreated)
    ? doctor.conditionsTreated.filter(
        (item): item is string => typeof item === "string" && item.trim() !== ""
      )
    : [];

  const refreshAfterChange = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin"] }),
      queryClient.invalidateQueries({ queryKey: ["doctors"] }),
      queryClient.invalidateQueries({ queryKey: ["doctor"] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics("admin") }),
    ]);
  };

  const verifyMutation = useMutation({
    mutationFn: (input: { status: "approved" | "rejected"; feedback?: string }) =>
      apiFetch<unknown>(
        `/admin/doctors/${encodeURIComponent(doctor._id)}/verify`,
        {
          method: "PATCH",
          body: input.feedback
            ? { status: input.status, feedback: input.feedback }
            : { status: input.status },
        }
      ),
  });

  const badgeMutation = useMutation({
    mutationFn: (verifiedBadge: boolean) =>
      apiFetch<unknown>(
        `/admin/doctors/${encodeURIComponent(doctor._id)}/badge`,
        {
          method: "PATCH",
          body: { verifiedBadge },
        }
      ),
  });

  const suspendMutation = useMutation({
    mutationFn: (isSuspended: boolean) =>
      apiFetch<unknown>(
        `/admin/users/${encodeURIComponent(doctor._id)}/suspend`,
        {
          method: "PATCH",
          body: { isSuspended },
        }
      ),
  });

  const verifyPending = verifyMutation.isPending;
  const badgePending = badgeMutation.isPending;
  const suspendPending = suspendMutation.isPending;
  const anyPending = verifyPending || badgePending || suspendPending;
  const approving =
    verifyPending && verifyMutation.variables?.status === "approved";

  const handleApprove = async () => {
    if (anyPending) return;
    try {
      await verifyMutation.mutateAsync({ status: "approved" });
      setDoctor((previous) => ({
        ...previous,
        doctorProfile: {
          ...previous.doctorProfile,
          verificationStatus: "approved",
          verificationFeedback: undefined,
        },
      }));
      setRejectMode(false);
      toast.success("Doctor approved — profile is now listed publicly.");
      void refreshAfterChange();
    } catch (error) {
      toastApiError(
        error,
        "We couldn't approve this doctor. Please try again."
      );
    }
  };

  const handleReject = async (reason: string) => {
    const wasRejected = status === "rejected";
    await verifyMutation.mutateAsync({ status: "rejected", feedback: reason });
    setDoctor((previous) => ({
      ...previous,
      doctorProfile: {
        ...previous.doctorProfile,
        verificationStatus: "rejected",
        verificationFeedback: reason,
      },
    }));
    setRejectMode(false);
    toast.success(
      wasRejected
        ? "Rejection feedback updated."
        : "Verification rejected — the doctor can see your feedback."
    );
    void refreshAfterChange();
  };

  const handleBadge = async (verifiedBadge: boolean) => {
    if (anyPending) return;
    try {
      await badgeMutation.mutateAsync(verifiedBadge);
      setDoctor((previous) => ({ ...previous, verifiedBadge }));
      toast.success(
        verifiedBadge
          ? "Verified badge enabled on this profile."
          : "Verified badge removed from this profile."
      );
      void refreshAfterChange();
    } catch (error) {
      toastApiError(
        error,
        "We couldn't update the verified badge. Please try again."
      );
    }
  };

  const handleSuspend = async (isSuspended: boolean) => {
    if (anyPending) return;
    try {
      await suspendMutation.mutateAsync(isSuspended);
      setDoctor((previous) => ({ ...previous, isSuspended }));
      setConfirmSuspend(false);
      toast.success(
        isSuspended
          ? "Doctor account suspended."
          : "Doctor account restored."
      );
      void refreshAfterChange();
    } catch (error) {
      toastApiError(
        error,
        isSuspended
          ? "We couldn't suspend this account. Please try again."
          : "We couldn't restore this account. Please try again."
      );
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !anyPending) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-start gap-3.5">
            <UserAvatar
              src={doctor.image}
              name={doctor.name}
              className="size-14"
              textClassName="text-base"
              sizes="112px"
            />
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                Verification file
              </span>
              <DialogTitle className="mt-0.5 truncate">
                {doctor.name || "Unnamed doctor"}
              </DialogTitle>
              <DialogDescription className="mt-0.5 truncate text-xs">
                {doctor.email || "No email on file"} · {departmentName}
              </DialogDescription>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <VerificationStatusBadge status={status} />
                {status === "approved" && doctor.verifiedBadge ? (
                  <span className="inline-flex w-fit items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold leading-5 text-emerald-700 dark:text-emerald-300">
                    <BadgeCheck className="size-3.5" aria-hidden="true" />
                    Verified badge on
                  </span>
                ) : null}
                {doctor.isSuspended ? (
                  <span className="inline-flex w-fit items-center gap-1 rounded-full border border-rose-500/25 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold leading-5 text-rose-700 dark:text-rose-300">
                    <Ban className="size-3.5" aria-hidden="true" />
                    Account suspended
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </DialogHeader>

        {/* Profile summary */}
        <ReviewPanel title="Profile summary" icon={BadgeCheck}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs">
            <div className="min-w-0">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Department
              </dt>
              <dd className="mt-1 font-semibold text-foreground">
                {departmentName}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Experience
              </dt>
              <dd className="mt-1 font-semibold text-foreground">
                {Number.isFinite(experience) && experience > 0
                  ? `${experience} year${experience === 1 ? "" : "s"}`
                  : "Not specified"}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Consultation fee
              </dt>
              <dd className="mt-1 font-semibold tabular-nums text-foreground">
                {formatTaka(doctor.fee)}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Patient rating
              </dt>
              <dd className="mt-1">
                <RatingStars
                  rating={Number(doctor.ratingAvg) || 0}
                  count={Number(doctor.ratingCount) || 0}
                  starClassName="size-3"
                />
              </dd>
            </div>
            <div className="col-span-2 min-w-0">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Clinic &amp; location
              </dt>
              <dd className="mt-1 flex items-start gap-1.5 font-medium leading-relaxed text-foreground">
                <MapPin
                  className="mt-0.5 size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>
                  {doctor.clinicName || "Clinic not specified"}
                  {doctor.location ? ` · ${doctor.location}` : ""}
                </span>
              </dd>
            </div>
            <div className="col-span-2 min-w-0">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Contact
              </dt>
              <dd className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-medium text-foreground">
                {doctor.email ? (
                  <a
                    href={`mailto:${doctor.email}`}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-sm outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <Mail
                      className="size-3.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span className="truncate">{doctor.email}</span>
                  </a>
                ) : null}
                {doctor.phone ? (
                  <a
                    href={`tel:${doctor.phone}`}
                    className="inline-flex items-center gap-1.5 rounded-sm outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <Phone
                      className="size-3.5 text-primary"
                      aria-hidden="true"
                    />
                    {doctor.phone}
                  </a>
                ) : null}
                {!doctor.email && !doctor.phone ? (
                  <span className="text-muted-foreground">
                    No contact details on file.
                  </span>
                ) : null}
              </dd>
            </div>
            <div className="col-span-2 min-w-0">
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Conditions treated
              </dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {conditions.length > 0 ? (
                  conditions.map((condition) => (
                    <span
                      key={condition}
                      className="inline-flex rounded-full border border-border/80 bg-surface px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                    >
                      {condition}
                    </span>
                  ))
                ) : (
                  <span className="font-normal text-muted-foreground">
                    No conditions listed.
                  </span>
                )}
              </dd>
            </div>
            <div className="col-span-2 text-[11px] text-muted-foreground">
              Account created{" "}
              {formatDateValue(doctor.createdAt, "d MMM yyyy")}
            </div>
          </dl>
        </ReviewPanel>

        {/* Licence document */}
        <ReviewPanel
          title="BMDC licence document"
          icon={FileText}
          action={
            safeLicenseUrl ? (
              <a
                href={safeLicenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-primary underline-offset-4 outline-none transition-colors hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                Open in new tab
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            ) : undefined
          }
        >
          <p className="text-xs text-muted-foreground">
            Licence number:{" "}
            <span className="font-mono text-[11px] font-semibold text-foreground">
              {licenseNumber || "Not provided"}
            </span>
          </p>

          <div className="mt-3">
            {!licenseUrl ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-500/40 bg-amber-500/[0.05] px-4 py-7 text-center">
                <AlertCircle
                  className="size-6 text-amber-600 dark:text-amber-300"
                  aria-hidden="true"
                />
                <p className="mt-2 text-sm font-semibold text-foreground">
                  No licence document uploaded
                </p>
                <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                  Ask the doctor to upload their BMDC licence from Profile →
                  Professional credentials before approving this application.
                </p>
              </div>
            ) : !safeLicenseUrl ? (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/[0.05] px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                <AlertCircle
                  className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-300"
                  aria-hidden="true"
                />
                <span>
                  The saved licence link isn&apos;t a valid web or image address,
                  so it can&apos;t be previewed here. Ask the doctor to re-upload
                  their document.
                </span>
              </div>
            ) : isPdfDocumentUrl(safeLicenseUrl) ? (
              <div className="flex flex-col gap-3 rounded-xl border border-border/70 bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                    aria-hidden="true"
                  >
                    <FileText className="size-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      Licence document (PDF)
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Opens in a new tab so you can inspect the certificate.
                    </p>
                  </div>
                </div>
                <Button asChild variant="outline" size="sm">
                  <a
                    href={safeLicenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink aria-hidden="true" />
                    Open licence PDF
                  </a>
                </Button>
              </div>
            ) : (
              <a
                href={safeLicenseUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open the BMDC licence document for ${doctor.name} in a new tab`}
                className="group relative block h-56 w-full overflow-hidden rounded-xl border border-border/80 bg-surface outline-none transition-colors hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring/60 sm:h-64"
              >
                <SafeImage
                  src={safeLicenseUrl}
                  alt={`BMDC licence document uploaded by ${doctor.name}`}
                  fill
                  sizes="(max-width: 768px) 90vw, 640px"
                  className="object-contain p-2 transition-transform duration-300 group-hover:scale-[1.01]"
                />
                <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full border border-border/70 bg-surface/95 px-2.5 py-1 text-[11px] font-semibold text-foreground shadow-sm">
                  <ExternalLink className="size-3" aria-hidden="true" />
                  Open full size
                </span>
              </a>
            )}
          </div>
        </ReviewPanel>

        {/* Verification decision */}
        <ReviewPanel title="Verification decision" icon={ShieldCheck}>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {VERIFICATION_COPY[status]}
          </p>

          {status === "rejected" && feedback ? (
            <p className="mt-3 rounded-xl border border-rose-500/20 bg-rose-500/[0.04] px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              <MessageSquare
                className="mr-1.5 inline size-3.5 text-rose-600 dark:text-rose-300"
                aria-hidden="true"
              />
              <span className="font-semibold text-foreground">
                Feedback shared with the doctor:{" "}
              </span>
              {truncateText(feedback, 320)}
            </p>
          ) : null}

          <div className="mt-3.5">
            {rejectMode ? (
              <RejectDoctorForm
                key={`${status}-${feedback}`}
                initialFeedback={status === "rejected" ? feedback : ""}
                pending={verifyPending}
                submitLabel={
                  status === "rejected"
                    ? "Update feedback"
                    : "Reject application"
                }
                submittingLabel={
                  status === "rejected"
                    ? "Updating feedback…"
                    : "Rejecting application…"
                }
                onCancel={() => {
                  if (!verifyPending) setRejectMode(false);
                }}
                onSubmit={handleReject}
              />
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {status !== "approved" ? (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => void handleApprove()}
                    disabled={anyPending}
                    aria-busy={approving || undefined}
                  >
                    {approving ? (
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                    )}
                    {approving ? "Approving…" : "Approve doctor"}
                  </Button>
                ) : null}

                {status === "rejected" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setRejectMode(true)}
                    disabled={anyPending}
                  >
                    <MessageSquare className="size-4" aria-hidden="true" />
                    Update rejection feedback
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger/[0.06] hover:text-danger"
                    onClick={() => setRejectMode(true)}
                    disabled={anyPending}
                  >
                    <XCircle className="size-4" aria-hidden="true" />
                    {status === "pending"
                      ? "Reject application"
                      : "Reject / revoke approval"}
                  </Button>
                )}
              </div>
            )}
          </div>
        </ReviewPanel>

        {/* Visibility & access */}
        <ReviewPanel title="Visibility & access" icon={Ban}>
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-4 rounded-xl border border-border/70 bg-surface p-3.5">
              <div className="min-w-0">
                <Label
                  htmlFor="doctor-verified-badge"
                  className="text-sm font-semibold text-foreground"
                >
                  Verified badge
                </Label>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Show the verified check on this doctor&apos;s public profile
                  and cards. Approved doctors with checked licences are usually
                  badged.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 pt-0.5">
                {badgePending ? (
                  <Loader2
                    className="size-4 animate-spin text-primary"
                    aria-hidden="true"
                  />
                ) : null}
                <Switch
                  id="doctor-verified-badge"
                  checked={Boolean(doctor.verifiedBadge)}
                  onCheckedChange={(checked) => void handleBadge(checked)}
                  disabled={anyPending}
                  aria-label="Toggle verified badge"
                />
              </div>
            </div>

            <div className="rounded-xl border border-border/70 bg-surface p-3.5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    Account access
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {doctor.isSuspended
                      ? "This account is suspended. The doctor can't sign in until you restore it."
                      : "Suspend the account to block sign-in immediately if there's a credential or conduct concern."}
                  </p>
                </div>
                {doctor.isSuspended ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleSuspend(false)}
                    disabled={anyPending}
                    aria-busy={
                      suspendPending &&
                      suspendMutation.variables === false
                        ? true
                        : undefined
                    }
                  >
                    {suspendPending && suspendMutation.variables === false ? (
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <RotateCcw className="size-4" aria-hidden="true" />
                    )}
                    {suspendPending && suspendMutation.variables === false
                      ? "Restoring…"
                      : "Restore account"}
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="border-danger/25 text-danger hover:border-danger/40 hover:bg-danger/[0.06] hover:text-danger"
                    onClick={() => setConfirmSuspend(true)}
                    disabled={anyPending || confirmSuspend}
                  >
                    <Ban className="size-4" aria-hidden="true" />
                    Suspend account
                  </Button>
                )}
              </div>

              {confirmSuspend && !doctor.isSuspended ? (
                <Alert variant="destructive" className="mt-3.5">
                  <AlertCircle aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <AlertTitle>
                      Suspend {doctor.name || "this doctor"}&apos;s account?
                    </AlertTitle>
                    <AlertDescription>
                      <p>
                        The doctor will be blocked from signing in and their
                        existing sessions will stop working. You can restore the
                        account at any time.
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => void handleSuspend(true)}
                          disabled={anyPending}
                          aria-busy={suspendPending || undefined}
                        >
                          {suspendPending ? (
                            <Loader2
                              className="size-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <UserX className="size-4" aria-hidden="true" />
                          )}
                          {suspendPending
                            ? "Suspending…"
                            : "Yes, suspend account"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="border-current/30 bg-transparent text-current hover:bg-current/10 hover:text-current"
                          onClick={() => setConfirmSuspend(false)}
                          disabled={anyPending}
                        >
                          Keep active
                        </Button>
                      </div>
                    </AlertDescription>
                  </div>
                </Alert>
              ) : null}
            </div>
          </div>
        </ReviewPanel>

        <DialogFooter className="border-t border-border/70 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={anyPending}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
