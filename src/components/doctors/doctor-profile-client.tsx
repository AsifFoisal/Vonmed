"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  MapPin,
  Star,
  BriefcaseMedical,
  Heart,
  CalendarDays,
  Clock,
  Video,
  Building2,
  ShieldCheck,
  ChevronRight,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, ApiClientError } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, formatBdt, formatDateDisplay, formatMode } from "@/lib/utils";
import type {
  Appointment,
  DoctorCard,
  DoctorDetail,
  Review,
  Slot,
} from "@/types/vonmed";

export function DoctorProfileClient({ doctorId }: { doctorId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [symptoms, setSymptoms] = useState("");
  const [bookingError, setBookingError] = useState<string | null>(null);

  const {
    data: docData,
    isLoading: docLoading,
    isError: docError,
    refetch: refetchDoc,
  } = useQuery({
    queryKey: ["doctor", doctorId],
    queryFn: () =>
      apiFetch<{ doctor: DoctorDetail; reviews: Review[] }>(
        `/doctors/${doctorId}`
      ),
  });

  const {
    data: slotsData,
    isLoading: slotsLoading,
    refetch: refetchSlots,
  } = useQuery({
    queryKey: ["slots", doctorId],
    queryFn: () => apiFetch<{ slots: Slot[] }>(`/doctors/${doctorId}/slots`),
  });

  const { data: savedData } = useQuery({
    queryKey: ["saved-doctors"],
    queryFn: () => apiFetch<{ doctors: DoctorCard[] }>("/saved-doctors"),
    enabled: Boolean(user && user.role === "user"),
  });

  const isSaved = useMemo(
    () => (savedData?.doctors ?? []).some((d) => d._id === doctorId),
    [savedData, doctorId]
  );

  const toggleSaveMutation = useMutation({
    mutationFn: async () => {
      if (isSaved) {
        await apiFetch(`/saved-doctors/${doctorId}`, { method: "DELETE" });
        return { saved: false };
      } else {
        await apiFetch("/saved-doctors", {
          method: "POST",
          body: { doctorId },
        });
        return { saved: true };
      }
    },
    onSuccess: (res) => {
      toast.success(
        res.saved
          ? "Saved to your specialists."
          : "Removed from saved specialists."
      );
      void queryClient.invalidateQueries({ queryKey: ["saved-doctors"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const bookMutation = useMutation({
    mutationFn: async (payload: { slotId: string; symptoms?: string }) =>
      apiFetch<{ appointment: Appointment }>("/appointments", {
        method: "POST",
        body: payload,
      }),
    onSuccess: (res) => {
      toast.success("Slot reserved! Proceed to secure checkout.");
      setSelectedSlot(null);
      setSymptoms("");
      setBookingError(null);
      void queryClient.invalidateQueries({ queryKey: ["slots", doctorId] });
      void queryClient.invalidateQueries({ queryKey: ["appointments"] });
      router.push(`/checkout/${res.appointment._id}`);
    },
    onError: (err: unknown) => {
      if (err instanceof ApiClientError) {
        setBookingError(err.message);
        if (err.status === 409) {
          void refetchSlots();
        }
      } else {
        setBookingError("Unable to reserve this slot. Please try another.");
      }
    },
  });

  const openSlots = useMemo(
    () => (slotsData?.slots ?? []).filter((s) => s.status === "open"),
    [slotsData]
  );

  const groupedSlots = useMemo(() => {
    const groups = new Map<string, Slot[]>();
    for (const s of openSlots) {
      const list = groups.get(s.date) ?? [];
      list.push(s);
      groups.set(s.date, list);
    }
    return Array.from(groups.entries()).sort(([a], [b]) =>
      a.localeCompare(b)
    );
  }, [openSlots]);

  const handleSlotClick = (slot: Slot) => {
    if (!user) {
      toast.info("Please sign in as a patient to book a consultation.");
      router.push(`/login?callbackUrl=${encodeURIComponent(`/doctors/${doctorId}`)}`);
      return;
    }
    if (user.role !== "user") {
      toast.error("Only patient accounts can book consultations.");
      return;
    }
    setBookingError(null);
    setSelectedSlot(slot);
  };

  const handleSaveClick = () => {
    if (!user) {
      toast.info("Sign in to save specialists to your profile.");
      router.push(`/login?callbackUrl=${encodeURIComponent(`/doctors/${doctorId}`)}`);
      return;
    }
    if (user.role !== "user") {
      toast.error("Saving specialists is available for patient accounts.");
      return;
    }
    toggleSaveMutation.mutate();
  };

  if (docLoading) {
    return (
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Skeleton className="mb-6 h-6 w-60" />
        <div className="grid gap-8 lg:grid-cols-12">
          <Skeleton className="h-96 rounded-2xl lg:col-span-8" />
          <Skeleton className="h-96 rounded-2xl lg:col-span-4" />
        </div>
      </main>
    );
  }

  if (docError || !docData?.doctor) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-foreground">
          Specialist profile unavailable
        </h1>
        <p className="mt-2 text-sm text-muted">
          This specialist profile may have been removed or is currently offline.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button onClick={() => refetchDoc()}>Retry</Button>
          <Button variant="outline" asChild>
            <Link href="/doctors">Browse Specialists</Link>
          </Button>
        </div>
      </main>
    );
  }

  const { doctor, reviews } = docData;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted"
      >
        <Link href="/" className="hover:text-primary">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/doctors" className="hover:text-primary">
          Specialists
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/doctors?department=${encodeURIComponent(
            doctor.department.slug
          )}`}
          className="hover:text-primary"
        >
          {doctor.department.name}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-foreground">{doctor.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Main Profile + Reviews */}
        <div className="space-y-8 lg:col-span-8">
          {/* Header Card */}
          <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
              <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border border-border bg-elevated sm:h-32 sm:w-32">
                <Image
                  src={doctor.image || "/images/doc-farhana.jpg"}
                  alt={doctor.name}
                  fill
                  sizes="128px"
                  className="object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Badge variant="secondary" className="mb-2">
                      {doctor.department.name}
                    </Badge>
                    <h1 className="font-display flex flex-wrap items-center gap-2 text-2xl font-bold text-foreground sm:text-3xl">
                      <span>{doctor.name}</span>
                      {doctor.verifiedBadge && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                          <BadgeCheck className="h-4 w-4" />
                          Verified
                        </span>
                      )}
                    </h1>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={toggleSaveMutation.isPending}
                    onClick={handleSaveClick}
                    className={cn(isSaved && "border-coral/40 text-coral")}
                  >
                    <Heart
                      className={cn("h-4 w-4", isSaved && "fill-current")}
                    />
                    {isSaved ? "Saved" : "Save Specialist"}
                  </Button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted">
                  <span className="flex items-center gap-1.5">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <strong className="text-foreground">
                      {doctor.ratingAvg.toFixed(1)}
                    </strong>
                    <span>({doctor.ratingCount} patient reviews)</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <BriefcaseMedical className="h-4 w-4 text-primary" />
                    {doctor.experienceYears} years experience
                  </span>
                </div>

                <div className="mt-4 grid gap-2 text-sm text-muted sm:grid-cols-2">
                  <p className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 shrink-0 text-primary" />
                    <span>
                      {doctor.clinicName}, {doctor.location}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
                    <span>Reg: {doctor.licenseNumber}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 border-t border-border pt-6">
              <h2 className="font-display text-base font-semibold text-foreground">
                Clinical Biography
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
                {doctor.bio}
              </p>

              {doctor.conditionsTreated.length > 0 && (
                <div className="mt-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Conditions & Procedures Treated
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {doctor.conditionsTreated.map((cond) => (
                      <span
                        key={cond}
                        className="rounded-xl border border-border bg-background px-3 py-1 text-xs font-medium text-foreground"
                      >
                        {cond}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Reviews Section */}
          <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <h2 className="font-display text-xl font-bold text-foreground">
                  Verified Patient Reviews
                </h2>
                <p className="text-sm text-muted">
                  Only patients with completed consultations can submit reviews.
                </p>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-border bg-background px-4 py-2.5">
                <span className="font-display text-2xl font-bold text-foreground">
                  {doctor.ratingAvg.toFixed(1)}
                </span>
                <div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={cn(
                          "h-3.5 w-3.5",
                          i < Math.round(doctor.ratingAvg)
                            ? "fill-current"
                            : "text-border"
                        )}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-muted">
                    {doctor.ratingCount} total reviews
                  </p>
                </div>
              </div>
            </div>

            {reviews.length === 0 ? (
              <p className="mt-6 text-sm text-muted">
                No patient reviews recorded yet.
              </p>
            ) : (
              <div className="mt-6 divide-y divide-border">
                {reviews.map((rev) => (
                  <article key={rev._id} className="py-5 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage
                            src={rev.patient.image}
                            alt={rev.patient.name}
                          />
                          <AvatarFallback>
                            {rev.patient.name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {rev.patient.name}
                          </p>
                          <p className="text-xs text-muted">
                            {formatDateDisplay(rev.createdAt ? rev.createdAt.slice(0, 10) : "", "dd MMM yyyy")}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: rev.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      {rev.comment}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Sticky Booking Card */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted">
                  Consultation Fee
                </p>
                <p className="font-display text-2xl font-bold text-foreground">
                  {formatBdt(doctor.fee)}
                </p>
              </div>
              <Badge variant="success">Instant Confirmation</Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Video className="h-3.5 w-3.5 text-primary" />
                Online Video
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                In-Person Clinic
              </span>
            </div>

            <div className="mt-5">
              <h2 className="font-display flex items-center gap-2 text-sm font-semibold text-foreground">
                <CalendarDays className="h-4 w-4 text-primary" />
                Available Slots (Next 14 Days)
              </h2>

              {slotsLoading ? (
                <div className="mt-3 space-y-2.5">
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                </div>
              ) : groupedSlots.length === 0 ? (
                <div className="mt-4 rounded-xl border border-border bg-background p-4 text-center text-xs text-muted">
                  No open consultation slots available in the next 14 days.
                </div>
              ) : (
                <div className="mt-3 max-h-[420px] space-y-4 overflow-y-auto pr-1">
                  {groupedSlots.map(([dateStr, daySlots]) => (
                    <div key={dateStr} className="space-y-2">
                      <p className="text-xs font-semibold text-foreground">
                        {formatDateDisplay(dateStr, "EEE, dd MMM yyyy")}
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {daySlots.map((slot) => (
                          <button
                            key={slot._id}
                            type="button"
                            onClick={() => handleSlotClick(slot)}
                            className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-3 py-2.5 text-left text-xs transition-all hover:border-primary hover:bg-elevated/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                          >
                            <span className="flex items-center gap-2 font-semibold text-foreground">
                              <Clock className="h-3.5 w-3.5 text-primary" />
                              {slot.startTime} – {slot.endTime}
                            </span>
                            <span className="flex items-center gap-2">
                              <span className="rounded-md bg-surface px-2 py-0.5 text-[10px] font-medium uppercase text-muted border border-border">
                                {formatMode(slot.mode)}
                              </span>
                              <span className="font-semibold text-primary">
                                {formatBdt(slot.fee)}
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-5 rounded-xl border border-primary/20 bg-elevated/40 p-3 text-xs leading-relaxed text-primary-deep dark:text-primary">
              Payments are processed securely via SSLCommerz sandbox in this
              demo.
            </div>
          </div>
        </aside>
      </div>

      {/* Booking Confirmation Dialog */}
      <Dialog
        open={Boolean(selectedSlot)}
        onOpenChange={(open) => {
          if (!open) setSelectedSlot(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Consultation Slot</DialogTitle>
            <DialogDescription>
              Reserve your slot with {doctor.name} and proceed to secure
              checkout.
            </DialogDescription>
          </DialogHeader>

          {selectedSlot && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-background p-4 text-sm space-y-1.5">
                <p className="font-semibold text-foreground">{doctor.name}</p>
                <p className="text-xs text-muted">
                  {doctor.department.name} • {doctor.clinicName}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs">
                  <span>
                    {formatDateDisplay(selectedSlot.date, "EEE, dd MMM yyyy")} •{" "}
                    <strong>
                      {selectedSlot.startTime} – {selectedSlot.endTime}
                    </strong>
                  </span>
                  <Badge variant="secondary" className="uppercase">
                    {formatMode(selectedSlot.mode)}
                  </Badge>
                </div>
                <div className="flex items-center justify-between pt-1 text-sm font-semibold">
                  <span>Consultation Fee</span>
                  <span className="text-primary">
                    {formatBdt(selectedSlot.fee)}
                  </span>
                </div>
              </div>

              <div>
                <Label htmlFor="booking-symptoms">
                  Reason / Symptoms (Optional, max 500 characters)
                </Label>
                <Textarea
                  id="booking-symptoms"
                  value={symptoms}
                  maxLength={500}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="Briefly describe your symptoms, duration, or current medications..."
                  className="mt-1.5"
                />
                <p className="mt-1 text-right text-[11px] text-muted">
                  {symptoms.length}/500
                </p>
              </div>

              {bookingError && (
                <div className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{bookingError}</span>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedSlot(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="coral"
              disabled={bookMutation.isPending}
              onClick={() => {
                if (!selectedSlot) return;
                setBookingError(null);
                bookMutation.mutate({
                  slotId: selectedSlot._id,
                  symptoms: symptoms.trim() || undefined,
                });
              }}
            >
              {bookMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Confirm & Proceed to Pay
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
