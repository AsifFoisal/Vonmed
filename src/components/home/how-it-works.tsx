"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  CalendarCheck2,
  CreditCard,
  Search,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import { Reveal } from "@/components/common/motion";
import { SectionHeading } from "@/components/common/section-heading";

interface Step {
  number: string;
  title: string;
  copy: string;
  icon: LucideIcon;
}

const STEPS: Step[] = [
  {
    number: "01",
    title: "Find Doctor",
    copy: "Search by specialty, city or condition. Compare verified profiles, experience, consultation fees and real patient reviews.",
    icon: Search,
  },
  {
    number: "02",
    title: "Pick Slot",
    copy: "Choose an in-clinic or online consultation time across the next 14 days — availability updates live as slots are booked.",
    icon: CalendarCheck2,
  },
  {
    number: "03",
    title: "Instant Payment",
    copy: "Pay securely through SSLCommerz with bKash, Nagad, cards or bank transfer. Your slot is confirmed the moment payment clears.",
    icon: CreditCard,
  },
  {
    number: "04",
    title: "Get Consultation",
    copy: "Meet your specialist, receive a digital prescription when needed, and download your invoice and prescription anytime.",
    icon: Stethoscope,
  },
];

export function HowItWorks() {
  const reduce = useReducedMotion();

  return (
    <section
      id="how-it-works"
      className="section-pad scroll-mt-20 bg-background"
      aria-labelledby="how-it-works-heading"
    >
      <div className="container-page">
        <SectionHeading
          eyebrow="How Vonmed works"
          title={<span id="how-it-works-heading">From symptom to specialist in four clear steps</span>}
          description="No queues, no phone tag and no hidden charges. Every step is designed to get you in front of the right doctor quickly."
          align="center"
        />

        <div className="relative mx-auto max-w-6xl">
          {/* Animated connecting line on desktop */}
          <div
            className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-7 hidden h-0.5 overflow-hidden rounded-full bg-border lg:block"
            aria-hidden="true"
          >
            <motion.div
              className="h-full w-full origin-left bg-gradient-to-r from-primary/40 via-primary to-primary/40"
              initial={{ scaleX: reduce ? 1 : 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: reduce ? 0 : 1.2, ease: "easeInOut", delay: 0.2 }}
            />
          </div>

          <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {STEPS.map((step, index) => (
              <li key={step.number} className="relative">
                <Reveal
                  delay={reduce ? 0 : index * 0.08}
                  className="flex h-full flex-col items-start gap-4 lg:items-center lg:text-center"
                >
                  <div className="relative z-10 inline-flex size-14 items-center justify-center rounded-2xl border border-border bg-surface text-primary shadow-card">
                    <step.icon className="size-6" aria-hidden="true" />
                    <span className="absolute -right-2 -top-2 inline-flex size-6 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground shadow-sm">
                      {step.number}
                    </span>
                  </div>
                  <div className="max-w-xs">
                    <h3 className="font-display text-lg font-bold text-foreground">
                      {step.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {step.copy}
                    </p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
