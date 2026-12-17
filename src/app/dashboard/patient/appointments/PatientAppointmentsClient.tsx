"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Plus,
  Search,
  Star,
  XCircle,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Pagination } from "@/components/common/pagination";
import { UserAvatar } from "@/components/common/user-avatar";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, apiFetch } from "@/lib/api";
import {
  getReviewServerSnapshot,
  getReviewStorageSnapshot,
  isActiveAppointmentStatus,
  isAppointmentPaid,
  isAppointmentReviewed,
  markLocallyReviewedAppointment,
  parseLocallyReviewedAppointments,
  sortAppointmentsAsc,
  subscribeReviewStorage,
} from "@/lib/appointments";
import { getErrorMessage } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import {
  cn,
  formatDateValue,
  formatRelativeDayLabel,
  formatTaka,
  formatTime,
} from "@/lib/utils";
import type { Appointment, AppointmentsResponse } from "@/types/api";
import { PatientAppointmentCard } from "./PatientAppointmentCard";

type AppointmentTab = "upcoming" | "completed" | "cancelled";

const PAGE_SIZE = 6;

function parseTab(value: string | null): AppointmentTab {
  return value === "completed" || value === "cancelled" ? value : "upcoming";
}

/* -------------------------------------------------------------------------- */
/* Skeletons                                                                   */
/* -------------------------------------------------------------------------- */

function AppointmentCardSkeleton() {
  return (
    <div
      className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      aria-hidden="true"
    >
      <div className="flex items-start gap-3.5">
        <Skeleton className="size-[58px] shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1 space-y-2.5">
          <Skeleton className="h-5 w-44 max-w-full" />
          <Skeleton className="h-3.5 w-56 max-w-full" />
          <div className="flex gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
        </div>
      </div>
      <Skeleton className="mt-4 h-[74px] w-full rounded-xl" />
      <div className="mt-4 flex gap-2 border-t border-border/70 pt-4">
        <Skeleton className="h-9 w-28 rounded-lg" />
        <Skeleton className="h-9 w-32 rounded-lg" />
      </div>
    </div>
  );
}

/** Suspense fallback while the search-param aware page boots. */
export function PatientAppointmentsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading appointments">
      <div className="mb-7 space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-9 w-64 max-w-full" />
        <Skeleton className="h-4 w-[26rem] max-w-full" />
      </div>
      <Skeleton className="mb-5 h-11 w-full max-w-sm rounded-xl" />
      <div className="grid auto-rows-fr gap-4 xl:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <AppointmentCardSkeleton key={index} />
        ))}
      </div>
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
    .min(3, "Tell us briefly why you're cancelling (at least 3 characters).")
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
  const paid = isAppointmentPaid(appointment);
  const dateLabel = `${formatRelativeDayLabel(appointment.date)}, ${formatDateValue(
    appointment.date,
    "d MMM yyyy"
  )}`;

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
        if (item.path.split(".")[0] === "reason") {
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
            <XCircle className="size-5" aria-hidden="true" />
          </span>
          <DialogTitle>Cancel this appointment?</DialogTitle>
          <DialogDescription>
            Cancelling releases your slot back to the specialist&apos;s schedule.
            You&apos;ll need to book a new slot if you change your mind.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5">
          <UserAvatar
            src={appointment.doctor?.image}
            name={appointment.doctor?.name}
            className="size-10"
          />
          <div className="min-w-0 text-xs leading-relaxed">
            <p className="text-sm font-semibold text-foreground">
              {appointment.doctor?.name ?? "Specialist"}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              {dateLabel} · {formatTime(appointment.startTime)} –{" "}
              {formatTime(appointment.endTime)}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              {appointment.doctor?.department?.name ?? "Specialist"} ·{" "}
              {formatTaka(appointment.fee)}
            </p>
          </div>
        </div>

        {paid ? (
          <Alert variant="warning">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>
              This consultation is already paid. Cancelling releases the slot —
              any eligible refund is reviewed by Vonmed support.
            </AlertDescription>
          </Alert>
        ) : null}

        {rootError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cancel-reason">
              Reason for cancelling <span className="text-danger">*</span>
            </Label>
            <Textarea
              id="cancel-reason"
              rows={3}
              maxLength={300}
              placeholder="e.g. My schedule changed or I'm feeling better."
              className="resize-y"
              disabled={pending}
              aria-invalid={errors.reason ? true : undefined}
              aria-describedby={
                errors.reason ? "cancel-reason-error cancel-reason-count" : "cancel-reason-count"
              }
              {...register("reason")}
            />
            <div className="flex items-start justify-between gap-3">
              {errors.reason?.message ? (
                <p
                  id="cancel-reason-error"
                  role="alert"
                  className="text-xs font-medium text-danger"
                >
                  {errors.reason.message}
                </p>
              ) : (
                <span />
              )}
              <p
                id="cancel-reason-count"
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
            <Button type="submit" variant="destructive" disabled={pending} aria-busy={pending}>
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Cancelling…
                </>
              ) : (
                <>
                  <XCircle className="size-4" aria-hidden="true" />
                  Confirm cancellation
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
/* Review dialog                                                               */
/* -------------------------------------------------------------------------- */

const reviewSchema = z.object({
  rating: z
    .number()
    .int()
    .min(1, "Choose a star rating from 1 to 5.")
    .max(5, "Rating can't be higher than 5 stars."),
  comment: z
    .string()
    .trim()
    .min(5, "Write at least 5 characters about your consultation.")
    .max(600, "Keep your review under 600 characters."),
});

type ReviewValues = z.infer<typeof reviewSchema>;

const RATING_VALUES = [1, 2, 3, 4, 5] as const;
const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

function ReviewAppointmentDialog({
  appointment,
  onClose,
  onReviewed,
}: {
  appointment: Appointment;
  onClose: () => void;
  onReviewed: (appointmentId: string) => void;
}) {
  const queryClient = useQueryClient();
  const [rootError, setRootError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 0, comment: "" },
    mode: "onTouched",
  });

  const rating = useWatch({ control, name: "rating" }) ?? 0;
  const comment = useWatch({ control, name: "comment" }) ?? "";

  const mutation = useMutation({
    mutationFn: (payload: {
      appointmentId: string;
      rating: number;
      comment: string;
    }) =>
      apiFetch<unknown>("/reviews", {
        method: "POST",
        body: payload,
      }),
  });

  const handleRatingKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    value: number
  ) => {
    let next = value;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      next = Math.min(5, value + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      next = Math.max(1, value - 1);
    } else if (event.key === "Home") {
      next = 1;
    } else if (event.key === "End") {
      next = 5;
    } else {
      return;
    }
    event.preventDefault();
    setValue("rating", next, { shouldValidate: true, shouldDirty: true });
    clearErrors("rating");
    const group = event.currentTarget.closest('[role="radiogroup"]');
    group
      ?.querySelector<HTMLButtonElement>(`[data-star="${next}"]`)
      ?.focus();
  };

  const onSubmit = async (values: ReviewValues) => {
    setRootError(null);
    clearErrors();
    try {
      await mutation.mutateAsync({
        appointmentId: appointment._id,
        rating: values.rating,
        comment: values.comment.trim(),
      });
      markLocallyReviewedAppointment(appointment._id);
      toast.success("Thank you — your review has been published.");
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["doctors"] });
      void queryClient.invalidateQueries({
        queryKey: ["doctor", appointment.doctor?._id],
      });
      onReviewed(appointment._id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        markLocallyReviewedAppointment(appointment._id);
        toast.info("You've already reviewed this consultation.");
        onReviewed(appointment._id);
        return;
      }
      if (error instanceof ApiError && error.handled) return;
      const fieldErrors = error instanceof ApiError ? error.errors : [];
      let mapped = false;
      for (const item of fieldErrors) {
        const field = item.path.split(".").pop();
        if (field === "rating" || field === "comment") {
          setError(field, { type: "server", message: item.message });
          mapped = true;
        }
      }
      if (!mapped) {
        setRootError(
          getErrorMessage(
            error,
            "We couldn't publish your review just now. Please try again."
          )
        );
      }
    }
  };

  const pending = mutation.isPending;
  const dateLabel = `${formatRelativeDayLabel(appointment.date)}, ${formatDateValue(
    appointment.date,
    "d MMM yyyy"
  )}`;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <span className="mb-1 inline-flex size-11 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-500">
            <Star className="size-5 fill-current" aria-hidden="true" />
          </span>
          <DialogTitle>How was your consultation?</DialogTitle>
          <DialogDescription>
            Your review helps other patients in Bangladesh choose the right
            specialist. It will appear publicly with your first name.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5">
          <UserAvatar
            src={appointment.doctor?.image}
            name={appointment.doctor?.name}
            className="size-10"
          />
          <div className="min-w-0 text-xs leading-relaxed">
            <p className="text-sm font-semibold text-foreground">
              {appointment.doctor?.name ?? "Specialist"}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              {appointment.doctor?.department?.name ?? "Specialist"}
              {appointment.doctor?.clinicName
                ? ` · ${appointment.doctor.clinicName}`
                : ""}
            </p>
            <p className="mt-0.5 text-muted-foreground">{dateLabel}</p>
          </div>
        </div>

        {rootError ? (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div className="space-y-2.5">
            <p id="review-rating-label" className="text-sm font-medium text-foreground">
              Your rating <span className="text-danger">*</span>
            </p>
            <div
              role="radiogroup"
              aria-labelledby="review-rating-label"
              aria-describedby={errors.rating ? "review-rating-error" : undefined}
              className="flex flex-wrap items-center gap-x-3 gap-y-2"
            >
              <div className="flex items-center gap-1">
                {RATING_VALUES.map((value) => {
                  const filled = rating >= value;
                  const checked = rating === value;
                  const tabIndex = checked || (rating === 0 && value === 1) ? 0 : -1;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      aria-label={`${value} star${value === 1 ? "" : "s"}`}
                      data-star={value}
                      tabIndex={tabIndex}
                      disabled={pending}
                      onClick={() => {
                        setValue("rating", value, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });
                        clearErrors("rating");
                      }}
                      onKeyDown={(event) => handleRatingKeyDown(event, value)}
                      className={cn(
                        "inline-flex size-10 items-center justify-center rounded-xl border outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60 disabled:cursor-not-allowed disabled:opacity-60",
                        filled
                          ? "border-amber-400/60 bg-amber-400/15 text-amber-500"
                          : "border-border bg-background text-muted-foreground hover:border-amber-400/50 hover:text-amber-500"
                      )}
                    >
                      <Star
                        className={cn("size-5", filled && "fill-current")}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
              <span
                className="text-sm font-medium text-muted-foreground"
                aria-live="polite"
              >
                {rating > 0
                  ? `${rating}/5 · ${RATING_LABELS[rating] ?? ""}`
                  : "Tap a star to rate"}
              </span>
            </div>
            {errors.rating?.message ? (
              <p id="review-rating-error" role="alert" className="text-xs font-medium text-danger">
                {errors.rating.message}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="review-comment">
              Your review <span className="text-danger">*</span>
            </Label>
            <Textarea
              id="review-comment"
              rows={4}
              maxLength={600}
              disabled={pending}
              placeholder="What went well? Was the doctor clear about your diagnosis and next steps?"
              className="resize-y"
              aria-invalid={errors.comment ? true : undefined}
              aria-describedby={
                errors.comment
                  ? "review-comment-error review-comment-count"
                  : "review-comment-count"
              }
              {...register("comment")}
            />
            <div className="flex items-start justify-between gap-3">
              {errors.comment?.message ? (
                <p
                  id="review-comment-error"
                  role="alert"
                  className="text-xs font-medium text-danger"
                >
                  {errors.comment.message}
                </p>
              ) : (
                <span />
              )}
              <p
                id="review-comment-count"
                className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground"
              >
                {comment.length}/600
              </p>
            </div>
          </div>

          <DialogFooter className="border-t border-border/70 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending} aria-busy={pending}>
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Publishing…
                </>
              ) : (
                <>
                  <Star className="size-4" aria-hidden="true" />
                  Publish review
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
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

export function PatientAppointmentsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();

  const activeTab = parseTab(searchParams.get("tab"));
  const [pageState, setPageState] = React.useState<{ tab: AppointmentTab; page: number }>({
    tab: activeTab,
    page: 1,
  });
  const page = pageState.tab === activeTab ? pageState.page : 1;

  const [cancelTarget, setCancelTarget] = React.useState<Appointment | null>(null);
  const [reviewTarget, setReviewTarget] = React.useState<Appointment | null>(null);
  const [sessionReviewed, setSessionReviewed] = React.useState<ReadonlySet<string>>(
    () => new Set()
  );
  const listTopRef = React.useRef<HTMLDivElement>(null);

  /* Server-backed fallback for "already reviewed" (survives refresh). */
  const reviewSnapshot = React.useSyncExternalStore(
    subscribeReviewStorage,
    getReviewStorageSnapshot,
    getReviewServerSnapshot
  );
  const locallyReviewed = React.useMemo(
    () => parseLocallyReviewedAppointments(reviewSnapshot),
    [reviewSnapshot]
  );

  const upcomingQuery = useQuery({
    queryKey: queryKeys.appointments("user", "upcoming", 1, "100"),
    queryFn: () =>
      apiFetch<AppointmentsResponse>("/appointments/mine?page=1&limit=100"),
    enabled: activeTab === "upcoming",
  });

  const historyQuery = useQuery({
    queryKey: queryKeys.appointments("user", activeTab, page, String(PAGE_SIZE)),
    queryFn: () =>
      apiFetch<AppointmentsResponse>(
        `/appointments/mine?status=${encodeURIComponent(activeTab)}&page=${page}&limit=${PAGE_SIZE}`
      ),
    enabled: activeTab !== "upcoming",
    placeholderData: keepPreviousData,
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiFetch<unknown>(`/appointments/${encodeURIComponent(id)}/cancel`, {
        method: "PATCH",
        body: { reason },
      }),
    onSuccess: () => {
      setCancelTarget(null);
      toast.success("Appointment cancelled.");
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      void queryClient.invalidateQueries({ queryKey: ["payments"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
      void queryClient.invalidateQueries({ queryKey: ["slots"] });
      void queryClient.invalidateQueries({ queryKey: ["doctors"] });
    },
  });

  const upcomingAll = React.useMemo(
    () =>
      sortAppointmentsAsc(
        (Array.isArray(upcomingQuery.data?.appointments)
          ? upcomingQuery.data.appointments
          : []
        ).filter((appointment) => isActiveAppointmentStatus(appointment.status))
      ),
    [upcomingQuery.data]
  );

  const upcomingTotalPages = Math.max(1, Math.ceil(upcomingAll.length / PAGE_SIZE));
  const safeUpcomingPage = Math.min(Math.max(1, page), upcomingTotalPages);

  const upcomingPageItems = React.useMemo(
    () =>
      upcomingAll.slice(
        (safeUpcomingPage - 1) * PAGE_SIZE,
        safeUpcomingPage * PAGE_SIZE
      ),
    [upcomingAll, safeUpcomingPage]
  );

  const historyItems = React.useMemo(
    () =>
      Array.isArray(historyQuery.data?.appointments)
        ? historyQuery.data.appointments
        : [],
    [historyQuery.data]
  );

  const items = activeTab === "upcoming" ? upcomingPageItems : historyItems;
  const activeQuery = activeTab === "upcoming" ? upcomingQuery : historyQuery;
  const totalPages =
    activeTab === "upcoming"
      ? upcomingTotalPages
      : Math.max(1, historyQuery.data?.meta?.totalPages ?? 1);
  const currentPage = activeTab === "upcoming" ? safeUpcomingPage : page;
  const totalCount =
    activeTab === "upcoming"
      ? upcomingAll.length
      : historyQuery.data?.meta?.total ?? items.length;
  const rangeStart = items.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const rangeEnd = items.length === 0 ? 0 : rangeStart + items.length - 1;
  const isLoading = activeQuery.isPending;
  const isError = activeQuery.isError;

  const handleTabChange = (value: string) => {
    const next = parseTab(value);
    if (next === activeTab) return;
    setPageState({ tab: next, page: 1 });
    const params = new URLSearchParams(searchParams.toString());
    if (next === "upcoming") params.delete("tab");
    else params.set("tab", next);
    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  };

  const handlePageChange = (nextPage: number) => {
    setPageState({ tab: activeTab, page: nextPage });
    if (listTopRef.current) {
      const reduceMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      listTopRef.current.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  const handleCancelConfirm = async (reason: string) => {
    if (!cancelTarget) return;
    await cancelMutation.mutateAsync({ id: cancelTarget._id, reason });
  };

  const handleReviewed = (appointmentId: string) => {
    setSessionReviewed((previous) => {
      const next = new Set(previous);
      next.add(appointmentId);
      return next;
    });
    setReviewTarget(null);
  };

  return (
    <div>
      <DashboardPageHeader
        eyebrow="My care"
        title="My Appointments"
        icon={CalendarDays}
        description="Track upcoming consultations, download invoices and prescriptions, cancel a booking, or review a completed visit."
        actions={
          <Button asChild>
            <Link href="/doctors">
              <Plus aria-hidden="true" />
              Book appointment
            </Link>
          </Button>
        }
      />

      {/* Tabs + count */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList aria-label="Filter appointments by status">
            <TabsTrigger value="upcoming">
              <CalendarDays aria-hidden="true" />
              Upcoming
            </TabsTrigger>
            <TabsTrigger value="completed">
              <CheckCircle2 aria-hidden="true" />
              Completed
            </TabsTrigger>
            <TabsTrigger value="cancelled">
              <XCircle aria-hidden="true" />
              Cancelled
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {!isLoading && !isError && items.length > 0 ? (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            Showing {rangeStart}–{rangeEnd} of {totalCount}{" "}
            {activeTab === "upcoming"
              ? "upcoming"
              : activeTab === "completed"
                ? "completed"
                : "cancelled"}{" "}
            appointment{totalCount === 1 ? "" : "s"}
          </p>
        ) : null}
      </div>

      <div ref={listTopRef} className="scroll-mt-24">
        {isError ? (
          <ErrorState
            title="We couldn't load your appointments"
            message="Your appointment list is temporarily unavailable. Please check your connection and try again."
            onRetry={() => void activeQuery.refetch()}
            retrying={activeQuery.isFetching}
          />
        ) : isLoading ? (
          <div
            className="grid auto-rows-fr gap-4 xl:grid-cols-2"
            aria-busy="true"
            aria-label="Loading appointments"
          >
            {Array.from({ length: 4 }).map((_, index) => (
              <AppointmentCardSkeleton key={index} />
            ))}
          </div>
        ) : items.length === 0 ? (
          activeTab === "upcoming" ? (
            <EmptyState
              icon={CalendarDays}
              title="No upcoming consultations"
              description="Book a BMDC-verified specialist for an online or in-clinic visit that fits your schedule — your upcoming visits will appear here."
              action={
                <Button asChild>
                  <Link href="/doctors">
                    <Search aria-hidden="true" />
                    Find a specialist
                  </Link>
                </Button>
              }
            />
          ) : activeTab === "completed" ? (
            <EmptyState
              icon={CheckCircle2}
              title="No completed consultations yet"
              description="Once a consultation is marked completed, you'll be able to download your prescription, invoice and leave a review here."
              action={
                <Button variant="outline" onClick={() => handleTabChange("upcoming")}>
                  View upcoming appointments
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={XCircle}
              title="No cancelled appointments"
              description="Any consultation you cancel will be kept here with its reason, so your records stay complete."
              action={
                <Button variant="outline" onClick={() => handleTabChange("upcoming")}>
                  View upcoming appointments
                </Button>
              }
            />
          )
        ) : (
          <>
            <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
              {activeTab === "upcoming"
                ? "Sorted by the soonest date. You can cancel a pending or confirmed booking before the consultation starts."
                : activeTab === "completed"
                  ? "Completed visits stay in your history. Download prescriptions and invoices, or share a review."
                  : "Cancelled bookings are kept for your records along with the reason provided."}
            </p>
            <div className="grid auto-rows-fr gap-4 xl:grid-cols-2">
              {items.map((appointment) => (
                <PatientAppointmentCard
                  key={appointment._id}
                  appointment={appointment}
                  reviewed={
                    sessionReviewed.has(appointment._id) ||
                    isAppointmentReviewed(appointment, locallyReviewed)
                  }
                  onCancel={setCancelTarget}
                  onReview={setReviewTarget}
                />
              ))}
            </div>

            <Pagination
              page={currentPage}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              disabled={activeQuery.isFetching}
              className="mt-7"
            />
          </>
        )}
      </div>

      {cancelTarget ? (
        <CancelAppointmentDialog
          key={cancelTarget._id}
          appointment={cancelTarget}
          pending={cancelMutation.isPending}
          onClose={() => {
            if (!cancelMutation.isPending) setCancelTarget(null);
          }}
          onConfirm={handleCancelConfirm}
        />
      ) : null}

      {reviewTarget ? (
        <ReviewAppointmentDialog
          key={reviewTarget._id}
          appointment={reviewTarget}
          onClose={() => {
            if (reviewTarget) setReviewTarget(null);
          }}
          onReviewed={handleReviewed}
        />
      ) : null}
    </div>
  );
}
