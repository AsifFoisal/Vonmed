"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Banknote,
  Bookmark,
  BookmarkCheck,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileHeart,
  Loader2,
  MapPin,
  MessageSquareQuote,
  RefreshCw,
  ShieldCheck,
  UserRound,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { RatingStars } from "@/components/common/rating-stars";
import { SafeImage } from "@/components/common/safe-image";
import { ModeBadge } from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useSavedDoctors } from "@/hooks/use-saved-doctors";
import { extractAppointmentId } from "@/lib/adapters";
import { ApiError, apiFetch } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import { buildLoginUrl } from "@/lib/session";
import { dashboardPathForRole } from "@/lib/roles";
import {
  cn,
  formatDateValue,
  formatRelativeDayLabel,
  formatShortDay,
  formatTaka,
  formatTime,
  getInitials,
  parseDateSafe,
  timeToMinutes,
  toISODate,
} from "@/lib/utils";
import type {
  DoctorDetail,
  DoctorDetailResponse,
  Review,
  Slot,
  SlotsResponse,
} from "@/types/api";

interface DateGroup {
  date: string;
  slots: Slot[];
}

function slotDateKey(value: string): string {
  const parsed = parseDateSafe(value);
  return parsed ? toISODate(parsed) : value;
}

function DoctorPortrait({
  doctor,
  className,
}: {
  doctor: Pick<DoctorDetail, "name" | "image">;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-3xl bg-primary/10 font-display text-2xl font-extrabold text-primary ring-4 ring-surface sm:size-28 sm:text-3xl",
        className
      )}
      aria-hidden="true"
    >
      {getInitials(doctor.name)}
      <SafeImage
        src={doctor.image}
        alt=""
        fill
        sizes="112px"
        className="object-cover"
      />
    </span>
  );
}

function AvailabilitySkeleton() {
  return (
    <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6" aria-hidden="true">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="mt-2 h-4 w-64" />
      <div className="mt-5 flex gap-2 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-16 w-[74px] shrink-0 rounded-2xl" />
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-[68px] rounded-xl" />
        ))}
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="container-page py-8 sm:py-10" aria-busy="true" aria-label="Loading specialist profile">
      <Skeleton className="h-4 w-56" />
      <div className="mt-5 overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <Skeleton className="h-28 w-full rounded-none sm:h-32" />
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:p-7">
          <Skeleton className="-mt-16 size-24 shrink-0 rounded-3xl ring-4 ring-surface sm:-mt-20 sm:size-28" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-80 max-w-full" />
            <div className="flex flex-wrap gap-2 pt-1">
              <Skeleton className="h-9 w-28 rounded-xl" />
              <Skeleton className="h-9 w-36 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <AvailabilitySkeleton />
          <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
            <Skeleton className="h-5 w-36" />
            <div className="mt-4 space-y-2.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        </div>
        <div className="rounded-card border border-border bg-surface p-5 shadow-card">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-3 h-9 w-32" />
          <div className="mt-5 space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <Skeleton className="mt-6 h-11 w-full rounded-xl" />
          <Skeleton className="mt-2.5 h-11 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function DoctorDetailClient({ doctorId }: { doctorId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, loading: authLoading } = useAuth();
  const { isSaved, toggleSaved } = useSavedDoctors();

  const [manualDate, setManualDate] = React.useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = React.useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [symptoms, setSymptoms] = React.useState("");
  const [bookingError, setBookingError] = React.useState<string | null>(null);
  const [showAllReviews, setShowAllReviews] = React.useState(false);

  const doctorQuery = useQuery({
    queryKey: queryKeys.doctor(doctorId),
    queryFn: () =>
      apiFetch<DoctorDetailResponse>(`/doctors/${encodeURIComponent(doctorId)}`),
    staleTime: 60_000,
  });

  const slotsQuery = useQuery({
    queryKey: queryKeys.slots(doctorId),
    queryFn: () =>
      apiFetch<SlotsResponse>(`/doctors/${encodeURIComponent(doctorId)}/slots`),
    staleTime: 30_000,
  });

  const createMutation = useMutation({
    mutationFn: (payload: { slotId: string; symptoms?: string }) =>
      apiFetch<unknown>("/appointments", { method: "POST", body: payload }),
  });

  const doctor = doctorQuery.data?.doctor ?? null;
  const reviews = React.useMemo(
    () => doctorQuery.data?.reviews ?? [],
    [doctorQuery.data]
  );
  const slots = React.useMemo(
    () => slotsQuery.data?.slots ?? [],
    [slotsQuery.data]
  );

  const grouped = React.useMemo<DateGroup[]>(() => {
    const map = new Map<string, Slot[]>();
    for (const slot of slots) {
      const key = slotDateKey(slot.date);
      const list = map.get(key) ?? [];
      list.push(slot);
      map.set(key, list);
    }
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, list]) => ({
        date,
        slots: [...list].sort(
          (a, b) => (timeToMinutes(a.startTime) ?? 0) - (timeToMinutes(b.startTime) ?? 0)
        ),
      }));
  }, [slots]);

  const defaultDate = React.useMemo(() => {
    const withOpen = grouped.find((group) =>
      group.slots.some((slot) => slot.status === "open")
    );
    return withOpen?.date ?? grouped[0]?.date ?? null;
  }, [grouped]);

  const activeDate =
    manualDate && grouped.some((group) => group.date === manualDate)
      ? manualDate
      : defaultDate;

  const activeSlots =
    grouped.find((group) => group.date === activeDate)?.slots ?? [];

  const selectedSlot = React.useMemo(() => {
    if (!selectedSlotId) return null;
    const match = slots.find((slot) => slot._id === selectedSlotId);
    if (!match || match.status !== "open") return null;
    if (activeDate && slotDateKey(match.date) !== activeDate) return null;
    return match;
  }, [selectedSlotId, slots, activeDate]);

  const openCountForDate = (group: DateGroup) =>
    group.slots.filter((slot) => slot.status === "open").length;

  const isPatient = user?.role === "user";
  const saved = isSaved(doctorId);
  const needsLogin = !authLoading && !user;

  const redirectToLogin = () => {
    router.push(buildLoginUrl(`/doctors/${doctorId}`));
  };

  const scrollToAvailability = () => {
    document.getElementById("availability")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handlePrimaryAction = () => {
    if (authLoading) return;
    if (!user) {
      toast.info("Sign in as a patient to book a consultation.");
      redirectToLogin();
      return;
    }
    if (user.role !== "user") {
      toast.info("Only patient accounts can book consultations.");
      return;
    }
    if (!selectedSlot) {
      scrollToAvailability();
      return;
    }
    setBookingError(null);
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!doctor || authLoading) return;
    if (!user) {
      toast.info("Sign in as a patient to save specialists.");
      redirectToLogin();
      return;
    }
    if (user.role !== "user") {
      toast.info("Only patient accounts can save specialists.");
      return;
    }
    toggleSaved(doctor);
  };

  const handleConfirmBooking = async () => {
    if (!selectedSlot) return;
    setBookingError(null);
    try {
      const data = await createMutation.mutateAsync({
        slotId: selectedSlot._id,
        symptoms: symptoms.trim() ? symptoms.trim() : undefined,
      });
      const appointmentId = extractAppointmentId(data);
      if (!appointmentId) {
        setBookingError(
          "Vonmed didn't return an appointment reference. Please check My Appointments before trying again."
        );
        void queryClient.invalidateQueries({ queryKey: queryKeys.slots(doctorId) });
        return;
      }
      toast.success("Slot held — complete payment to confirm your booking.");
      setDialogOpen(false);
      void queryClient.invalidateQueries({ queryKey: queryKeys.slots(doctorId) });
      router.push(`/checkout/${appointmentId}`);
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      setBookingError(
        getErrorMessage(error, "We couldn't book this slot. Please try again.")
      );
      if (error instanceof ApiError && error.status === 409) {
        void slotsQuery.refetch();
      }
    }
  };

  /* ----------------------------- loading / errors ---------------------------- */

  if (doctorQuery.isPending) {
    return <DetailSkeleton />;
  }

  if (doctorQuery.isError) {
    const status = doctorQuery.error instanceof ApiError ? doctorQuery.error.status : 0;
    if (status === 404 || status === 400) {
      return (
        <div className="container-page py-16 sm:py-20">
          <div className="mx-auto max-w-xl">
            <EmptyState
              icon={UserRound}
              title="We couldn't find that specialist"
              description="The profile may have been moved or is no longer listed. Browse our verified specialists to find the right doctor."
              action={
                <Button asChild>
                  <Link href="/doctors">
                    <ArrowLeft className="size-4" aria-hidden="true" />
                    Browse specialists
                  </Link>
                </Button>
              }
            />
          </div>
        </div>
      );
    }
    return (
      <div className="container-page py-16 sm:py-20">
        <div className="mx-auto max-w-xl">
          <ErrorState
            title="We couldn't load this specialist"
            message="The profile is temporarily unavailable. Please check your connection and try again."
            onRetry={() => void doctorQuery.refetch()}
            retrying={doctorQuery.isFetching}
          />
        </div>
      </div>
    );
  }

  if (!doctor) {
    return null;
  }

  const conditions = Array.isArray(doctor.conditionsTreated) ? doctor.conditionsTreated : [];
  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 4);
  const displayFee = selectedSlot?.fee ?? doctor.fee;
  const bookingDisabled = createMutation.isPending;

  return (
    <>
      <div className="border-b border-border bg-surface/50">
        <div className="container-page py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/"
              className="rounded-md transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href="/doctors"
              className="rounded-md transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Find Specialists
            </Link>
            <span aria-hidden="true">/</span>
            <span className="truncate font-medium text-foreground">{doctor.name}</span>
          </nav>

          {/* Profile header */}
          <header className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
            <div className="hero-mesh relative h-24 sm:h-28">
              <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
            </div>
            <div className="px-5 pb-5 sm:px-7 sm:pb-7">
              <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                  <DoctorPortrait doctor={doctor} className="-mt-12 sm:-mt-14" />
                  <div className="min-w-0 sm:pb-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                        {doctor.name}
                      </h1>
                      {doctor.verifiedBadge ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/[0.08] px-2.5 py-1 text-[11px] font-semibold text-primary">
                          <BadgeCheck className="size-3.5" aria-hidden="true" />
                          Verified
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Badge variant="default">{doctor.department?.name ?? "Specialist"}</Badge>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="size-4 text-muted-foreground/80" aria-hidden="true" />
                        {doctor.clinicName}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="size-4 text-muted-foreground/80" aria-hidden="true" />
                        {doctor.location}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 md:pb-1">
                  <Button
                    variant={saved ? "default" : "outline"}
                    onClick={handleSave}
                    disabled={authLoading}
                    aria-pressed={saved}
                  >
                    {saved ? (
                      <BookmarkCheck className="size-4" aria-hidden="true" />
                    ) : (
                      <Bookmark className="size-4" aria-hidden="true" />
                    )}
                    {saved ? "Saved" : "Save specialist"}
                  </Button>
                  <Button variant="outline" onClick={scrollToAvailability}>
                    <CalendarClock className="size-4" aria-hidden="true" />
                    View availability
                  </Button>
                </div>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-4">
                <div className="bg-background/60 px-4 py-3.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Patient rating
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap items-center gap-2">
                    <RatingStars
                      rating={doctor.ratingAvg}
                      count={doctor.ratingCount}
                      starClassName="size-4"
                    />
                  </dd>
                </div>
                <div className="bg-background/60 px-4 py-3.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Experience
                  </dt>
                  <dd className="mt-1.5 font-display text-lg font-extrabold text-foreground">
                    {doctor.experienceYears}+ years
                  </dd>
                </div>
                <div className="bg-background/60 px-4 py-3.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Consultation fee
                  </dt>
                  <dd className="mt-1 font-display text-lg font-extrabold text-foreground">
                    {formatTaka(doctor.fee)}
                  </dd>
                </div>
                <div className="bg-background/60 px-4 py-3.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    BMDC registration
                  </dt>
                  <dd className="mt-1.5 truncate text-sm font-semibold text-foreground">
                    {doctor.licenseNumber || "On verification"}
                  </dd>
                </div>
              </dl>
            </div>
          </header>
        </div>
      </div>

      <section className="section-pad bg-background" aria-label="Specialist details and booking">
        <div className="container-page">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
            <div className="min-w-0 space-y-6">
              {/* Availability */}
              <section
                id="availability"
                aria-labelledby="availability-heading"
                className="scroll-mt-24 rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2
                      id="availability-heading"
                      className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
                    >
                      <CalendarDays className="size-5 text-primary" aria-hidden="true" />
                      Available slots
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Pick a date and an open slot. Booked slots are hidden from selection.
                    </p>
                  </div>
                  {slotsQuery.isFetching && !slotsQuery.isPending ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
                      Updating slots…
                    </span>
                  ) : null}
                </div>

                {slotsQuery.isPending ? (
                  <div className="mt-5 space-y-4" aria-hidden="true">
                    <div className="flex gap-2 overflow-hidden">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-16 w-[74px] shrink-0 rounded-2xl" />
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton key={i} className="h-[68px] rounded-xl" />
                      ))}
                    </div>
                  </div>
                ) : slotsQuery.isError ? (
                  <ErrorState
                    compact
                    className="mt-5"
                    title="Availability couldn't load"
                    message="We couldn't fetch this specialist's slots right now. Please try again."
                    onRetry={() => void slotsQuery.refetch()}
                    retrying={slotsQuery.isFetching}
                  />
                ) : grouped.length === 0 ? (
                  <EmptyState
                    compact
                    className="mt-5"
                    icon={CalendarClock}
                    title="No slots published yet"
                    description="This specialist hasn't published upcoming slots. Save their profile or check back soon, or browse other verified specialists."
                    action={
                      <Button asChild variant="outline" size="sm">
                        <Link href="/doctors">Browse other specialists</Link>
                      </Button>
                    }
                  />
                ) : (
                  <>
                    {/* Date picker */}
                    <div
                      role="group"
                      aria-label="Choose a date"
                      className="mt-5 flex gap-2 overflow-x-auto pb-1.5 thin-scrollbar"
                    >
                      {grouped.map((group) => {
                        const parts = formatShortDay(group.date);
                        const openCount = openCountForDate(group);
                        const isActive = group.date === activeDate;
                        return (
                          <button
                            key={group.date}
                            type="button"
                            onClick={() => {
                              setManualDate(group.date);
                              setSelectedSlotId(null);
                            }}
                            aria-pressed={isActive}
                            aria-label={`${formatRelativeDayLabel(group.date)} — ${openCount} open ${openCount === 1 ? "slot" : "slots"}`}
                            className={cn(
                              "flex min-w-[76px] shrink-0 flex-col items-center rounded-2xl border px-3.5 py-2.5 text-center outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring/60",
                              isActive
                                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                : "border-border bg-background text-foreground hover:border-primary/40 hover:bg-primary/[0.04]"
                            )}
                          >
                            <span
                              className={cn(
                                "text-[10px] font-semibold uppercase tracking-[0.14em]",
                                isActive ? "text-primary-foreground/80" : "text-muted-foreground"
                              )}
                            >
                              {parts.weekday}
                            </span>
                            <span className="font-display text-xl font-extrabold leading-tight">
                              {parts.day}
                            </span>
                            <span
                              className={cn(
                                "text-[10.5px] font-medium",
                                isActive ? "text-primary-foreground/85" : "text-muted-foreground"
                              )}
                            >
                              {parts.month}
                              {group.date === toISODate(new Date()) ? " · Today" : ""}
                            </span>
                            <span
                              className={cn(
                                "mt-1 rounded-full px-1.5 py-px text-[10px] font-semibold",
                                isActive
                                  ? "bg-white/20 text-white"
                                  : openCount > 0
                                    ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                    : "bg-muted text-muted-foreground"
                              )}
                            >
                              {openCount > 0 ? `${openCount} open` : "Full"}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Slots for active date */}
                    <p className="mt-4 text-sm font-semibold text-foreground">
                      {activeDate ? formatRelativeDayLabel(activeDate) : "Choose a day"}
                      {activeDate ? (
                        <span className="font-normal text-muted-foreground">
                          {" "}
                          · {formatDateValue(activeDate, "d MMMM yyyy")}
                        </span>
                      ) : null}
                    </p>

                    <div className="mt-3 grid grid-cols-1 gap-2.5 min-[400px]:grid-cols-2 sm:grid-cols-3">
                      {activeSlots.map((slot) => {
                        const isOpen = slot.status === "open";
                        const isSelected = selectedSlotId === slot._id && isOpen;
                        return (
                          <button
                            key={slot._id}
                            type="button"
                            disabled={!isOpen}
                            onClick={() =>
                              setSelectedSlotId((previous) =>
                                previous === slot._id ? null : slot._id
                              )
                            }
                            aria-pressed={isSelected}
                            className={cn(
                              "flex flex-col items-start gap-1.5 rounded-xl border px-3.5 py-3 text-left outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring/60",
                              !isOpen &&
                                "cursor-not-allowed border-border/60 bg-muted/40 text-muted-foreground opacity-70",
                              isOpen &&
                                !isSelected &&
                                "border-border bg-background text-foreground hover:border-primary/45 hover:bg-primary/[0.04]",
                              isSelected &&
                                "border-primary bg-primary/[0.07] text-foreground ring-2 ring-primary/25"
                            )}
                          >
                            <span className="flex w-full items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-sm font-bold">
                                <Clock
                                  className={cn(
                                    "size-3.5",
                                    isSelected ? "text-primary" : "text-muted-foreground"
                                  )}
                                  aria-hidden="true"
                                />
                                {formatTime(slot.startTime)}
                              </span>
                              {slot.mode === "online" ? (
                                <Video className="size-3.5 text-teal-600 dark:text-teal-300" aria-hidden="true" />
                              ) : (
                                <Building2 className="size-3.5 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
                              )}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              to {formatTime(slot.endTime)} · {slot.mode === "online" ? "Online" : "In-person"}
                            </span>
                            <span className="mt-0.5 flex w-full items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-foreground">
                                {formatTaka(slot.fee)}
                              </span>
                              {!isOpen ? (
                                <span className="text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                                  {slot.status === "booked" ? "Booked" : "Closed"}
                                </span>
                              ) : isSelected ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                                  Selected
                                </span>
                              ) : (
                                <span className="text-[11px] font-medium text-primary">Select</span>
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Mobile quick action after picking a slot */}
                    {selectedSlot ? (
                      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-primary/25 bg-primary/[0.05] p-4 sm:flex-row sm:items-center sm:justify-between lg:hidden">
                        <p className="text-sm text-foreground">
                          <span className="font-semibold">{formatRelativeDayLabel(activeDate ?? "")}</span>,{" "}
                          {formatTime(selectedSlot.startTime)} – {formatTime(selectedSlot.endTime)} ·{" "}
                          {formatTaka(selectedSlot.fee)}
                        </p>
                        <Button onClick={handlePrimaryAction} disabled={authLoading}>
                          {needsLogin
                            ? "Sign in to book"
                            : !user
                              ? "Checking account…"
                              : !isPatient
                                ? "Patient account required"
                                : "Continue to booking"}
                          <ArrowRight className="size-4" aria-hidden="true" />
                        </Button>
                        {!isPatient && user ? (
                          <p className="text-xs text-muted-foreground sm:max-w-[220px]">
                            Only patient accounts can book consultations.
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </>
                )}
              </section>

              {/* About */}
              <section
                aria-labelledby="about-doctor-heading"
                className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
              >
                <h2
                  id="about-doctor-heading"
                  className="font-display text-xl font-bold tracking-tight text-foreground"
                >
                  About {doctor.name}
                </h2>
                <p className="mt-3 whitespace-pre-line text-[15px] leading-relaxed text-muted-foreground">
                  {doctor.bio || `${doctor.name} is a verified ${doctor.department?.name ?? "medical"} specialist practising at ${doctor.clinicName}, ${doctor.location}.`}
                </p>

                {conditions.length > 0 ? (
                  <div className="mt-6">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                      Conditions treated
                    </h3>
                    <ul className="mt-2.5 flex flex-wrap gap-2">
                      {conditions.map((condition) => (
                        <li
                          key={condition}
                          className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground"
                        >
                          {condition}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <div className="mt-6 grid gap-3 border-t border-border/80 pt-5 text-sm sm:grid-cols-2">
                  <p className="flex items-start gap-2.5 text-muted-foreground">
                    <Building2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block font-semibold text-foreground">Practice</span>
                      {doctor.clinicName}, {doctor.location}
                    </span>
                  </p>
                  <p className="flex items-start gap-2.5 text-muted-foreground">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block font-semibold text-foreground">BMDC registration</span>
                      {doctor.licenseNumber || "Verification in progress"}
                    </span>
                  </p>
                </div>
              </section>

              {/* Reviews */}
              <section
                aria-labelledby="reviews-heading"
                className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
              >
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2
                      id="reviews-heading"
                      className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
                    >
                      <MessageSquareQuote className="size-5 text-primary" aria-hidden="true" />
                      Patient reviews
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Verified feedback from patients who completed a consultation.
                    </p>
                  </div>
                  {reviews.length > 0 ? (
                    <div className="rounded-xl border border-border bg-background px-3.5 py-2">
                      <RatingStars
                        rating={doctor.ratingAvg}
                        count={doctor.ratingCount ?? reviews.length}
                        starClassName="size-4"
                      />
                    </div>
                  ) : null}
                </div>

                {reviews.length === 0 ? (
                  <EmptyState
                    compact
                    className="mt-5"
                    icon={MessageSquareQuote}
                    title="No reviews yet"
                    description="Be the first patient to share your experience after a completed consultation."
                  />
                ) : (
                  <>
                    <ul className="mt-5 divide-y divide-border/80">
                      {visibleReviews.map((review: Review) => (
                        <li key={review._id} className="py-5 first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <UserAvatar
                                src={review.patient?.image}
                                name={review.patient?.name || "Patient"}
                                className="size-10"
                              />
                              <div>
                                <p className="text-sm font-semibold text-foreground">
                                  {review.patient?.name || "Vonmed patient"}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {formatDateValue(review.createdAt, "d MMM yyyy")}
                                </p>
                              </div>
                            </div>
                            <RatingStars
                              rating={review.rating}
                              showCount={false}
                              starClassName="size-3.5"
                            />
                          </div>
                          <p className="mt-3.5 text-pretty text-sm leading-relaxed text-foreground/90">
                            {review.comment}
                          </p>
                        </li>
                      ))}
                    </ul>
                    {reviews.length > 4 ? (
                      <div className="mt-5 border-t border-border/80 pt-4 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowAllReviews((previous) => !previous)}
                        >
                          {showAllReviews
                            ? "Show fewer reviews"
                            : `Show all ${reviews.length} reviews`}
                        </Button>
                      </div>
                    ) : null}
                  </>
                )}
              </section>
            </div>

            {/* Booking aside */}
            <aside
              aria-label="Booking summary"
              className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6 lg:sticky lg:top-24"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                {selectedSlot ? "Selected consultation" : "Consultation fee"}
              </p>
              <p className="mt-1.5 flex items-baseline gap-2 font-display text-3xl font-extrabold tracking-tight text-foreground">
                {formatTaka(displayFee)}
                {!selectedSlot ? (
                  <span className="text-xs font-medium text-muted-foreground">per visit</span>
                ) : null}
              </p>

              <div className="mt-4 rounded-2xl border border-border/80 bg-background/60 p-4">
                {selectedSlot && activeDate ? (
                  <div className="space-y-2.5 text-sm">
                    <p className="flex items-center gap-2 font-semibold text-foreground">
                      <CalendarDays className="size-4 text-primary" aria-hidden="true" />
                      {formatRelativeDayLabel(activeDate)}
                    </p>
                    <p className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="size-4 text-primary" aria-hidden="true" />
                      {formatTime(selectedSlot.startTime)} – {formatTime(selectedSlot.endTime)}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <ModeBadge mode={selectedSlot.mode} />
                      <span className="text-xs text-muted-foreground">{doctor.clinicName}</span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Choose an open slot in the availability list to see your booking
                    summary here.
                  </p>
                )}
              </div>

              {needsLogin ? (
                <Alert variant="info" className="mt-4">
                  <AlertCircle aria-hidden="true" />
                  <AlertDescription>
                    Sign in with a patient account to book and pay for this slot.
                  </AlertDescription>
                </Alert>
              ) : !authLoading && user && !isPatient ? (
                <Alert variant="info" className="mt-4">
                  <AlertCircle aria-hidden="true" />
                  <AlertDescription>
                    <span className="block font-semibold">
                      Only patient accounts can book consultations.
                    </span>
                    <span className="mt-1 block">
                      You&apos;re signed in as a {user.role === "operator" ? "doctor / operator" : "administrator"}.
                    </span>
                  </AlertDescription>
                </Alert>
              ) : null}

              <div className="mt-5 space-y-2.5">
                <Button
                  size="lg"
                  className="w-full"
                  onClick={handlePrimaryAction}
                  disabled={authLoading || (Boolean(user) && !isPatient) || createMutation.isPending}
                >
                  {authLoading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      Checking account…
                    </>
                  ) : !user ? (
                    "Sign in to book"
                  ) : !isPatient ? (
                    "Patients only"
                  ) : !selectedSlot ? (
                    "Choose a time slot"
                  ) : (
                    <>
                      Continue to booking
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </>
                  )}
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  className="w-full"
                  onClick={handleSave}
                  disabled={authLoading}
                  aria-pressed={saved}
                >
                  {saved ? (
                    <BookmarkCheck className="size-4 text-primary" aria-hidden="true" />
                  ) : (
                    <Bookmark className="size-4" aria-hidden="true" />
                  )}
                  {saved ? "Saved to your specialists" : "Save specialist"}
                </Button>

                {user && !isPatient ? (
                  <Button asChild variant="ghost" size="sm" className="w-full">
                    <Link href={dashboardPathForRole(user.role)}>
                      Go to my dashboard
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
              </div>

              <ul className="mt-5 space-y-2.5 border-t border-border/80 pt-4 text-xs leading-relaxed text-muted-foreground">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  BMDC-verified specialist profile reviewed by Vonmed.
                </li>
                <li className="flex items-start gap-2.5">
                  <Banknote className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  Secure payment via SSLCommerz sandbox; your slot is held while you pay.
                </li>
                <li className="flex items-start gap-2.5">
                  <FileHeart className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  Invoice and digital prescription available after your visit.
                </li>
              </ul>
            </aside>
          </div>
        </div>
      </section>

      {/* Booking confirmation dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (bookingDisabled && !open) return;
          setDialogOpen(open);
          if (!open) {
            setBookingError(null);
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Confirm your booking</DialogTitle>
            <DialogDescription>
              Review your slot with {doctor.name}. You&apos;ll be taken to secure
              checkout to complete payment.
            </DialogDescription>
          </DialogHeader>

          {selectedSlot && activeDate ? (
            <div className="rounded-2xl border border-border bg-background/60 p-4 text-sm">
              <div className="flex items-start gap-3">
                <DoctorPortrait doctor={doctor} className="size-12 rounded-2xl text-base ring-0 sm:size-12" />
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-bold text-foreground">{doctor.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {doctor.department?.name ?? "Specialist"} · {doctor.clinicName}
                  </p>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border/80 pt-3.5 text-xs">
                <div>
                  <dt className="font-semibold uppercase tracking-[0.12em] text-muted-foreground">Date</dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    {formatRelativeDayLabel(activeDate)}
                    <span className="block text-xs font-normal text-muted-foreground">
                      {formatDateValue(activeDate, "EEEE, d MMMM yyyy")}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold uppercase tracking-[0.12em] text-muted-foreground">Time</dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    {formatTime(selectedSlot.startTime)} – {formatTime(selectedSlot.endTime)}
                  </dd>
                  <dd className="mt-1.5">
                    <ModeBadge mode={selectedSlot.mode} />
                  </dd>
                </div>
              </dl>
              <div className="mt-4 flex items-center justify-between border-t border-border/80 pt-3.5">
                <span className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Consultation fee
                </span>
                <span className="font-display text-lg font-extrabold text-foreground">
                  {formatTaka(selectedSlot.fee)}
                </span>
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <label htmlFor="booking-symptoms" className="text-sm font-medium text-foreground">
              Symptoms or reason for visit{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Textarea
              id="booking-symptoms"
              value={symptoms}
              onChange={(event) => setSymptoms(event.target.value.slice(0, 500))}
              placeholder="e.g. Chest tightness when climbing stairs for the past two weeks…"
              rows={3}
              maxLength={500}
              disabled={bookingDisabled}
            />
            <p className="text-right text-[11px] text-muted-foreground">{symptoms.length}/500</p>
          </div>

          {bookingError ? (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>{bookingError}</span>
                {/slot|booked|taken/i.test(bookingError) ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      void slotsQuery.refetch();
                      setDialogOpen(false);
                    }}
                  >
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    Refresh slots
                  </Button>
                ) : null}
              </AlertDescription>
            </Alert>
          ) : null}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={bookingDisabled}
            >
              Cancel
            </Button>
            <Button onClick={() => void handleConfirmBooking()} disabled={bookingDisabled || !selectedSlot}>
              {bookingDisabled ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Holding your slot…
                </>
              ) : (
                <>
                  Confirm &amp; continue
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
