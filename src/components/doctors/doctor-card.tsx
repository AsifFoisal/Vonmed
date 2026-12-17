import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseMedical,
  Building2,
  MapPin,
} from "lucide-react";
import { RatingStars } from "@/components/common/rating-stars";
import { SafeImage } from "@/components/common/safe-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatTaka, getInitials } from "@/lib/utils";
import type { DoctorCard as DoctorCardType } from "@/types/api";

interface DoctorCardProps {
  doctor: DoctorCardType;
  className?: string;
}

/** Equal-height specialist card used on Home and Find Specialists. */
export function DoctorCard({ doctor, className }: DoctorCardProps) {
  const conditions = Array.isArray(doctor.conditionsTreated) ? doctor.conditionsTreated : [];

  return (
    <article
      className={cn(
        "group flex h-full flex-col rounded-card border border-border bg-card p-5 text-card-foreground shadow-card transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lift",
        className
      )}
    >
      <div className="flex items-start gap-3.5">
        <span className="relative inline-flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-primary/10 font-display text-base font-bold text-primary ring-1 ring-border/70">
          <span aria-hidden="true">{getInitials(doctor.name)}</span>
          <SafeImage
            src={doctor.image}
            alt={`Portrait of ${doctor.name}`}
            fill
            sizes="64px"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-[17px] font-bold leading-snug text-foreground">
              <Link
                href={`/doctors/${doctor._id}`}
                className="rounded-md outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                {doctor.name}
              </Link>
            </h3>
            {doctor.verifiedBadge ? (
              <BadgeCheck
                className="mt-0.5 size-[18px] shrink-0 text-primary"
                aria-label="Verified specialist"
              />
            ) : null}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge variant="default">{doctor.department?.name ?? "Specialist"}</Badge>
            {doctor.verifiedBadge ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                <BadgeCheck className="size-3.5" aria-hidden="true" />
                Verified
              </span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
        <p className="flex items-center gap-2">
          <Building2 className="size-4 shrink-0 text-muted-foreground/80" aria-hidden="true" />
          <span className="truncate">{doctor.clinicName}</span>
        </p>
        <p className="flex items-center gap-2">
          <MapPin className="size-4 shrink-0 text-muted-foreground/80" aria-hidden="true" />
          <span className="truncate">{doctor.location}</span>
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-xl border border-border/70 bg-muted/45 px-3 py-2.5">
        <RatingStars rating={doctor.ratingAvg} count={doctor.ratingCount} />
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <BriefcaseMedical className="size-3.5" aria-hidden="true" />
          {doctor.experienceYears}+ yrs experience
        </span>
      </div>

      <div className="mt-3 min-h-[26px]">
        {conditions.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {conditions.slice(0, 2).map((condition) => (
              <span
                key={condition}
                className="inline-flex max-w-full items-center truncate rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                {condition}
              </span>
            ))}
            {conditions.length > 2 ? (
              <span className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                +{conditions.length - 2} more
              </span>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-auto pt-4">
        <div className="flex items-end justify-between gap-3 border-t border-border/80 pt-4">
          <div className="min-w-0">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Consultation fee
            </p>
            <p className="mt-0.5 font-display text-lg font-extrabold leading-tight text-foreground">
              {formatTaka(doctor.fee)}
            </p>
          </div>
          <Button asChild size="sm" className="shrink-0">
            <Link href={`/doctors/${doctor._id}`}>
              View &amp; Book
              <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}

export function DoctorCardSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-card border border-border bg-card p-5 shadow-card">
      <div className="flex items-start gap-3.5">
        <div className="skeleton size-16 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-2.5">
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-5 w-24 rounded-full" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="skeleton h-3.5 w-2/3" />
        <div className="skeleton h-3.5 w-1/3" />
      </div>
      <div className="skeleton mt-4 h-11 w-full" />
      <div className="skeleton mt-3 h-5 w-1/2" />
      <div className="mt-auto flex items-end justify-between gap-3 pt-6">
        <div className="skeleton h-9 w-24" />
        <div className="skeleton h-9 w-28" />
      </div>
    </div>
  );
}
