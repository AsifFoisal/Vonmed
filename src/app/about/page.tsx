import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  HeartHandshake,
  Lock,
  CheckCircle2,
  Building2,
  ArrowRight,
  Stethoscope,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { ImageReveal, MotionReveal } from "@/components/motion/primitives";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "About Vonmed",
  description:
    "Learn about Vonmed's clinical standards, healthcare advisory board, partner medical centers in Bangladesh, and our mission.",
  path: "/about",
});

const ADVISORY_TEAM = [
  {
    name: "Prof. Dr. Rezaul Karim",
    credentials: "FCPS (Medicine), FRCP (Edin)",
    role: "Chief Medical Advisor",
    affiliation: "Square Hospital & Former BSMMU Faculty",
    image: "/images/doc-kamrul.jpg",
  },
  {
    name: "Dr. Farhana Rahman",
    credentials: "FCPS (Cardiology), MD",
    role: "Lead Cardiovascular Standards",
    affiliation: "Square Hospital, Panthapath",
    image: "/images/doc-farhana.jpg",
  },
  {
    name: "Dr. Mahmudul Hasan",
    credentials: "MD (Neurology)",
    role: "Tele-Neurology Protocol Lead",
    affiliation: "Evercare Hospital Dhaka",
    image: "/images/doc-mahmud.jpg",
  },
  {
    name: "Dr. Nusrat Jahan",
    credentials: "FCPS (Pediatrics), DCH",
    role: "Pediatric Safety Advisor",
    affiliation: "Evercare Hospital Chattogram",
    image: "/images/doc-nusrat.jpg",
  },
];

const PARTNERS = [
  "Square Hospital Dhaka",
  "Evercare Hospital Dhaka",
  "United Hospital Gulshan",
  "Labaid Specialized Hospital",
  "Popular Diagnostic Centre",
  "Apollo Clinic Bangladesh",
];

const CLINICAL_STANDARDS = [
  "Every specialist undergoes manual BMDC license & certificate verification before public listing.",
  "Consultation notes, slot confirmations, and digital prescriptions are access-controlled per consultation participant.",
  "Evidence-based triage guidance with clear emergency escalation (999 / 16263) for high-risk symptoms.",
  "Transparent BDT pricing with zero hidden platform surcharge and downloadable PDF invoices.",
  "Dedicated clinical operations support daily from 9:00 AM to 9:00 PM across Bangladesh.",
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 overflow-x-clip">
        {/* Hero */}
        <section className="border-b border-border bg-gradient-to-br from-background via-elevated/45 to-background py-16 sm:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <MotionReveal variant="fadeLeft" delay={0.2} className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                Our Story & Mission
              </p>
              <h1 className="mt-3 font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
                Reimagining Specialist Access Across Bangladesh
              </h1>
              <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
                Vonmed was founded to replace hours of clinic waiting rooms and
                fragmented phone bookings with one calm, transparent platform
                where patients connect directly with BMDC-verified specialists.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild>
                  <Link href="/doctors">
                    Explore Verified Doctors
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link href="/contact">Partner With Us</Link>
                </Button>
              </div>
            </MotionReveal>

            <div className="lg:col-span-6">
              <ImageReveal className="aspect-[4/3] w-full rounded-3xl border border-border shadow-xl">
                <Image
                  src="/images/about-care.jpg"
                  alt="Specialist clinician conducting a digital telehealth consultation"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </ImageReveal>
            </div>
          </div>
        </section>

        {/* Vision & Mission */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2">
            <MotionReveal variant="fadeUp" delay={0.2}>
              <div className="h-full rounded-2xl border border-border bg-surface p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Stethoscope className="h-6 w-6" />
                </div>
                <h2 className="mt-5 font-display text-2xl font-bold text-foreground">
                  Our Mission
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                  To make verified specialist healthcare accessible across every
                  division in Bangladesh through real-time slot scheduling,
                  transparent fees in BDT, AI-assisted symptom routing, and
                  portable digital prescriptions.
                </p>
              </div>
            </MotionReveal>

            <MotionReveal variant="fadeUp" delay={0.3}>
              <div className="h-full rounded-2xl border border-border bg-surface p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-coral/12 text-coral">
                  <HeartHandshake className="h-6 w-6" />
                </div>
                <h2 className="mt-5 font-display text-2xl font-bold text-foreground">
                  Our Vision
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                  A connected clinical ecosystem where families in Dhaka,
                  Chattogram, Sylhet, Rajshahi, Khulna, and rural districts
                  experience trusted medical continuity without friction.
                </p>
              </div>
            </MotionReveal>
          </div>

          {/* Core Values */}
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: "Verified Credentials",
                body: "No specialist can publish slots without BMDC registration review by our clinical team.",
              },
              {
                icon: Lock,
                title: "Privacy First",
                body: "Role-protected access ensures symptoms, medical histories, and PDFs remain strictly private.",
              },
              {
                icon: Sparkles,
                title: "Calm Design",
                body: "Clear schedules, readable prescriptions, and zero hidden booking charges.",
              },
            ].map((val) => {
              const Icon = val.icon;
              return (
                <div
                  key={val.title}
                  className="rounded-2xl border border-border bg-background p-6"
                >
                  <Icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-3 font-display text-base font-semibold text-foreground">
                    {val.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted">{val.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Healthcare Advisory Team */}
        <section className="border-y border-border bg-surface/70 py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <MotionReveal variant="fadeUp" delay={0.2}>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                Clinical Governance
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-foreground sm:text-4xl">
                Healthcare Advisory Team
              </h2>
              <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">
                Senior physicians guiding Vonmed&apos;s specialist onboarding,
                telehealth ethics, and digital prescription standards.
              </p>
            </MotionReveal>

            <div className="mt-10 grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {ADVISORY_TEAM.map((member, idx) => (
                <MotionReveal
                  key={member.name}
                  variant="fadeUp"
                  delay={0.2 + idx * 0.08}
                  className="h-full"
                >
                  <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-background">
                    <div className="relative aspect-[4/3] w-full bg-elevated">
                      <Image
                        src={member.image}
                        alt={member.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 25vw"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-display text-base font-semibold text-foreground">
                        {member.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-primary">
                        {member.credentials}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-foreground">
                        {member.role}
                      </p>
                      <p className="mt-auto pt-3 text-xs text-muted">
                        {member.affiliation}
                      </p>
                    </div>
                  </div>
                </MotionReveal>
              ))}
            </div>
          </div>
        </section>

        {/* Partner Medical Centers & Clinical Standards */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                Hospital Network
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-foreground">
                Partner Medical Centers
              </h2>
              <p className="mt-2 text-sm text-muted">
                Specialists practicing across Bangladesh&apos;s leading tertiary
                hospitals and diagnostic networks.
              </p>
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {PARTNERS.map((p) => (
                  <div
                    key={p}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-semibold text-foreground">
                      {p}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-border bg-surface p-7 sm:p-9">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
                  Quality Charter
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-foreground">
                  Vonmed Clinical Standards
                </h2>
                <ul className="mt-5 space-y-3.5">
                  {CLINICAL_STANDARDS.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-3 text-sm text-muted"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Button asChild>
                    <Link href="/doctors">Find a Specialist</Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href="/register">Join as a Specialist</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
