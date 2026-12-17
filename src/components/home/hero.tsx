"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  ArrowRight,
  CalendarCheck2,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { Stagger, StaggerItem } from "@/components/common/motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch } from "@/lib/api";
import { BD_CITIES } from "@/lib/constants";
import { queryKeys } from "@/lib/query-keys";
import type { DepartmentsResponse } from "@/types/api";

const TRUST_POINTS = [
  { icon: ShieldCheck, label: "BMDC-verified specialists" },
  { icon: CalendarCheck2, label: "Instant slot confirmation" },
  { icon: Stethoscope, label: "Online & in-clinic care" },
];

export function Hero() {
  const router = useRouter();
  const [department, setDepartment] = React.useState("all");
  const [city, setCity] = React.useState("");

  const departmentsQuery = useQuery({
    queryKey: queryKeys.departments(),
    queryFn: () => apiFetch<DepartmentsResponse>("/departments"),
    staleTime: 5 * 60_000,
  });

  const departments = (departmentsQuery.data?.departments ?? []).filter(
    (dept) => dept.isActive !== false
  );
  const popularDepartments = departments.slice(0, 4);

  const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (department && department !== "all") params.set("department", department);
    const trimmedCity = city.trim();
    if (trimmedCity) params.set("location", trimmedCity);
    const query = params.toString();
    router.push(query ? `/doctors?${query}` : "/doctors");
  };

  return (
    <section className="hero-mesh relative isolate overflow-hidden">
      <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -left-24 top-24 size-72 rounded-full bg-primary/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-20 top-10 size-80 rounded-full bg-teal-400/15 blur-3xl dark:bg-teal-400/10"
        aria-hidden="true"
      />

      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full text-primary/15 sm:h-32"
        viewBox="0 0 1200 120"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <motion.path
          d="M0 66 H300 L330 66 L350 40 L378 96 L402 22 L430 78 L450 66 H720 L746 66 L766 46 L792 88 L816 30 L842 74 L860 66 H1200"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 2.2, delay: 0.5, ease: "easeInOut" }}
        />
      </svg>

      <div className="container-page relative pb-20 pt-14 sm:pb-24 sm:pt-18 lg:pb-28 lg:pt-24">
        <Stagger className="mx-auto max-w-4xl text-center" delay={0.05}>
          <StaggerItem>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-surface/80 px-3.5 py-1.5 text-xs font-semibold text-primary shadow-xs backdrop-blur">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/60" />
                <span className="relative inline-flex size-2 rounded-full bg-primary" />
              </span>
              Bangladesh&apos;s next-gen specialist booking platform
            </span>
          </StaggerItem>

          <StaggerItem>
            <h1 className="mt-6 text-balance font-display text-[2.5rem] font-extrabold leading-[1.06] tracking-[-0.035em] text-foreground min-[420px]:text-5xl sm:text-[3.25rem] lg:text-[56px]">
              Specialist care,
              <br />
              <span className="brand-gradient-text">without the waiting room.</span>
            </h1>
          </StaggerItem>

          <StaggerItem>
            <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              Consult experienced cardiologists, neurologists, paediatricians and
              more across Dhaka, Chattogram, Sylhet, Rajshahi and Khulna. Choose a
              verified specialist, pick a slot that fits your day, and pay securely.
            </p>
          </StaggerItem>

          <StaggerItem>
            <form
              onSubmit={handleSearch}
              role="search"
              aria-label="Find a specialist"
              className="mx-auto mt-9 w-full max-w-4xl rounded-[1.4rem] border border-border/80 bg-surface/95 p-3 text-left shadow-lift backdrop-blur-xl"
            >
              <div className="grid gap-3 md:grid-cols-[1.15fr_1fr_auto]">
                <div className="rounded-2xl border border-border/75 bg-background/60 px-4 py-2.5 transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-ring/15">
                  <label
                    htmlFor="hero-department"
                    className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    <Stethoscope className="size-3.5 text-primary" aria-hidden="true" />
                    Specialty
                  </label>
                  <Select value={department} onValueChange={setDepartment}>
                    <SelectTrigger
                      id="hero-department"
                      className="mt-0.5 h-8 border-0 bg-transparent px-0 py-0 text-[15px] font-semibold shadow-none focus-visible:ring-0"
                    >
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

                <div className="rounded-2xl border border-border/75 bg-background/60 px-4 py-2.5 transition-colors focus-within:border-primary/60 focus-within:ring-2 focus-within:ring-ring/15">
                  <label
                    htmlFor="hero-city"
                    className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground"
                  >
                    <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                    City or area
                  </label>
                  <Input
                    id="hero-city"
                    value={city}
                    onChange={(event) => setCity(event.target.value)}
                    list="hero-city-options"
                    placeholder="e.g. Dhaka, Chattogram, Sylhet"
                    autoComplete="off"
                    className="mt-0.5 h-8 border-0 bg-transparent px-0 py-0 text-[15px] font-semibold shadow-none placeholder:font-normal focus-visible:ring-0"
                  />
                  <datalist id="hero-city-options">
                    {BD_CITIES.map((item) => (
                      <option key={item} value={item} />
                    ))}
                  </datalist>
                </div>

                <Button type="submit" size="lg" className="h-full min-h-[60px] w-full px-7 text-[15px] md:w-auto">
                  <Search className="size-[18px]" aria-hidden="true" />
                  Search Specialists
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Button>
              </div>

              {popularDepartments.length > 0 ? (
                <div className="mt-3 flex flex-wrap items-center gap-2 px-1 pb-1 text-xs text-muted-foreground">
                  <span className="font-medium">Popular:</span>
                  {popularDepartments.map((dept) => (
                    <Link
                      key={dept._id}
                      href={`/doctors?department=${encodeURIComponent(dept.slug)}`}
                      className="rounded-full border border-border bg-background/70 px-2.5 py-1 font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                    >
                      {dept.name}
                    </Link>
                  ))}
                </div>
              ) : null}
            </form>
          </StaggerItem>

          <StaggerItem>
            <div className="mt-7 flex flex-col items-center justify-center gap-4 sm:flex-row sm:flex-wrap">
              <Button asChild variant="outline" className="bg-surface/80 backdrop-blur">
                <Link href="/ai-assistant">
                  <Sparkles className="size-4 text-primary" aria-hidden="true" />
                  Talk to AI Health Assistant
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <span className="hidden text-sm text-muted-foreground sm:inline">
                Not sure which specialist you need? Start with a symptom check.
              </span>
            </div>
          </StaggerItem>

          <StaggerItem>
            <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-[13px] font-medium text-muted-foreground">
              {TRUST_POINTS.map((point) => (
                <li key={point.label} className="inline-flex items-center gap-2">
                  <point.icon className="size-4 text-primary" aria-hidden="true" />
                  {point.label}
                </li>
              ))}
            </ul>
          </StaggerItem>
        </Stagger>
      </div>
    </section>
  );
}
