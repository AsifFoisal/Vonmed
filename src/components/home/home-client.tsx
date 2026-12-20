"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useReducedMotion } from "motion/react";
import {
  Search,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  CalendarCheck,
  CreditCard,
  Video,
  Star,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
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
import { MotionReveal, AnimatedCounter } from "@/components/motion/primitives";
import { HeroSilhouette } from "@/components/home/hero-silhouette";
import { cn, formatBdt } from "@/lib/utils";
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
    title: "Instant Stripe Checkout",
    description:
      "Confirm your booking immediately with secure card payment via Stripe and receive a verified PDF receipt.",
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

const HERO_PORTRAITS = [
  "/images/doc-farhana.jpg",
  "/images/doc-kamrul.jpg",
  "/images/doc-nusrat.jpg",
  "/images/doc-mahmud.jpg",
];

const HERO_PILL_POSITIONS = [
  "left-[10%] top-[10%]",
  "right-[12%] top-[8%]",
  "right-[3%] top-[32%]",
  "left-[8%] top-[54%]",
  "right-[18%] top-[56%]",
  "right-[2%] bottom-[4%]",
];

const HERO_PILL_TONES = [
  "dept-pill-blue",
  "dept-pill-frost",
  "dept-pill-blue",
  "dept-pill-blue",
  "dept-pill-coral",
  "dept-pill-blue",
];

const HERO_PILL_ROTATIONS = [34, 32, 8, -42, 42, -38];

const SOCIAL_LINKS = [
  {
    label: "Instagram",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    ),
  },
  {
    label: "Telegram",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M21.93 3.24a1.5 1.5 0 0 0-1.64-.24L2.5 10.6a1.5 1.5 0 0 0 .14 2.81l4.87 1.62 1.88 5.66a1.5 1.5 0 0 0 2.52.58l2.6-2.54 4.35 3.16a1.5 1.5 0 0 0 2.34-.91l2.87-16.1a1.5 1.5 0 0 0-.14-1.64ZM9.7 14.37l7.92-5.4-6.18 6.95-.52 3.1-1.22-4.65Z" />
      </svg>
    ),
  },
  {
    label: "X",
    icon: (
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
];

function HeroDoctorCard({
  doctor,
  portrait,
  center,
}: {
  doctor: DoctorCardType;
  portrait: string;
  center?: boolean;
}) {
  const [src, setSrc] = useState(doctor.image?.trim() || portrait);
  const [failed, setFailed] = useState(false);
  const initials =
    doctor.name
      .replace(/^Dr\.?\s*/i, "")
      .split(/\s+/)
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "VM";

  const handleError = () => {
    if (src !== portrait) {
      setSrc(portrait);
    } else {
      setFailed(true);
    }
  };

  return (
    <Link
      href={`/doctors/${doctor._id}`}
      aria-label={`View ${doctor.name}, ${doctor.department.name}`}
      title={`${doctor.name} — ${doctor.department.name} (${formatBdt(doctor.fee)})`}
      className={cn(
        "hero-doctor-card group relative block aspect-square overflow-hidden rounded-[22px] bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        center ? "hero-doctor-card-center" : "border border-border/70"
      )}
    >
      {failed ? (
        <span
          aria-hidden="true"
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-accent/60 via-surface to-primary/25 font-display text-3xl font-bold text-primary"
        >
          {initials}
        </span>
      ) : (
        <Image
          src={src}
          alt=""
          fill
          sizes="(max-width: 640px) 45vw, 220px"
          className="object-cover object-top"
          onError={handleError}
        />
      )}
      <span className="pointer-events-none absolute inset-x-0 bottom-0 block bg-gradient-to-t from-slate-900/80 via-slate-900/40 to-transparent p-2.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
        <span className="block truncate text-[12px] font-semibold leading-tight text-white">
          {doctor.name}
        </span>
        <span className="block truncate text-[10.5px] text-blue-200">
          {doctor.department.name} • ★{" "}
          {doctor.ratingAvg > 0 ? doctor.ratingAvg.toFixed(1) : "New"}
        </span>
      </span>
    </Link>
  );
}

function SeeAllCard() {
  return (
    <Link
      href="/doctors"
      className="flex aspect-square items-center justify-center gap-2 rounded-[22px] bg-elevated text-[14px] font-semibold text-foreground transition-all duration-200 hover:-translate-y-1 hover:bg-[#dfeafa] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 dark:hover:bg-elevated/70"
    >
      <span>See all</span>
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

export function HomeClient() {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [sliderPaused, setSliderPaused] = useState(false);
  const [doctorStart, setDoctorStart] = useState(0);
  const [heroDepartment, setHeroDepartment] = useState("all");
  const [heroCity, setHeroCity] = useState("");

  const handleHeroSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (heroDepartment && heroDepartment !== "all") {
      params.set("department", heroDepartment);
    }
    const city = heroCity.trim();
    if (city) params.set("location", city);
    const query = params.toString();
    router.push(query ? `/doctors?${query}` : "/doctors");
  };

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

  const doctorCount = featuredDoctors.length;
  const visibleDoctors = Array.from(
    { length: Math.min(3, doctorCount) },
    (_, offset) => {
      const index = (doctorStart + offset) % doctorCount;
      return {
        doctor: featuredDoctors[index],
        portrait: HERO_PORTRAITS[index % HERO_PORTRAITS.length],
      };
    }
  );

  const heroPills = [
    ...departments.slice(0, 6).map((dept, idx) => ({
      key: dept._id,
      label: dept.name,
      href: `/doctors?department=${encodeURIComponent(dept.slug)}`,
      position: HERO_PILL_POSITIONS[idx % HERO_PILL_POSITIONS.length],
      tone: HERO_PILL_TONES[idx % HERO_PILL_TONES.length],
      rotate: HERO_PILL_ROTATIONS[idx % HERO_PILL_ROTATIONS.length],
    })),
    {
      key: "ai-triage",
      label: "AI Triage",
      href: "/ai-assistant",
      position: "left-[40%] top-[30%]",
      tone: "dept-pill-coral",
      rotate: -18,
    },
    {
      key: "telehealth",
      label: "Telehealth",
      href: "/doctors",
      position: "left-[42%] top-[76%]",
      tone: "dept-pill-frost",
      rotate: -10,
    },
  ];

  const cycleDoctors = (direction: 1 | -1) => {
    if (doctorCount <= 1) return;
    setDoctorStart((prev) => (prev + direction + doctorCount) % doctorCount);
  };

  useEffect(() => {
    if (prefersReduced || sliderPaused || testimonials.length <= 1) return;
    const timer = setInterval(() => {
      setTestimonialIdx((prev) => (prev + 1) % testimonials.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [prefersReduced, sliderPaused, testimonials.length]);

  const activeTestimonial = testimonials[testimonialIdx] ?? null;

  return (
    <main className="overflow-x-clip">
      {/* 1. HERO SECTION */}
      <section className="px-3 pb-4 pt-5 sm:px-6 sm:pt-6 md:px-10">
        <div className="relative mx-auto w-full max-w-[1320px] overflow-hidden rounded-[24px] bg-surface px-5 pb-10 pt-6 shadow-[0_32px_80px_-24px_rgba(15,23,42,0.16)] sm:rounded-[32px] sm:px-10 sm:pb-12 sm:pt-8 lg:px-14 lg:pb-14 lg:pt-10">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-8">
            {/* LEFT COLUMN */}
            <section className="flex flex-col justify-between lg:col-span-7 lg:pr-6">
              <div className="max-w-[600px]">
                <h1 className="font-display text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[52px] xl:text-[62px]">
                  Your trusted partner in healthcare
                </h1>
                <p className="mt-6 max-w-[490px] text-[15px] leading-[1.6] text-muted sm:text-[16px]">
                  Our verified medical specialists, live consultation slots, and
                  built-in AI health assistant help you book smarter, get care
                  faster, and stay confident at every step.
                </p>

                <form
                  onSubmit={handleHeroSearch}
                  role="search"
                  aria-label="Find a specialist"
                  className="mt-6 max-w-[590px] rounded-[18px] border border-border bg-elevated/70 p-1.5 shadow-[0_10px_26px_-18px_rgba(15,23,42,0.28)] backdrop-blur-sm"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
                    <div className="flex min-w-0 flex-[1.15] flex-col justify-center rounded-[13px] bg-surface px-3 py-1.5 focus-within:ring-2 focus-within:ring-primary/35">
                      <label
                        htmlFor="hero-department"
                        className="flex items-center gap-1 whitespace-nowrap text-[9.5px] font-semibold uppercase leading-none tracking-[0.09em] text-muted"
                      >
                        <Stethoscope
                          className="h-2.5 w-2.5 text-primary"
                          aria-hidden="true"
                        />
                        Specialty / Department
                      </label>
                      <Select
                        value={heroDepartment}
                        onValueChange={setHeroDepartment}
                        disabled={deptLoading}
                      >
                        <SelectTrigger
                          id="hero-department"
                          className="mt-1 h-auto w-full gap-1 rounded-none border-0 bg-transparent p-0 text-[13px] font-medium leading-[18px] text-foreground shadow-none focus:outline-none focus:ring-0 disabled:cursor-wait disabled:opacity-60 [&>svg]:h-3.5 [&>svg]:w-3.5"
                        >
                          <SelectValue placeholder="All departments">
                            {deptLoading
                              ? "Loading departments..."
                              : heroDepartment === "all"
                                ? "All departments"
                                : departments.find(
                                    (d) => d.slug === heroDepartment
                                  )?.name ?? "All departments"}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent
                          sideOffset={6}
                          className="min-w-[200px] max-h-64"
                        >
                          <SelectItem
                            value="all"
                            className="py-1.5 pl-8 pr-3 text-[13px]"
                          >
                            All departments
                          </SelectItem>
                          {departments.map((dept) => (
                            <SelectItem
                              key={dept._id}
                              value={dept.slug}
                              className="py-1.5 pl-8 pr-3 text-[13px]"
                            >
                              {dept.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div
                      aria-hidden="true"
                      className="hidden w-px self-stretch bg-border sm:block"
                    />

                    <div className="flex min-w-0 flex-[0.85] flex-col justify-center rounded-[13px] bg-surface px-3 py-1.5 focus-within:ring-2 focus-within:ring-primary/35">
                      <label
                        htmlFor="hero-city"
                        className="flex items-center gap-1 whitespace-nowrap text-[9.5px] font-semibold uppercase leading-none tracking-[0.09em] text-muted"
                      >
                        <MapPin
                          className="h-2.5 w-2.5 text-primary"
                          aria-hidden="true"
                        />
                        City
                      </label>
                      <input
                        id="hero-city"
                        type="text"
                        value={heroCity}
                        onChange={(e) => setHeroCity(e.target.value)}
                        placeholder="e.g. Dhaka, Chattogram"
                        maxLength={80}
                        autoComplete="address-level2"
                        className="mt-1 w-full bg-transparent text-[13px] font-medium leading-[18px] text-foreground outline-none placeholder:font-normal placeholder:text-muted/65"
                      />
                    </div>

                    <button
                      type="submit"
                      className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[13px] bg-primary px-4 py-2.5 text-[13px] font-semibold text-primary-foreground shadow-md shadow-primary/20 transition-all hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-elevated active:scale-[0.99] sm:py-0"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      Find Specialists
                    </button>
                  </div>
                </form>

                <div className="mt-5 flex flex-wrap items-center gap-3.5">
                  <Link
                    href="/ai-assistant"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-surface px-6 py-3 text-[14px] font-semibold text-foreground transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:bg-elevated active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                    Talk to AI Health Assistant
                  </Link>
                  <Link
                    href="/doctors"
                    className="inline-flex items-center justify-center gap-1.5 rounded-full px-2 py-2 text-[13.5px] font-semibold text-primary transition-colors hover:text-primary-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  >
                    Book an Appointment
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              {/* Meet Our Medical Experts carousel */}
              <div id="specialists" className="mt-14 lg:mt-20">
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-[16px] font-semibold text-foreground">
                    Meet Our Medical Experts
                  </h2>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => cycleDoctors(-1)}
                      disabled={doctorCount <= 1}
                      aria-label="Previous specialist"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowLeft className="h-[18px] w-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => cycleDoctors(1)}
                      disabled={doctorCount <= 1}
                      aria-label="Next specialist"
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md shadow-primary/25 transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowRight className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 items-center gap-3.5 sm:grid-cols-4 sm:gap-4">
                  {featuredLoading ? (
                    <>
                      {Array.from({ length: 3 }).map((_, i) => (
                        <Skeleton
                          key={i}
                          className="aspect-square rounded-[22px]"
                        />
                      ))}
                      <SeeAllCard />
                    </>
                  ) : visibleDoctors.length > 0 ? (
                    <>
                      {visibleDoctors.map(({ doctor, portrait }, idx) => (
                        <HeroDoctorCard
                          key={doctor._id}
                          doctor={doctor}
                          portrait={portrait}
                          center={idx === 1}
                        />
                      ))}
                      <SeeAllCard />
                    </>
                  ) : (
                    <>
                      <div className="col-span-2 rounded-[22px] bg-elevated p-5 text-xs leading-relaxed text-muted sm:col-span-3 sm:text-sm">
                        Our verified specialist panel is being updated. Browse
                        all specialists to check today&apos;s availability.
                      </div>
                      <SeeAllCard />
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* RIGHT COLUMN — blue hero card */}
            <section className="relative mt-10 flex justify-center lg:col-span-5 lg:mt-10 lg:justify-end">
              <div className="hero-blue-card relative flex h-[490px] w-full max-w-[460px] flex-col justify-end overflow-visible px-4 pb-4 pt-6 sm:h-[540px]">
                {/* Floating social pill */}
                <aside
                  aria-label="Vonmed on social media"
                  className="social-pill absolute left-2 top-12 z-30 flex flex-col items-center gap-4 rounded-full px-2.5 py-4 sm:-left-6 sm:top-16"
                >
                  {SOCIAL_LINKS.map((social) => (
                    <button
                      key={social.label}
                      type="button"
                      aria-label={`Vonmed on ${social.label}`}
                      onClick={() =>
                        toast(
                          `Follow Vonmed on ${social.label} — our channel is launching soon.`
                        )
                      }
                      className="cursor-pointer text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      {social.icon}
                    </button>
                  ))}
                </aside>

                {/* Split bio / hologram silhouette */}
                <div
                  aria-hidden="true"
                  className="hologram-float pointer-events-none absolute inset-x-0 -top-14 bottom-0 z-10 flex items-end justify-center sm:-top-16"
                >
                  <HeroSilhouette />
                </div>

                {/* Scattered glass department pills */}
                <div className="relative z-20 h-[215px] w-full sm:h-[235px]">
                  {heroPills.map((pill) => (
                    <Link
                      key={pill.key}
                      href={pill.href}
                      style={{ transform: `rotate(${pill.rotate}deg)` }}
                      className={cn(
                        "dept-pill absolute z-30 whitespace-nowrap rounded-full px-4 py-2 text-[12.5px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 sm:px-5 sm:py-2.5 sm:text-[13.5px]",
                        pill.tone,
                        pill.position
                      )}
                    >
                      {pill.label}
                    </Link>
                  ))}
                </div>
              </div>
            </section>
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
                Clinics &amp; Departments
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
                    className="group flex h-full flex-col rounded-2xl border border-border bg-surface p-6 transition-all duration-300 hover:translate-x-1 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <DepartmentIcon name={dept.icon} className="h-6 w-6" />
                      </div>
                      <span className="rounded-full border border-border bg-elevated px-3 py-1 text-xs font-medium text-muted">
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
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">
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
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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
                  <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/15 pt-4">
                    <div className="flex min-w-0 items-center gap-3">
                      {activeTestimonial.image ? (
                        <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-white/30 bg-white/10">
                          <Image
                            src={activeTestimonial.image}
                            alt={activeTestimonial.patientName}
                            fill
                            sizes="44px"
                            className="object-cover"
                          />
                        </span>
                      ) : (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-sm font-semibold text-white">
                          {activeTestimonial.patientName.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-white">
                          {activeTestimonial.patientName}
                        </p>
                        <p className="truncate text-xs text-white/75">
                          {activeTestimonial.location}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs text-accent">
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
          <div className="flex flex-col items-start justify-between gap-8 rounded-3xl border border-primary/20 bg-gradient-to-r from-elevated/80 via-surface to-elevated/50 p-8 sm:p-12 lg:flex-row lg:items-center">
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
