"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion, useReducedMotion } from "motion/react";
import {
  Search,
  MapPin,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CalendarCheck,
  CreditCard,
  Video,
  Star,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { DepartmentIcon } from "@/components/departments/department-icon";
import {
  AnimatedCounter,
  ImageReveal,
  MotionReveal,
  fadeLeftVariant,
  fadeUpVariant,
} from "@/components/motion/primitives";
import { cn } from "@/lib/utils";
import type {
  Department,
  DoctorCard as DoctorCardType,
  PublicStats,
  Testimonial,
} from "@/types/vonmed";

const STEPS = [
  {
    step: "01",
    title: "Find Your Specialist",
    description:
      "Filter BMDC-verified Bangladeshi consultants by specialty, hospital, city, and transparent fee.",
    icon: Search,
  },
  {
    step: "02",
    title: "Pick a Live Slot",
    description:
      "Choose an available online telehealth or in-person clinic time window over the next 14 days.",
    icon: CalendarCheck,
  },
  {
    step: "03",
    title: "Instant SSLCommerz Pay",
    description:
      "Confirm your booking immediately with secure BDT payment and receive a verified PDF receipt.",
    icon: CreditCard,
  },
  {
    step: "04",
    title: "Get Care & Digital Rx",
    description:
      "Consult smoothly with your specialist and download your signed digital prescription PDF anytime.",
    icon: Video,
  },
];

export function HomeClient() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [selectedDept, setSelectedDept] = useState("all");
  const [cityQuery, setCityQuery] = useState("");
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);

  const { data: deptData, isLoading: deptLoading } = useQuery({
    queryKey: ["departments"],
    queryFn: () => apiFetch<{ departments: Department[] }>("/departments"),
  });

  const {
    data: featuredData,
    isLoading: featuredLoading,
    isError: featuredError,
    refetch: refetchFeatured,
  } = useQuery({
    queryKey: ["doctors", "featured"],
    queryFn: () =>
      apiFetch<{ doctors: DoctorCardType[] }>("/doctors/featured?limit=6"),
  });

  const { data: statsData } = useQuery({
    queryKey: ["stats", "public"],
    queryFn: () => apiFetch<{ stats: PublicStats }>("/stats/public"),
  });

  const { data: testimonialData } = useQuery({
    queryKey: ["testimonials"],
    queryFn: () => apiFetch<{ testimonials: Testimonial[] }>("/testimonials"),
  });

  const departments = deptData?.departments ?? [];
  const featuredDoctors = featuredData?.doctors ?? [];
  const stats = statsData?.stats;
  const testimonials = testimonialData?.testimonials ?? [];

  useEffect(() => {
    if (prefersReduced || sliderPaused || testimonials.length <= 1) return;
    const timer = setInterval(() => {
      setTestimonialIdx((prev) => (prev + 1) % testimonials.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [prefersReduced, sliderPaused, testimonials.length]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (selectedDept && selectedDept !== "all") {
      params.set("department", selectedDept);
    }
    if (cityQuery.trim()) {
      params.set("location", cityQuery.trim());
    }
    const qs = params.toString();
    router.push(qs ? `/doctors?${qs}` : "/doctors");
  };

  const activeTestimonial = testimonials[testimonialIdx] ?? null;

  return (
    <main className="overflow-x-clip">
      {/* 1. HERO SECTION */}
      <section className="relative border-b border-border bg-gradient-to-br from-background via-elevated/45 to-background py-14 sm:py-20 lg:py-24">
        {/* Subtle radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-primary/10 blur-3xl"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <motion.div
              variants={prefersReduced ? undefined : fadeLeftVariant}
              initial={prefersReduced ? false : "hidden"}
              animate={prefersReduced ? false : "visible"}
              custom={0.2}
              className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-surface px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-primary shadow-xs"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              BMDC-Verified Specialists Across Bangladesh
            </motion.div>

            <motion.h1
              variants={prefersReduced ? undefined : fadeLeftVariant}
              initial={prefersReduced ? false : "hidden"}
              animate={prefersReduced ? false : "visible"}
              custom={0.3}
              className="mt-5 font-display text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-5xl lg:text-[54px]"
            >
              Trusted Specialist Care,{" "}
              <span className="text-primary">Booked in Minutes.</span>
            </motion.h1>

            <motion.p
              variants={prefersReduced ? undefined : fadeLeftVariant}
              initial={prefersReduced ? false : "hidden"}
              animate={prefersReduced ? false : "visible"}
              custom={0.4}
              className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg"
            >
              Connect with senior cardiologists, neurologists, pediatricians,
              and internal medicine consultants across Dhaka, Chattogram,
              Sylhet, and beyond—online or in-clinic with instant slot
              confirmation.
            </motion.p>

            {/* Hero Search Bar */}
            <motion.form
              onSubmit={handleHeroSearch}
              variants={prefersReduced ? undefined : fadeLeftVariant}
              initial={prefersReduced ? false : "hidden"}
              animate={prefersReduced ? false : "visible"}
              custom={0.4}
              className="mt-8 rounded-2xl border border-border bg-surface p-2.5 shadow-[0_20px_50px_rgba(11,85,99,0.10)]"
            >
              <div className="grid gap-2.5 sm:grid-cols-12">
                <div className="sm:col-span-5">
                  <Select value={selectedDept} onValueChange={setSelectedDept}>
                    <SelectTrigger
                      aria-label="Choose specialty or department"
                      className="h-11 border-transparent bg-background/80"
                    >
                      <Stethoscope className="mr-1.5 h-4 w-4 text-primary" />
                      <SelectValue placeholder="All specialties" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All specialties</SelectItem>
                      {departments.map((dept) => (
                        <SelectItem key={dept._id} value={dept.slug}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="relative sm:col-span-4">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" />
                  <Input
                    value={cityQuery}
                    onChange={(e) => setCityQuery(e.target.value)}
                    placeholder="City (e.g. Dhaka)"
                    aria-label="Filter by city"
                    className="h-11 border-transparent bg-background/80 pl-9"
                  />
                </div>

                <div className="sm:col-span-3">
                  <Button
                    type="submit"
                    size="lg"
                    className="h-11 w-full rounded-xl font-semibold"
                  >
                    <Search className="h-4 w-4" />
                    Find Doctor
                  </Button>
                </div>
              </div>
            </motion.form>

            {/* Secondary AI CTA + Trust Strip */}
            <motion.div
              variants={prefersReduced ? undefined : fadeUpVariant}
              initial={prefersReduced ? false : "hidden"}
              animate={prefersReduced ? false : "visible"}
              custom={0.5}
              className="mt-6 flex flex-wrap items-center gap-4"
            >
              <Button variant="coral" asChild>
                <Link href="/ai-assistant">
                  <Sparkles className="h-4 w-4" />
                  Talk to AI Health Assistant
                </Link>
              </Button>
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  Zero hidden platform fee
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-primary" />
                  Live 14-day schedule
                </span>
              </div>
            </motion.div>
          </div>

          {/* Right Editorial Hero Visual + Rotating Badge */}
          <div className="relative lg:col-span-5">
            <ImageReveal className="aspect-[4/3] w-full rounded-3xl border border-border shadow-[0_24px_60px_rgba(11,85,99,0.14)] lg:aspect-[4/4.3]">
              <Image
                src="/images/hero-clinic.jpg"
                alt="Modern Vonmed specialist consultation suite in Dhaka"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
              />
            </ImageReveal>

            {/* Rotating Circular Badge */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 40 }}
              animate={prefersReduced ? false : { opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.2 }}
              className="absolute -bottom-5 -left-2 hidden sm:flex items-center gap-3 rounded-2xl border border-border bg-surface/95 p-3.5 shadow-xl backdrop-blur-md"
            >
              <motion.div
                animate={prefersReduced ? undefined : { rotate: 360 }}
                transition={
                  prefersReduced
                    ? undefined
                    : { repeat: Infinity, duration: 10, ease: "linear" }
                }
                className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-primary/40 bg-elevated/60 text-primary"
              >
                <ShieldCheck className="h-6 w-6" />
              </motion.div>
              <div>
                <p className="font-display text-sm font-bold text-foreground">
                  100% Verified Panel
                </p>
                <p className="text-xs text-muted">
                  BMDC license audited
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED MEDICAL SPECIALISTS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <MotionReveal variant="fadeUp" delay={0.2}>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                Featured Consultants
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Verified Medical Specialists
              </h2>
              <p className="mt-2 max-w-xl text-sm text-muted sm:text-base">
                Book directly with Bangladesh&apos;s top-rated consultants across
                leading hospitals and telehealth clinics.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/doctors">
                View all specialists
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </MotionReveal>

        {featuredLoading ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-80 rounded-2xl" />
            ))}
          </div>
        ) : featuredError ? (
          <div className="mt-10 rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="text-sm text-muted">
              Could not load featured specialists right now.
            </p>
            <Button className="mt-4" onClick={() => refetchFeatured()}>
              Retry
            </Button>
          </div>
        ) : (
          <div className="mt-10 grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredDoctors.map((doc, idx) => (
              <MotionReveal
                key={doc._id}
                variant="fadeUp"
                delay={0.2 + Math.min(idx, 3) * 0.1}
                className="h-full"
              >
                <DoctorCard doctor={doc} />
              </MotionReveal>
            ))}
          </div>
        )}
      </section>

      {/* 3. BROWSE BY DEPARTMENT / SPECIALTY */}
      <section
        id="departments"
        className="border-y border-border bg-surface/70 py-16 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MotionReveal variant="fadeUp" delay={0.2}>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                Clinics & Departments
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Browse by Medical Specialty
              </h2>
              <p className="mt-2 text-sm text-muted sm:text-base">
                Select a clinical department to filter verified specialists with
                immediate opening slots.
              </p>
            </div>
          </MotionReveal>

          {deptLoading ? (
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-40 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="mt-10 grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((dept, idx) => (
                <MotionReveal
                  key={dept._id}
                  variant="fadeLeft"
                  delay={0.2 + Math.min(idx, 5) * 0.08}
                  className="h-full"
                >
                  <Link
                    href={`/doctors?department=${encodeURIComponent(dept.slug)}`}
                    className="group flex h-full flex-col rounded-2xl border border-border bg-background p-6 transition-all duration-300 hover:translate-x-1 hover:border-primary/40 hover:bg-surface hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <DepartmentIcon name={dept.icon} className="h-6 w-6" />
                      </div>
                      <span className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted">
                        {dept.doctorCount ?? 0}{" "}
                        {(dept.doctorCount ?? 0) === 1
                          ? "Specialist"
                          : "Specialists"}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
                      {dept.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
                      {dept.description}
                    </p>
                    <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs font-semibold text-primary">
                      Explore {dept.name}
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </Link>
                </MotionReveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. HOW VONMED WORKS */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
      >
        <MotionReveal variant="fadeUp" delay={0.2}>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
              Simple Care Workflow
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              How Vonmed Works
            </h2>
            <p className="mt-2 text-sm text-muted sm:text-base">
              From finding the right consultant to receiving your signed digital
              prescription—designed to be calm and effortless.
            </p>
          </div>
        </MotionReveal>

        <div className="relative mt-14">
          {/* Desktop connecting line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[12%] right-[12%] top-9 hidden h-0.5 bg-gradient-to-r from-primary/20 via-primary/50 to-primary/20 lg:block"
          />

          <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <MotionReveal
                  key={item.step}
                  variant="fadeUp"
                  delay={0.2 + idx * 0.1}
                  className="h-full"
                >
                  <div className="relative flex h-full flex-col rounded-2xl border border-border bg-surface p-6 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="font-display text-2xl font-bold text-primary/25">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-lg font-semibold text-foreground">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {item.description}
                    </p>
                  </div>
                </MotionReveal>
              );
            })}
          </div>
        </div>

        <div className="mt-10 text-center">
          <Button size="lg" asChild>
            <Link href="/doctors">
              Browse Open Consultation Slots
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* 5. TRUST METRICS & TESTIMONIAL SLIDER */}
      <section className="border-y border-border bg-primary-deep text-white dark:bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          {/* Metrics Band */}
          <div className="grid gap-6 rounded-3xl border border-white/15 bg-white/5 p-6 backdrop-blur-xs sm:grid-cols-2 sm:p-8 lg:grid-cols-4">
            <div>
              <p className="font-display text-3xl font-bold sm:text-4xl">
                <AnimatedCounter
                  value={Math.max(stats?.consultationsCompleted ?? 1200, 4)}
                  suffix="+"
                />
              </p>
              <p className="mt-1 text-sm text-white/75">
                Consultations Completed
              </p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold sm:text-4xl">
                <AnimatedCounter
                  value={stats?.satisfactionRate ?? 98.4}
                  decimals={1}
                  suffix="%"
                />
              </p>
              <p className="mt-1 text-sm text-white/75">
                Patient Satisfaction Rate
              </p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold sm:text-4xl">
                <AnimatedCounter value={stats?.totalDoctors ?? 7} suffix="+" />
              </p>
              <p className="mt-1 text-sm text-white/75">
                Verified Medical Specialists
              </p>
            </div>
            <div>
              <p className="font-display text-3xl font-bold sm:text-4xl">
                <AnimatedCounter value={stats?.cities ?? 5} />
              </p>
              <p className="mt-1 text-sm text-white/75">
                Major Bangladeshi Cities Covered
              </p>
            </div>
          </div>

          {/* Testimonial Slider */}
          <div
            className="mt-12 grid items-center gap-8 lg:grid-cols-12"
            onMouseEnter={() => setSliderPaused(true)}
            onMouseLeave={() => setSliderPaused(false)}
            onFocus={() => setSliderPaused(true)}
            onBlur={() => setSliderPaused(false)}
          >
            <MotionReveal variant="fadeUp" delay={0.2} className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-elevated">
                Patient Stories
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Trusted by Families Across Bangladesh
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
                Real feedback from patients who booked online and in-clinic
                consultations on Vonmed.
              </p>

              {testimonials.length > 1 && (
                <div className="mt-6 flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Previous testimonial"
                    onClick={() =>
                      setTestimonialIdx(
                        (prev) =>
                          (prev - 1 + testimonials.length) % testimonials.length
                      )
                    }
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next testimonial"
                    onClick={() =>
                      setTestimonialIdx(
                        (prev) => (prev + 1) % testimonials.length
                      )
                    }
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <div className="ml-2 flex items-center gap-1.5">
                    {testimonials.map((t, idx) => (
                      <button
                        key={t._id}
                        type="button"
                        aria-label={`View testimonial ${idx + 1}`}
                        onClick={() => setTestimonialIdx(idx)}
                        className={cn(
                          "h-2 cursor-pointer rounded-full transition-all",
                          idx === testimonialIdx
                            ? "w-6 bg-coral"
                            : "w-2 bg-white/35 hover:bg-white/60"
                        )}
                      />
                    ))}
                  </div>
                </div>
              )}
            </MotionReveal>

            <div className="lg:col-span-7">
              {activeTestimonial && (
                <div
                  aria-live="polite"
                  className="rounded-3xl border border-white/15 bg-white/10 p-7 backdrop-blur-sm sm:p-9"
                >
                  <div className="flex items-center gap-1 text-amber-300">
                    {Array.from({ length: activeTestimonial.rating }).map(
                      (_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      )
                    )}
                  </div>
                  <blockquote className="mt-4 font-display text-lg leading-relaxed text-white sm:text-xl">
                    &ldquo;{activeTestimonial.quote}&rdquo;
                  </blockquote>
                  <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4">
                    <div>
                      <p className="font-semibold text-white">
                        {activeTestimonial.patientName}
                      </p>
                      <p className="text-xs text-white/75">
                        {activeTestimonial.location}
                      </p>
                    </div>
                    <span className="rounded-full bg-white/10 px-3 py-1 text-xs text-elevated">
                      Verified Patient
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 6. CLOSING CTA BAND */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <MotionReveal variant="fadeUp" delay={0.2}>
          <div className="flex flex-col items-start justify-between gap-8 rounded-3xl border border-primary/20 bg-gradient-to-r from-elevated/70 via-surface to-elevated/40 p-8 sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                Ready When You Are
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Book a verified specialist in minutes
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                Not sure which department matches your symptoms? Start with our
                AI Health Assistant for instant triage guidance and direct
                specialist matches.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link href="/doctors">
                  Find Specialists
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="coral" asChild>
                <Link href="/ai-assistant">
                  <Sparkles className="h-4 w-4" />
                  AI Health Assistant
                </Link>
              </Button>
            </div>
          </div>
        </MotionReveal>
      </section>
    </main>
  );
}
