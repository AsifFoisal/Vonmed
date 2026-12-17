"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  BriefcaseMedical,
  Building2,
  Info,
  Loader2,
  MapPin,
  Search,
  SearchX,
  Stethoscope,
  Trash2,
  X,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { RatingStars } from "@/components/common/rating-stars";
import { UserAvatar } from "@/components/common/user-avatar";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useSavedDoctors } from "@/hooks/use-saved-doctors";
import { cn, formatNumber, formatTaka } from "@/lib/utils";
import type { DoctorCard } from "@/types/api";

type SortValue = "recent" | "rating" | "fee_asc" | "fee_desc";

const SORT_OPTIONS: Array<{ value: SortValue; label: string }> = [
  { value: "recent", label: "Recently saved" },
  { value: "rating", label: "Highest rated" },
  { value: "fee_asc", label: "Lowest fee" },
  { value: "fee_desc", label: "Highest fee" },
];

/* -------------------------------------------------------------------------- */
/* Card                                                                        */
/* -------------------------------------------------------------------------- */

function SavedDoctorCard({
  doctor,
  removing,
  onRemove,
}: {
  doctor: DoctorCard;
  removing: boolean;
  onRemove: (doctor: DoctorCard) => void;
}) {
  const conditions = Array.isArray(doctor.conditionsTreated) ? doctor.conditionsTreated : [];
  const profileHref = `/doctors/${encodeURIComponent(doctor._id)}`;

  return (
    <article className="group flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card transition-[border-color,box-shadow] duration-200 hover:border-primary/30 hover:shadow-lift">
      {/* Identity */}
      <div className="flex items-start gap-3.5">
        <UserAvatar
          src={doctor.image}
          name={doctor.name}
          className="size-14 shrink-0 text-base"
          sizes="56px"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-[17px] font-bold leading-snug tracking-tight text-foreground">
              <Link
                href={profileHref}
                className="rounded-md outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                {doctor.name}
              </Link>
            </h2>
            {doctor.verifiedBadge ? (
              <BadgeCheck
                className="mt-0.5 size-[18px] shrink-0 text-primary"
                aria-label="Verified specialist"
              />
            ) : null}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-primary">
            <Stethoscope className="size-3.5 shrink-0" aria-hidden="true" />
            {doctor.department?.name ?? "Specialist"}
            {doctor.verifiedBadge ? (
              <span className="ml-1 inline-flex items-center rounded-full border border-primary/20 bg-primary/[0.07] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                Verified
              </span>
            ) : null}
          </p>
          <div className="mt-2">
            <RatingStars
              rating={doctor.ratingAvg}
              count={doctor.ratingCount}
              starClassName="size-3.5"
            />
          </div>
        </div>
      </div>

      {/* Practice facts */}
      <div className="mt-4 space-y-2 rounded-xl border border-border/70 bg-background/45 p-3.5 text-xs text-muted-foreground">
        <p className="flex items-center gap-2">
          <Building2 className="size-4 shrink-0 text-muted-foreground/80" aria-hidden="true" />
          <span className="truncate">{doctor.clinicName || "Clinic details on profile"}</span>
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="size-4 shrink-0 text-muted-foreground/80" aria-hidden="true" />
          <span className="truncate">{doctor.location || "Location on profile"}</span>
        </p>
        <p className="flex items-center gap-2">
          <BriefcaseMedical
            className="size-4 shrink-0 text-muted-foreground/80"
            aria-hidden="true"
          />
          <span>{doctor.experienceYears}+ years experience</span>
        </p>
      </div>

      {/* Conditions */}
      <div className="mt-3.5 min-h-[26px]">
        {conditions.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {conditions.slice(0, 3).map((condition) => (
              <span
                key={condition}
                className="inline-flex max-w-full items-center truncate rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                {condition}
              </span>
            ))}
            {conditions.length > 3 ? (
              <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                +{conditions.length - 3} more
              </span>
            ) : null}
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">
            Conditions treated are listed on the specialist&apos;s profile.
          </p>
        )}
      </div>

      {/* Pinned footer */}
      <div className="mt-auto pt-5">
        <div className="flex items-end justify-between gap-3 border-t border-border/70 pt-4">
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Consultation fee
            </p>
            <p className="mt-0.5 font-display text-lg font-extrabold leading-none tracking-tight text-foreground tabular-nums">
              {formatTaka(doctor.fee)}
            </p>
          </div>
          <Button asChild size="sm" className="shrink-0">
            <Link href={`${profileHref}#availability`}>
              Book now
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="flex-1">
            <Link href={profileHref}>View profile</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1 border-danger/25 text-danger hover:border-danger/40 hover:bg-danger/[0.06] hover:text-danger"
            onClick={() => onRemove(doctor)}
            disabled={removing}
            aria-busy={removing || undefined}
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
      </div>
    </article>
  );
}

function SavedCardSkeleton() {
  return (
    <div
      className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card"
      aria-hidden="true"
    >
      <div className="flex items-start gap-3.5">
        <Skeleton className="size-14 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      </div>
      <Skeleton className="mt-4 h-[102px] w-full rounded-xl" />
      <div className="mt-3.5 flex gap-1.5">
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-24 rounded-full" />
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
        <div className="space-y-1.5">
          <Skeleton className="h-2.5 w-20" />
          <Skeleton className="h-5 w-24" />
        </div>
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
      <div className="mt-3 flex gap-2">
        <Skeleton className="h-9 flex-1 rounded-lg" />
        <Skeleton className="h-9 flex-1 rounded-lg" />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

export function PatientSavedClient() {
  const {
    savedDoctors,
    toggleSaved,
    togglingId,
    isLoading,
    isError,
    refetch,
    enabled,
  } = useSavedDoctors();

  const [search, setSearch] = React.useState("");
  const [departmentSlug, setDepartmentSlug] = React.useState<string>("all");
  const [sort, setSort] = React.useState<SortValue>("recent");
  const debouncedSearch = useDebouncedValue(search, 250);

  const departments = React.useMemo(() => {
    const seen = new Map<string, string>();
    for (const doctor of savedDoctors) {
      const slug = doctor.department?.slug;
      const name = doctor.department?.name;
      if (slug && name && !seen.has(slug)) seen.set(slug, name);
    }
    return Array.from(seen.entries()).map(([slug, name]) => ({ slug, name }));
  }, [savedDoctors]);

  const activeDepartment = React.useMemo(
    () =>
      departmentSlug !== "all" && departments.some((dept) => dept.slug === departmentSlug)
        ? departmentSlug
        : "all",
    [departmentSlug, departments]
  );

  const normalizedSearch = debouncedSearch.trim().toLowerCase();

  const visibleDoctors = React.useMemo(() => {
    const filtered = savedDoctors.filter((doctor) => {
      if (
        activeDepartment !== "all" &&
        doctor.department?.slug !== activeDepartment
      ) {
        return false;
      }
      if (!normalizedSearch) return true;
      const haystack = [
        doctor.name,
        doctor.department?.name,
        doctor.clinicName,
        doctor.location,
        ...(Array.isArray(doctor.conditionsTreated) ? doctor.conditionsTreated : []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });

    if (sort === "rating") {
      return [...filtered].sort(
        (first, second) =>
          (Number(second.ratingAvg) || 0) - (Number(first.ratingAvg) || 0)
      );
    }
    if (sort === "fee_asc") {
      return [...filtered].sort(
        (first, second) => (Number(first.fee) || 0) - (Number(second.fee) || 0)
      );
    }
    if (sort === "fee_desc") {
      return [...filtered].sort(
        (first, second) => (Number(second.fee) || 0) - (Number(first.fee) || 0)
      );
    }
    return filtered;
  }, [savedDoctors, activeDepartment, normalizedSearch, sort]);

  const hasActiveFilters =
    search.trim().length > 0 || activeDepartment !== "all";

  const clearFilters = () => {
    setSearch("");
    setDepartmentSlug("all");
  };

  const showInitialSkeleton = !enabled || (isLoading && savedDoctors.length === 0);

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Care"
        title="Saved Specialists"
        icon={Bookmark}
        description="Consultants you've bookmarked to compare fees, experience and availability before booking."
        actions={
          <Button asChild variant="outline">
            <Link href="/doctors">
              <Search aria-hidden="true" />
              Browse specialists
            </Link>
          </Button>
        }
      />

      {isError ? (
        <ErrorState
          title="We couldn't load your saved specialists"
          message="Your bookmarked consultants are temporarily unavailable. Please check your connection and try again."
          onRetry={() => void refetch()}
        />
      ) : showInitialSkeleton ? (
        <div
          className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-3"
          aria-busy="true"
          aria-label="Loading saved specialists"
        >
          {Array.from({ length: 3 }).map((_, index) => (
            <SavedCardSkeleton key={index} />
          ))}
        </div>
      ) : savedDoctors.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved specialists yet"
          description="Tap “Save specialist” on any doctor's profile to keep them here for quick comparison and booking later."
          action={
            <Button asChild>
              <Link href="/doctors">
                <Search aria-hidden="true" />
                Find a specialist
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          {/* Filters */}
          <section
            aria-label="Filter saved specialists"
            className="mb-5 space-y-3"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by name, clinic, city or condition"
                  aria-label="Search saved specialists"
                  className="pl-9 pr-9"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="saved-sort"
                  className="sr-only"
                >
                  Sort saved specialists
                </label>
                <Select
                  value={sort}
                  onValueChange={(value) => {
                    const next = SORT_OPTIONS.find((option) => option.value === value);
                    if (next) setSort(next.value);
                  }}
                >
                  <SelectTrigger id="saved-sort" className="w-full sm:w-[184px]">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {departments.length > 1 ? (
              <div
                className="thin-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1"
                role="group"
                aria-label="Filter by specialty"
              >
                <button
                  type="button"
                  aria-pressed={activeDepartment === "all"}
                  onClick={() => setDepartmentSlug("all")}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60",
                    activeDepartment === "all"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-surface text-muted-foreground hover:border-primary/35 hover:text-foreground"
                  )}
                >
                  All specialties
                  <span className="tabular-nums opacity-80">{formatNumber(savedDoctors.length)}</span>
                </button>
                {departments.map((dept) => {
                  const count = savedDoctors.filter(
                    (doctor) => doctor.department?.slug === dept.slug
                  ).length;
                  const active = activeDepartment === dept.slug;
                  return (
                    <button
                      key={dept.slug}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setDepartmentSlug(dept.slug)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-surface text-muted-foreground hover:border-primary/35 hover:text-foreground"
                      )}
                    >
                      {dept.name}
                      <span className="tabular-nums opacity-80">{formatNumber(count)}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </section>

          {visibleDoctors.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No saved specialists match these filters"
              description="Try a different specialty or search term to find the consultant you bookmarked."
              action={
                hasActiveFilters ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <p className="mb-4 text-xs text-muted-foreground" aria-live="polite">
                Showing {formatNumber(visibleDoctors.length)} of{" "}
                {formatNumber(savedDoctors.length)} saved specialist
                {savedDoctors.length === 1 ? "" : "s"}
                {hasActiveFilters ? " matching your filters" : ""}.
              </p>
              <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visibleDoctors.map((doctor) => (
                  <SavedDoctorCard
                    key={doctor._id}
                    doctor={doctor}
                    removing={togglingId === doctor._id}
                    onRemove={toggleSaved}
                  />
                ))}
              </div>
            </>
          )}
        </>
      )}

      <p className="mt-6 flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <span>
          Saved specialists stay on your Vonmed account across devices. Removing one
          doesn&apos;t cancel any appointment you&apos;ve already booked with them.
        </span>
      </p>
    </div>
  );
}
