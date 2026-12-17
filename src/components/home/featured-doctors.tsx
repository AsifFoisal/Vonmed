"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, UserRoundSearch } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Reveal } from "@/components/common/motion";
import { SectionHeading } from "@/components/common/section-heading";
import { DoctorCard, DoctorCardSkeleton } from "@/components/doctors/doctor-card";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import type { FeaturedDoctorsResponse } from "@/types/api";

export function FeaturedDoctors() {
  const featuredQuery = useQuery({
    queryKey: queryKeys.featuredDoctors(6),
    queryFn: () => apiFetch<FeaturedDoctorsResponse>("/doctors/featured?limit=6"),
    staleTime: 3 * 60_000,
  });

  const doctors = (featuredQuery.data?.doctors ?? []).slice(0, 6);

  return (
    <section className="section-pad bg-background" aria-labelledby="featured-specialists-heading">
      <div className="container-page">
        <SectionHeading
          eyebrow="Featured specialists"
          title={
            <span id="featured-specialists-heading">
              Meet specialists patients trust
            </span>
          }
          description="BMDC-verified consultants from leading hospitals and clinics across Bangladesh — compare experience, fees and reviews before you book."
          action={
            <Button asChild variant="outline">
              <Link href="/doctors">
                View all specialists
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          }
        />

        {featuredQuery.isPending ? (
          <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Loading featured specialists">
            {Array.from({ length: 6 }).map((_, index) => (
              <DoctorCardSkeleton key={index} />
            ))}
          </div>
        ) : featuredQuery.isError ? (
          <ErrorState
            title="Featured specialists couldn't load"
            message="We couldn't fetch the featured specialists right now. Please retry, or browse the full directory instead."
            onRetry={() => void featuredQuery.refetch()}
            retrying={featuredQuery.isFetching}
          />
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={UserRoundSearch}
            title="No featured specialists yet"
            description="Our clinical team is onboarding verified specialists. Browse the full directory in the meantime."
            action={
              <Button asChild>
                <Link href="/doctors">Browse all specialists</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {doctors.map((doctor, index) => (
              <Reveal key={doctor._id} delay={Math.min(index, 5) * 0.06} className="h-full">
                <DoctorCard doctor={doctor} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
