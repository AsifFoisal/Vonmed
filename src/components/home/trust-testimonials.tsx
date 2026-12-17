"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  MessageSquareQuote,
  Quote,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { AnimatedCounter } from "@/components/common/animated-counter";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { RatingStars } from "@/components/common/rating-stars";
import { SectionHeading } from "@/components/common/section-heading";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import type {
  PublicStats,
  StatsResponse,
  TestimonialsResponse,
} from "@/types/api";

function cityCount(stats: PublicStats): number {
  if (Array.isArray(stats.cities)) return stats.cities.length;
  return Number.isFinite(stats.cities) ? Number(stats.cities) : 0;
}

export function TrustTestimonialsSection() {
  const reduce = useReducedMotion();
  const statsQuery = useQuery({
    queryKey: queryKeys.publicStats(),
    queryFn: () => apiFetch<StatsResponse>("/stats/public"),
    staleTime: 5 * 60_000,
  });
  const testimonialsQuery = useQuery({
    queryKey: queryKeys.testimonials(),
    queryFn: () => apiFetch<TestimonialsResponse>("/testimonials"),
    staleTime: 5 * 60_000,
  });

  const testimonials = testimonialsQuery.data?.testimonials ?? [];
  const count = testimonials.length;
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  React.useEffect(() => {
    if (paused || reduce || count <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((previous) => (previous + 1) % count);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, reduce, count, index]);

  const activeIndex = count > 0 ? index % count : 0;
  const active = count > 0 ? testimonials[activeIndex] : null;

  const stats = statsQuery.data?.stats;
  const satisfactionDecimals =
    stats && !Number.isInteger(stats.satisfactionRate) ? 1 : 0;

  const metrics = stats
    ? [
        {
          icon: HeartHandshake,
          value: stats.consultationsCompleted,
          suffix: "+",
          decimals: 0,
          label: "Consultations completed",
        },
        {
          icon: Users,
          value: stats.satisfactionRate,
          suffix: "%",
          decimals: satisfactionDecimals,
          label: "Patient satisfaction",
        },
        {
          icon: ShieldCheck,
          value: stats.totalDoctors,
          suffix: "+",
          decimals: 0,
          label: "Verified specialists",
        },
        {
          icon: Stethoscope,
          value: cityCount(stats),
          suffix: "+",
          decimals: 0,
          label: "Cities covered",
        },
      ]
    : [];

  const goTo = (next: number) => {
    if (count === 0) return;
    setIndex(((next % count) + count) % count);
  };

  return (
    <section className="section-pad border-b border-border bg-surface/60" aria-labelledby="trust-heading">
      <div className="container-page">
        <SectionHeading
          eyebrow="Trust & outcomes"
          title={<span id="trust-heading">Care that earns confidence</span>}
          description="Transparent platform numbers and unfiltered stories from patients who booked their care through Vonmed."
          align="center"
        />

        {statsQuery.isPending ? (
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border lg:grid-cols-4" aria-busy="true" aria-label="Loading platform metrics">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex flex-col items-center gap-3 bg-surface p-6 sm:p-8">
                <Skeleton className="size-10 rounded-xl" />
                <Skeleton className="h-9 w-24" />
                <Skeleton className="h-3.5 w-28" />
              </div>
            ))}
          </div>
        ) : statsQuery.isError ? (
          <ErrorState
            compact
            title="Platform metrics couldn't load"
            message="We couldn't fetch the latest Vonmed numbers. Please retry."
            onRetry={() => void statsQuery.refetch()}
            retrying={statsQuery.isFetching}
          />
        ) : (
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border shadow-card lg:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label} className="flex flex-col items-center bg-surface px-4 py-7 text-center sm:px-6 sm:py-9">
                <span className="mb-4 inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <metric.icon className="size-5" aria-hidden="true" />
                </span>
                <p className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                  <AnimatedCounter
                    value={metric.value}
                    decimals={metric.decimals}
                    suffix={metric.suffix}
                  />
                </p>
                <p className="mt-2 text-sm font-medium text-muted-foreground">{metric.label}</p>
              </div>
            ))}
          </div>
        )}

        <div className="mt-16 sm:mt-20">
          <div className="mx-auto mb-8 max-w-2xl text-center">
            <h3 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              What patients say about Vonmed
            </h3>
            <p className="mt-2.5 text-[15px] text-muted-foreground">
              Real experiences from people who found and booked their specialist here.
            </p>
          </div>

          {testimonialsQuery.isPending ? (
            <div className="mx-auto max-w-3xl rounded-card border border-border bg-card p-7 shadow-card sm:p-10" aria-busy="true" aria-label="Loading testimonials">
              <Skeleton className="size-9 rounded-xl" />
              <div className="mt-5 space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-11/12" />
                <Skeleton className="h-4 w-2/3" />
              </div>
              <div className="mt-7 flex items-center gap-3">
                <Skeleton className="size-11 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
            </div>
          ) : testimonialsQuery.isError ? (
            <ErrorState
              compact
              title="Patient stories couldn't load"
              message="We couldn't fetch testimonials right now. Please try again."
              onRetry={() => void testimonialsQuery.refetch()}
              retrying={testimonialsQuery.isFetching}
            />
          ) : !active ? (
            <EmptyState
              icon={MessageSquareQuote}
              title="Patient stories are on the way"
              description="Approved patient reviews will appear here as consultations are completed."
            />
          ) : (
            <div
              role="region"
              aria-roledescription="carousel"
              aria-label="Patient testimonials"
              className="mx-auto max-w-3xl"
              onMouseEnter={() => setPaused(true)}
              onMouseLeave={() => setPaused(false)}
              onFocusCapture={() => setPaused(true)}
              onBlurCapture={() => setPaused(false)}
            >
              <div className="relative min-h-[300px] rounded-card border border-border bg-card p-7 text-card-foreground shadow-card sm:min-h-[280px] sm:p-10">
                <Quote
                  className="absolute right-7 top-7 size-12 text-primary/10 sm:right-9 sm:top-9"
                  aria-hidden="true"
                />
                <AnimatePresence mode="wait" initial={false}>
                  <motion.figure
                    key={active._id || activeIndex}
                    role="group"
                    aria-roledescription="slide"
                    aria-label={`Testimonial ${activeIndex + 1} of ${count}`}
                    aria-live={paused ? "polite" : "off"}
                    initial={reduce ? false : { opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, x: -20 }}
                    transition={{ duration: reduce ? 0 : 0.35, ease: "easeOut" }}
                    className="flex h-full flex-col"
                  >
                    <RatingStars
                      rating={active.rating}
                      showValue={false}
                      showCount={false}
                      starClassName="size-4"
                    />
                    <blockquote className="mt-4 flex-1 text-pretty font-display text-lg font-medium leading-relaxed text-foreground sm:text-xl">
                      “{active.quote}”
                    </blockquote>
                    <figcaption className="mt-6 flex items-center gap-3">
                      <UserAvatar
                        src={active.image}
                        name={active.patientName}
                        className="size-11"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {active.patientName}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {active.location}
                        </p>
                      </div>
                    </figcaption>
                  </motion.figure>
                </AnimatePresence>
              </div>

              <div className="mt-5 flex items-center justify-center gap-4">
                <Button
                  variant="outline"
                  size="icon-sm"
                  className="rounded-full"
                  aria-label="Previous testimonial"
                  onClick={() => goTo(activeIndex - 1)}
                  disabled={count <= 1}
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                </Button>

                <div className="flex flex-wrap items-center justify-center gap-1.5" aria-label="Choose testimonial">
                  {testimonials.map((item, i) => (
                    <button
                      key={item._id || i}
                      type="button"
                      aria-label={`Show testimonial ${i + 1} of ${count}`}
                      aria-current={i === activeIndex ? "true" : undefined}
                      onClick={() => goTo(i)}
                      className={cn(
                        "h-2 rounded-full outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                        i === activeIndex
                          ? "w-7 bg-primary"
                          : "w-2 bg-border hover:bg-primary/40"
                      )}
                    />
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="icon-sm"
                  className="rounded-full"
                  aria-label="Next testimonial"
                  onClick={() => goTo(activeIndex + 1)}
                  disabled={count <= 1}
                >
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
