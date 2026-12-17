"use client";

import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Loader2,
  MapPin,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { RatingStars } from "@/components/common/rating-stars";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSavedDoctors } from "@/hooks/use-saved-doctors";
import { dashboardPathForRole, roleLabel } from "@/lib/roles";
import { formatTaka } from "@/lib/utils";

function SavedRowSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-card border border-border bg-surface p-4 shadow-card sm:p-5">
      <Skeleton className="size-14 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-3 w-56 max-w-full" />
        <Skeleton className="h-3 w-36" />
      </div>
      <Skeleton className="hidden h-9 w-28 rounded-xl sm:block" />
    </div>
  );
}

export function SavedSpecialistsTab() {
  const { user } = useAuth();
  const isPatient = user?.role === "user";
  const {
    savedDoctors,
    toggleSaved,
    isToggling,
    togglingId,
    isLoading,
    isError,
    refetch,
  } = useSavedDoctors();

  if (!isPatient) {
    return (
      <EmptyState
        icon={Bookmark}
        title="Saved specialists are for patient accounts"
        description={
          user
            ? `You're signed in as a ${roleLabel(user.role)}. Only patient accounts can bookmark specialists and book consultations.`
            : "Sign in with a patient account to save specialists for later."
        }
        action={
          user ? (
            <Button asChild>
              <Link href={dashboardPathForRole(user.role)}>
                Go to my dashboard
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          ) : (
            <Button asChild>
              <Link href="/doctors">Browse specialists</Link>
            </Button>
          )
        }
      />
    );
  }

  return (
    <section aria-labelledby="saved-specialists-heading">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="saved-specialists-heading"
            className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
          >
            <Bookmark className="size-5 text-primary" aria-hidden="true" />
            Saved specialists
            {!isLoading && !isError ? (
              <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-semibold text-muted-foreground">
                {savedDoctors.length}
              </span>
            ) : null}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Keep the consultants you want to book again close at hand. Your list is
            private to your account.
          </p>
        </div>
        <Button asChild variant="outline" className="w-fit shrink-0">
          <Link href="/doctors">
            Browse specialists
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading saved specialists">
          {Array.from({ length: 3 }).map((_, index) => (
            <SavedRowSkeleton key={index} />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="We couldn't load your saved specialists"
          message="Your saved list is temporarily unavailable. Please check your connection and try again."
          onRetry={() => void refetch()}
          retrying={false}
        />
      ) : savedDoctors.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved specialists yet"
          description="Tap “Save specialist” on any doctor's profile or directory card and they'll appear here for quick booking later."
          action={
            <Button asChild>
              <Link href="/doctors">
                Find a specialist
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {savedDoctors.map((doctor) => {
            const removing = isToggling && togglingId === doctor._id;
            return (
              <li key={doctor._id}>
                <article className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4 shadow-card transition-shadow duration-200 hover:shadow-lift sm:flex-row sm:items-center sm:p-5">
                  <UserAvatar
                    src={doctor.image}
                    name={doctor.name}
                    className="size-14 shrink-0 text-base"
                    sizes="56px"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-display text-base font-bold tracking-tight text-foreground">
                        <Link
                          href={`/doctors/${doctor._id}`}
                          className="rounded-sm outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
                        >
                          {doctor.name}
                        </Link>
                      </h3>
                      {doctor.verifiedBadge ? (
                        <BadgeCheck
                          className="size-4 shrink-0 text-primary"
                          aria-label="Verified specialist"
                        />
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {doctor.department?.name ?? "Specialist"} · {doctor.clinicName}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="font-semibold text-foreground">
                        {formatTaka(doctor.fee)}
                      </span>
                      <RatingStars
                        rating={doctor.ratingAvg}
                        count={doctor.ratingCount}
                        starClassName="size-3"
                      />
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <MapPin className="size-3" aria-hidden="true" />
                        {doctor.location}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button asChild variant="outline" size="sm">
                      <Link href={`/doctors/${doctor._id}`}>
                        View profile
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleSaved(doctor)}
                      disabled={removing}
                      className="text-muted-foreground hover:bg-danger/[0.07] hover:text-danger"
                      aria-label={`Remove ${doctor.name} from saved specialists`}
                    >
                      {removing ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      )}
                      {removing ? "Removing…" : "Remove"}
                    </Button>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}

      {!isLoading && !isError && savedDoctors.length > 0 ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Removing a specialist only updates your saved list — it never affects existing
          appointments.
        </p>
      ) : null}
    </section>
  );
}
