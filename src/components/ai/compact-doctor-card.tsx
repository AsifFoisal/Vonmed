import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Building2, MapPin } from "lucide-react";
import { RatingStars } from "@/components/common/rating-stars";
import { SafeImage } from "@/components/common/safe-image";
import { cn, formatTaka, getInitials } from "@/lib/utils";
import type { DoctorCard } from "@/types/api";

/** Compact doctor recommendation card used inside AI assistant replies. */
export function CompactDoctorCard({
  doctor,
  className,
}: {
  doctor: DoctorCard;
  className?: string;
}) {
  return (
    <Link
      href={`/doctors/${doctor._id}`}
      className={cn(
        "group flex items-center gap-3 rounded-xl border border-border bg-background/70 p-2.5 outline-none transition-all duration-200 hover:border-primary/40 hover:bg-primary/[0.04] focus-visible:ring-2 focus-visible:ring-ring/60",
        className
      )}
    >
      <span className="relative inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 font-display text-xs font-bold text-primary ring-1 ring-border/70">
        {getInitials(doctor.name)}
        <SafeImage
          src={doctor.image}
          alt=""
          fill
          sizes="44px"
          className="object-cover"
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[13px] font-bold text-foreground group-hover:text-primary">
            {doctor.name}
          </span>
          {doctor.verifiedBadge ? (
            <BadgeCheck className="size-3.5 shrink-0 text-primary" aria-label="Verified" />
          ) : null}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
          <span className="truncate">{doctor.department?.name ?? "Specialist"}</span>
          <span className="inline-flex items-center gap-0.5">
            <Building2 className="size-3" aria-hidden="true" />
            <span className="max-w-[110px] truncate">{doctor.clinicName}</span>
          </span>
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]">
          <span className="font-semibold text-foreground">{formatTaka(doctor.fee)}</span>
          <RatingStars
            rating={doctor.ratingAvg}
            showCount={false}
            starClassName="size-3"
            className="gap-1"
          />
          <span className="inline-flex items-center gap-0.5 text-muted-foreground">
            <MapPin className="size-3" aria-hidden="true" />
            <span className="max-w-[80px] truncate">{doctor.location}</span>
          </span>
        </span>
      </span>
      <ArrowUpRight
        className="size-4 shrink-0 text-muted-foreground transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
        aria-hidden="true"
      />
    </Link>
  );
}
