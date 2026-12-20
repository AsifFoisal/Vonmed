"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  BadgeCheck,
  MapPin,
  Star,
  BriefcaseMedical,
  CalendarClock,
  Heart,
  ArrowRight,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatBdt, formatDateDisplay, formatMode } from "@/lib/utils";
import type { DoctorCard as DoctorCardType } from "@/types/vonmed";

interface DoctorCardProps {
  doctor: DoctorCardType;
  isSaved?: boolean;
  onToggleSave?: (doctorId: string) => void;
  savingBusy?: boolean;
  actionLabel?: string;
}

export function DoctorCard({
  doctor,
  isSaved,
  onToggleSave,
  savingBusy,
  actionLabel = "View & Book",
}: DoctorCardProps) {
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)] transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_14px_34px_rgba(0,102,255,0.12)]">
      {/* Top row: Portrait + Core Identity */}
      <div className="flex items-start gap-4">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-border bg-elevated">
          <Image
            src={doctor.image || "/images/doc-farhana.jpg"}
            alt={doctor.name}
            fill
            sizes="80px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <Badge variant="secondary" className="mb-1.5 max-w-full truncate">
              {doctor.department.name}
            </Badge>
            {onToggleSave && (
              <button
                type="button"
                disabled={savingBusy}
                onClick={() => onToggleSave(doctor._id)}
                aria-label={isSaved ? "Remove from saved specialists" : "Save specialist"}
                className={cn(
                  "cursor-pointer rounded-full p-1.5 transition-colors hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
                  isSaved ? "text-coral" : "text-muted hover:text-coral"
                )}
              >
                <Heart
                  className={cn("h-4 w-4", isSaved && "fill-current")}
                />
              </button>
            )}
          </div>

          <h3 className="font-display flex items-center gap-1.5 text-base font-semibold leading-snug text-foreground">
            <span className="truncate">{doctor.name}</span>
            {doctor.verifiedBadge && (
              <BadgeCheck
                className="h-4 w-4 shrink-0 text-primary"
                aria-label="BMDC Verified Specialist"
              />
            )}
          </h3>

          <div className="mt-1 flex items-center gap-1.5 text-xs text-muted">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="font-semibold text-foreground">
              {doctor.ratingAvg.toFixed(1)}
            </span>
            <span>({doctor.ratingCount} reviews)</span>
          </div>
        </div>
      </div>

      {/* Clinic, City, Experience */}
      <div className="mt-4 space-y-2 text-xs text-muted">
        <p className="flex items-center gap-2 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="truncate">
            {doctor.clinicName} • {doctor.location}
          </span>
        </p>
        <p className="flex items-center gap-2">
          <BriefcaseMedical className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>{doctor.experienceYears} years experience</span>
          <span className="text-border">•</span>
          <span className="truncate">{doctor.licenseNumber}</span>
        </p>
      </div>

      {/* Conditions pills */}
      <div className="mt-3.5 flex flex-wrap gap-1.5">
        {doctor.conditionsTreated.slice(0, 3).map((cond) => (
          <span
            key={cond}
            className="rounded-lg border border-border/80 bg-background px-2 py-0.5 text-[11px] text-muted"
          >
            {cond}
          </span>
        ))}
      </div>

      {/* Next Available Slot Pill (Zocdoc pattern) */}
      <div className="mt-4 rounded-xl border border-primary/15 bg-elevated/45 px-3 py-2 text-xs">
        {doctor.nextAvailableSlot ? (
          <div className="flex items-center justify-between gap-2 text-primary-deep dark:text-primary">
            <span className="flex items-center gap-1.5 font-medium truncate">
              <CalendarClock className="h-3.5 w-3.5 shrink-0" />
              Next: {formatDateDisplay(doctor.nextAvailableSlot.date, "EEE, dd MMM")}{" "}
              {doctor.nextAvailableSlot.startTime}
            </span>
            <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
              {formatMode(doctor.nextAvailableSlot.mode)}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-muted">
            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span>Instant booking schedule available</span>
          </div>
        )}
      </div>

      {/* Footer Fee + Action pinned to bottom */}
      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4 mt-5">
        <div>
          <span className="block text-[11px] uppercase tracking-wider text-muted">
            Consultation
          </span>
          <span className="font-display text-lg font-bold text-foreground">
            {formatBdt(doctor.fee)}
          </span>
        </div>
        <Button size="sm" className="group/btn" asChild>
          <Link href={`/doctors/${doctor._id}`}>
            {actionLabel}
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
          </Link>
        </Button>
      </div>
    </article>
  );
}
