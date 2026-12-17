import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Eye,
  FileCheck2,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  LockKeyhole,
  Mail,
  MapPin,
  PhoneCall,
  Quote,
  ShieldCheck,
  Siren,
  Sparkles,
  Stethoscope,
  Target,
  Users,
} from "lucide-react";
import { Reveal, Stagger, StaggerItem } from "@/components/common/motion";
import { Button } from "@/components/ui/button";
import { SUPPORT } from "@/lib/constants";
import { getInitials } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About Vonmed",
  description:
    "Vonmed is a Bangladesh-focused telehealth and specialist booking platform connecting patients with BMDC-verified consultants for online and in-clinic care.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Vonmed — Specialist care without the waiting room",
    description:
      "Our story, clinical advisory network, hospital affiliations and patient-safety standards behind Vonmed.",
    url: "/about",
    siteName: "Vonmed",
    type: "website",
  },
};

const STATS = [
  { label: "Verified specialists", value: "BMDC-checked" },
  { label: "Cities on the platform", value: "5 major cities" },
  { label: "Consultation modes", value: "Online & in-clinic" },
  { label: "Payment security", value: "SSLCommerz" },
] as const;

const STORY_PILLARS = [
  {
    icon: Stethoscope,
    title: "The problem we saw",
    copy: "A specialist appointment in Bangladesh often means an early-morning queue at a hospital counter, a phone number passed around on WhatsApp, and a fee that is only discovered at the desk. Follow-ups are even harder to schedule around work and family.",
  },
  {
    icon: Compass,
    title: "What we built",
    copy: "Vonmed brings verified specialist profiles, real open slots and transparent BDT fees into one place. Patients can compare consultants by specialty, city, experience and rating — then book an online or in-clinic visit in a few taps.",
  },
  {
    icon: HeartHandshake,
    title: "How we stay accountable",
    copy: "Every doctor is reviewed against BMDC registration and verified again whenever their profile changes. Reviews can only be written after a completed visit, and prescriptions and invoices stay available in the patient's own dashboard.",
  },
] as const;

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Verification before visibility",
    copy: "No specialist appears in search until credentials and chamber details have been reviewed by our admin team.",
  },
  {
    icon: Eye,
    title: "Transparent fees",
    copy: "Consultation fees are shown in BDT before you book — no hidden platform charges added at checkout.",
  },
  {
    icon: LockKeyhole,
    title: "Privacy by design",
    copy: "Health details stay tied to your account. Passwords and sessions are protected, and payment card data never touches Vonmed servers.",
  },
  {
    icon: Siren,
    title: "Emergency-first guidance",
    copy: "Our AI assistant and every page remind patients that emergencies belong at 999 or the nearest emergency department — not in a chat window.",
  },
] as const;

const ADVISORS = [
  {
    name: "Prof. Dr. Farhana Rahman",
    credentials: "MBBS, FCPS (Cardiology), FESC",
    specialty: "Cardiology",
    experience: "22 years",
    focus: "Interventional cardiology, hypertension and preventive heart care",
  },
  {
    name: "Prof. Dr. Imran Kabir",
    credentials: "MBBS, FCPS (Neurology), MRCP (UK)",
    specialty: "Neurology",
    experience: "18 years",
    focus: "Stroke care, migraine and movement disorders",
  },
  {
    name: "Dr. Nusrat Jahan",
    credentials: "MBBS, FCPS (Paediatrics)",
    specialty: "Paediatrics",
    experience: "14 years",
    focus: "Childhood fever, asthma and developmental follow-up",
  },
  {
    name: "Dr. Tanvir Hossain",
    credentials: "MBBS, FCPS (Internal Medicine)",
    specialty: "Internal Medicine",
    experience: "16 years",
    focus: "Diabetes, thyroid disorders and complex adult medicine",
  },
  {
    name: "Dr. Sadia Islam",
    credentials: "MBBS, DDV (Dermatology)",
    specialty: "Dermatology",
    experience: "11 years",
    focus: "Eczema, acne and chronic skin conditions",
  },
  {
    name: "Dr. Mahbub Alam",
    credentials: "MBBS, MS (Orthopaedics)",
    specialty: "Orthopaedics",
    experience: "19 years",
    focus: "Knee and spine care, sports injuries and rehabilitation",
  },
] as const;

const INSTITUTIONS = [
  "Square Hospital",
  "Evercare Hospital Dhaka",
  "United Hospital",
  "Labaid",
  "Popular Diagnostic",
  "Apollo Hospital Dhaka",
] as const;

const STANDARDS = [
  {
    icon: GraduationCap,
    title: "BMDC registration check",
    copy: "Every specialist's BMDC registration number is reviewed against their credentials before approval and re-checked when profile details change.",
  },
  {
    icon: ClipboardCheck,
    title: "Chamber and fee audit",
    copy: "Clinic name, city and consultation fee are confirmed during verification so patients know exactly where and with whom they are booking.",
  },
  {
    icon: BadgeCheck,
    title: "Verified reviews only",
    copy: "A patient can leave a rating only after a completed consultation, keeping feedback tied to real visits.",
  },
  {
    icon: FileCheck2,
    title: "Digital records",
    copy: "Invoices and doctor-issued prescriptions are generated as secure PDFs and stored against the patient's own appointments.",
  },
  {
    icon: LockKeyhole,
    title: "Secure payments",
    copy: "Payments are processed through SSLCommerz, and appointment status is verified server-side before a booking is confirmed.",
  },
  {
    icon: Users,
    title: "Accountability & escalation",
    copy: "Admins can review pending specialists, act on reports and suspend accounts that break platform standards.",
  },
] as const;

export default function AboutPage() {
  return (
    <>
      {/* Hero */}
      <section className="hero-mesh relative overflow-hidden border-b border-border">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative py-12 sm:py-16 lg:py-20">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-2 text-xs text-muted-foreground"
          >
            <Link
              href="/"
              className="rounded-md transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-foreground">About Vonmed</span>
          </nav>

          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                <Sparkles className="size-3.5" aria-hidden="true" />
                About Vonmed
              </p>
              <h1 className="max-w-2xl text-balance font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-5xl lg:text-[3.25rem]">
                Specialist care across Bangladesh,{" "}
                <span className="brand-gradient-text">without the waiting room.</span>
              </h1>
              <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
                Vonmed connects patients with BMDC-verified consultants for online and
                in-clinic consultations — with clear BDT fees, real availability and
                digital records after every visit.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button asChild size="lg">
                  <Link href="/doctors">
                    Find a specialist
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/contact">Talk to our team</Link>
                </Button>
              </div>
            </div>

            <Reveal delay={0.1}>
              <div className="grid grid-cols-2 gap-3">
                {STATS.map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-border bg-surface/85 p-4 shadow-card backdrop-blur-sm sm:p-5"
                  >
                    <p className="font-display text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs leading-snug text-muted-foreground">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="section-pad bg-background" aria-labelledby="our-story-heading">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
            <Reveal>
              <div className="lg:sticky lg:top-24">
                <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                  Our story
                </p>
                <h2
                  id="our-story-heading"
                  className="text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
                >
                  Built in Dhaka for the way Bangladesh actually sees a doctor
                </h2>
                <p className="mt-4 text-pretty text-[15px] leading-relaxed text-muted-foreground">
                  Vonmed started with a simple frustration: finding the right specialist
                  in Bangladesh shouldn&apos;t depend on who you know or how early you
                  can join a queue. We set out to make verified specialist care easier
                  to find, easier to book and easier to follow up on.
                </p>
                <div className="mt-6 rounded-card border border-border bg-surface p-5 shadow-card">
                  <Quote className="size-5 text-primary" aria-hidden="true" />
                  <p className="mt-2.5 text-pretty text-sm font-medium leading-relaxed text-foreground">
                    Our goal is simple: the trust of a respected chamber, with the
                    convenience of booking a flight online.
                  </p>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    The Vonmed team · Gulshan 2, Dhaka
                  </p>
                </div>
              </div>
            </Reveal>

            <Stagger className="space-y-4">
              {STORY_PILLARS.map((pillar) => (
                <StaggerItem key={pillar.title}>
                  <article className="flex items-start gap-4 rounded-card border border-border bg-surface p-5 shadow-card sm:p-6">
                    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <pillar.icon className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">
                        {pillar.copy}
                      </p>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </section>

      {/* Vision, mission & values */}
      <section className="section-pad border-y border-border bg-surface/60" aria-labelledby="vision-heading">
        <div className="container-page">
          <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Vision &amp; mission
            </p>
            <h2
              id="vision-heading"
              className="text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
            >
              A healthier Bangladesh, one fewer queue at a time
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Reveal>
              <article className="h-full rounded-card border border-primary/20 bg-primary/[0.05] p-6 shadow-card sm:p-8">
                <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <Target className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-foreground">
                  Our vision
                </h3>
                <p className="mt-2.5 text-pretty text-[15px] leading-relaxed text-muted-foreground">
                  Every family in Bangladesh — whether in Dhaka or a district town —
                  should be able to find a verified specialist, understand the cost
                  upfront and get an appointment that fits their life.
                </p>
              </article>
            </Reveal>
            <Reveal delay={0.08}>
              <article className="h-full rounded-card border border-border bg-surface p-6 shadow-card sm:p-8">
                <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Compass className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-foreground">
                  Our mission
                </h3>
                <p className="mt-2.5 text-pretty text-[15px] leading-relaxed text-muted-foreground">
                  To connect patients with BMDC-verified specialists through a platform
                  that is transparent about fees, serious about privacy and accountable
                  to the people who use it.
                </p>
              </article>
            </Reveal>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {VALUES.map((value, index) => (
              <Reveal key={value.title} delay={index * 0.06} className="h-full">
                <article className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card">
                  <span className="inline-flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <value.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-3.5 font-display text-base font-bold tracking-tight text-foreground">
                    {value.title}
                  </h3>
                  <p className="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">
                    {value.copy}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Advisory profiles */}
      <section className="section-pad bg-background" aria-labelledby="advisors-heading">
        <div className="container-page">
          <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Clinical advisory network
            </p>
            <h2
              id="advisors-heading"
              className="text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
            >
              Guided by practising consultants
            </h2>
            <p className="mt-3.5 text-pretty text-[15px] leading-relaxed text-muted-foreground">
              Our advisory profiles bring together senior specialists from across
              Bangladesh who help shape our verification checklist, specialty taxonomy
              and patient-safety standards.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {ADVISORS.map((advisor, index) => (
              <Reveal key={advisor.name} delay={Math.min(index, 5) * 0.05} className="h-full">
                <article className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card">
                  <div className="flex items-start gap-3.5">
                    <span
                      className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 font-display text-sm font-extrabold text-primary ring-1 ring-primary/15"
                      aria-hidden="true"
                    >
                      {getInitials(advisor.name.replace(/^(Prof\.|Dr\.)\s*/i, ""))}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-display text-base font-bold leading-snug tracking-tight text-foreground">
                        {advisor.name}
                      </h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        {advisor.credentials}
                      </p>
                    </div>
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-border/80 pt-3.5 text-xs">
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Specialty
                      </dt>
                      <dd className="mt-0.5 font-semibold text-foreground">
                        {advisor.specialty}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                        Experience
                      </dt>
                      <dd className="mt-0.5 font-semibold text-foreground">
                        {advisor.experience}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-3 border-t border-border/80 pt-3 text-xs leading-relaxed text-muted-foreground">
                    {advisor.focus}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>

          <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
            Advisory profiles reflect the clinical expertise within our doctor network.
            They support platform standards and do not provide medical care through this
            page.
          </p>
        </div>
      </section>

      {/* Institutions */}
      <section
        className="section-pad border-y border-border bg-surface/60"
        aria-labelledby="institutions-heading"
      >
        <div className="container-page">
          <div className="mx-auto mb-9 max-w-2xl text-center">
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              <Building2 className="size-3.5" aria-hidden="true" />
              Where our specialists practise
            </p>
            <h2
              id="institutions-heading"
              className="text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
            >
              Trusted institutions across the country
            </h2>
            <p className="mt-3 text-pretty text-[15px] leading-relaxed text-muted-foreground">
              Consultants listed on Vonmed train, practise and refer across leading
              hospitals and diagnostic centres in Bangladesh.
            </p>
          </div>

          <Stagger className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {INSTITUTIONS.map((institution) => (
              <StaggerItem key={institution} className="h-full">
                <div className="flex h-full min-h-[92px] flex-col items-center justify-center rounded-2xl border border-border bg-surface px-3 py-4 text-center shadow-xs">
                  <Building2 className="size-4 text-primary" aria-hidden="true" />
                  <p className="mt-2 font-display text-sm font-bold leading-snug tracking-tight text-foreground">
                    {institution}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </Stagger>

          <p className="mt-5 text-center text-[11px] leading-relaxed text-muted-foreground">
            Institution names indicate where members of our specialist network have
            trained or practised. They do not imply a formal partnership or endorsement.
          </p>
        </div>
      </section>

      {/* Standards */}
      <section className="section-pad bg-background" aria-labelledby="standards-heading">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:items-start">
            <Reveal>
              <div className="lg:sticky lg:top-24">
                <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Patient safety
                </p>
                <h2
                  id="standards-heading"
                  className="text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
                >
                  Our clinical and platform standards
                </h2>
                <p className="mt-4 text-pretty text-[15px] leading-relaxed text-muted-foreground">
                  Trust isn&apos;t a badge you add at the end — it&apos;s a checklist we
                  run before any specialist goes live and whenever their details change.
                </p>
                <div className="mt-6 rounded-card border border-primary/20 bg-primary/[0.05] p-5">
                  <h3 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                    <HeartPulse className="size-4 text-primary" aria-hidden="true" />
                    In an emergency
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Vonmed is not an emergency service. If you or someone near you has
                    chest pain, trouble breathing, sudden weakness or heavy bleeding, call{" "}
                    <a
                      href="tel:999"
                      className="font-bold text-danger underline underline-offset-2"
                    >
                      999
                    </a>{" "}
                    or go to the nearest emergency department immediately.
                  </p>
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <Button asChild variant="destructive" size="sm">
                      <a href="tel:999">
                        <PhoneCall className="size-3.5" aria-hidden="true" />
                        Call 999
                      </a>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <a href="tel:16263">Ambulance · 16263</a>
                    </Button>
                  </div>
                </div>
              </div>
            </Reveal>

            <Stagger className="grid gap-4 sm:grid-cols-2">
              {STANDARDS.map((item) => (
                <StaggerItem key={item.title} className="h-full">
                  <article className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <item.icon className="size-5" aria-hidden="true" />
                      </span>
                      <h3 className="font-display text-[15px] font-bold leading-snug tracking-tight text-foreground">
                        {item.title}
                      </h3>
                    </div>
                    <p className="mt-3 text-pretty text-sm leading-relaxed text-muted-foreground">
                      {item.copy}
                    </p>
                    <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      Enforced by Vonmed review
                    </p>
                  </article>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-16 pt-4 sm:pb-24 sm:pt-8">
        <div className="container-page">
          <Reveal>
            <div className="cta-band relative overflow-hidden rounded-[1.75rem] px-6 py-12 text-white shadow-lift sm:px-10 sm:py-14 lg:px-14 lg:py-16">
              <div
                className="pointer-events-none absolute inset-0 opacity-[0.12]"
                style={{
                  backgroundImage:
                    "radial-gradient(rgba(255,255,255,0.9) 1px, transparent 1px)",
                  backgroundSize: "20px 20px",
                }}
                aria-hidden="true"
              />
              <div
                className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-teal-300/25 blur-3xl"
                aria-hidden="true"
              />
              <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-100 backdrop-blur">
                    <Stethoscope className="size-3.5" aria-hidden="true" />
                    Care that fits your day
                  </p>
                  <h2 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    Ready to meet a verified specialist?
                  </h2>
                  <p className="mt-3.5 max-w-xl text-pretty text-[15px] leading-relaxed text-teal-50/90">
                    Browse consultants by specialty and city, pick an open slot, and pay
                    securely. Questions first? Our team in Dhaka is one call away.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-teal-100/90">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5" aria-hidden="true" />
                      Gulshan 2, Dhaka
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <PhoneCall className="size-3.5" aria-hidden="true" />
                      {SUPPORT.hotline}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="size-3.5" aria-hidden="true" />
                      {SUPPORT.email}
                    </span>
                  </div>
                </div>

                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col xl:flex-row">
                  <Button
                    asChild
                    size="lg"
                    className="bg-white text-[#073b38] shadow-lg hover:bg-teal-50"
                  >
                    <Link href="/doctors">
                      Find a Specialist
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="lg"
                    variant="outline"
                    className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                  >
                    <Link href="/contact">Contact Vonmed</Link>
                  </Button>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
