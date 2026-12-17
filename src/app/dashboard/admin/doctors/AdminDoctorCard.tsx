"use client";

import {
  BadgeCheck,
  Ban,
  Clock,
  FileSearch,
  MapPin,
  MessageSquare,
} from "lucide-react";
import { RatingStars } from "@/components/common/rating-stars";
import { VerificationStatusBadge } from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import {
  formatDateValue,
  formatTaka,
  truncateText,
} from "@/lib/utils";
import type { AdminDoctor, VerificationStatus } from "@/types/api";

function normalizeStatus(status: unknown): VerificationStatus {
  return status === "approved" || status === "rejected" ? status : "pending";
}

interface AdminDoctorCardProps {
  doctor: AdminDoctor;
  onReview: (doctor: AdminDoctor) => void;
}

/** One doctor application / account row in the admin verification queue. */
export function AdminDoctorCard({ doctor, onReview }: AdminDoctorCardProps) {
  const status = normalizeStatus(doctor.doctorProfile?.verificationStatus);
  const licenseNumber =
    doctor.doctorProfile?.licenseNumber?.trim() ||
    doctor.licenseNumber?.trim() ||
    "Not provided";
  const experience = Number(doctor.experienceYears);
  const feedback = doctor.doctorProfile?.verificationFeedback?.trim();
  const departmentName = doctor.department?.name ?? "Unassigned department";

  return (
    <article className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card transition-shadow duration-200 hover:shadow-lift sm:p-6">
      {/* Header */}
      <div className="flex items-start gap-3.5">
        <UserAvatar
          src={doctor.image}
          name={doctor.name}
          className="size-14"
          textClassName="text-base"
          sizes="112px"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-display text-lg font-bold tracking-tight text-foreground">
                {doctor.name || "Unnamed doctor"}
              </h3>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {doctor.email || "No email on file"}
              </p>
            </div>
            <VerificationStatusBadge status={status} />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex w-fit items-center gap-1 rounded-full border border-primary/25 bg-primary/[0.07] px-2.5 py-0.5 text-[11px] font-semibold leading-5 text-primary">
              {departmentName}
            </span>
            {doctor.verifiedBadge ? (
              <span className="inline-flex w-fit items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold leading-5 text-emerald-700 dark:text-emerald-300">
                <BadgeCheck className="size-3.5" aria-hidden="true" />
                Verified badge
              </span>
            ) : null}
            {doctor.isSuspended ? (
              <span className="inline-flex w-fit items-center gap-1 rounded-full border border-rose-500/25 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold leading-5 text-rose-700 dark:text-rose-300">
                <Ban className="size-3.5" aria-hidden="true" />
                Suspended
              </span>
            ) : null}
          </div>
        </div>
      </div>

      {/* Key facts */}
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border border-border/70 bg-background/45 p-3.5 text-xs">
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            BMDC licence
          </dt>
          <dd className="mt-1 truncate font-mono text-[11px] font-semibold text-foreground">
            {licenseNumber}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Experience
          </dt>
          <dd className="mt-1 font-semibold text-foreground">
            {Number.isFinite(experience) && experience > 0
              ? `${experience} year${experience === 1 ? "" : "s"}`
              : "Not specified"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Consultation fee
          </dt>
          <dd className="mt-1 font-semibold tabular-nums text-foreground">
            {formatTaka(doctor.fee)}
          </dd>
        </div>
        <div>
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
        <div className="col-span-2">
          <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Clinic &amp; location
          </dt>
          <dd className="mt-1 flex items-start gap-1.5 font-medium leading-relaxed text-foreground">
            <MapPin
              className="mt-0.5 size-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span className="min-w-0">
              {doctor.clinicName || "Clinic not specified"}
              {doctor.location ? ` · ${doctor.location}` : ""}
            </span>
          </dd>
        </div>
      </dl>

      {/* Rejection feedback summary */}
      {status === "rejected" && feedback ? (
        <p className="mt-3.5 flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.04] px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
          <MessageSquare
            className="mt-0.5 size-3.5 shrink-0 text-rose-600 dark:text-rose-300"
            aria-hidden="true"
          />
          <span>
            <span className="font-semibold text-foreground">
              Feedback sent:{" "}
            </span>
            {truncateText(feedback, 150)}
          </span>
        </p>
      ) : null}

      {/* Actions pinned to the bottom */}
      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
          <Button
            type="button"
            size="sm"
            variant={status === "pending" ? "default" : "outline"}
            onClick={() => onReview(doctor)}
          >
            <FileSearch aria-hidden="true" />
            {status === "pending" ? "Review & verify" : "Open file"}
          </Button>
          <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-muted-foreground">
            <Clock className="size-3.5" aria-hidden="true" />
            Applied {formatDateValue(doctor.createdAt, "d MMM yyyy")}
          </span>
        </div>
      </div>
    </article>
  );
}
