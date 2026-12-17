import type { Metadata } from "next";
import Link from "next/link";
import {
  Clock,
  ExternalLink,
  HelpCircle,
  Mail,
  MapPin,
  PhoneCall,
  Siren,
  Stethoscope,
} from "lucide-react";
import { Reveal } from "@/components/common/motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { SUPPORT } from "@/lib/constants";
import { ContactChannels, ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact Vonmed",
  description:
    "Get in touch with the Vonmed support team in Gulshan 2, Dhaka. Call our hotline, email support or send a message — and find answers to common booking and payment questions.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact Vonmed — We're here to help",
    description:
      "Hotline, email, office location and FAQs for Vonmed patients and specialists across Bangladesh.",
    url: "/contact",
    siteName: "Vonmed",
    type: "website",
  },
};

const FAQS = [
  {
    id: "book",
    question: "How do I book a consultation with a specialist?",
    answer:
      "Create a free patient account, browse verified specialists or ask our AI Health Assistant for guidance, then open a doctor's profile to pick an open date and time. Confirm your booking and complete payment through SSLCommerz — your slot is held while you pay and confirmed once payment is verified.",
  },
  {
    id: "payment",
    question: "Which payment methods can I use, and is checkout secure?",
    answer:
      "Checkout is handled by SSLCommerz, where you can pay with bKash, Nagad, debit or credit cards and bank options. Vonmed never stores your card details. Payments are processed securely via SSLCommerz sandbox in this demo. If a payment fails, your appointment stays unpaid and you can retry from checkout.",
  },
  {
    id: "cancel",
    question: "Can I cancel or reschedule an appointment?",
    answer:
      "You can cancel an upcoming appointment from My Appointments in your patient dashboard by sharing a short reason; the slot is released back to the specialist. Booked appointments cannot be modified in place — to change your time, cancel and book a new open slot. If you already paid, contact support to check your refund eligibility.",
  },
  {
    id: "records",
    question: "How do I get my invoice or prescription?",
    answer:
      "After a completed consultation, your doctor can issue a digital prescription. Both the payment invoice and the prescription are available as PDF downloads from the appointment details in your dashboard — you can open or save them any time.",
  },
  {
    id: "doctors",
    question: "I'm a doctor — how do I join Vonmed?",
    answer:
      "Register for a Doctor / Operator account and complete your professional credentials, including BMDC licence number and licence document. Our admin team reviews every profile before it appears in public search. Once approved, you can publish slots, manage your schedule and see patients from your operator dashboard.",
  },
] as const;

export default function ContactPage() {
  return (
    <>
      {/* Hero */}
      <section className="hero-mesh relative overflow-hidden border-b border-border">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative py-12 sm:py-16">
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
            <span className="font-medium text-foreground">Contact</span>
          </nav>

          <div className="max-w-3xl">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              <PhoneCall className="size-3.5" aria-hidden="true" />
              Contact Vonmed
            </p>
            <h1 className="text-balance font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-5xl">
              We&apos;re here to help
            </h1>
            <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground sm:text-lg">
              Questions about a booking, a payment or joining as a specialist? Reach
              our Dhaka support team by phone, email or the form below — we usually
              reply within one business day.
            </p>
          </div>

          <div className="mt-8">
            <ContactChannels />
          </div>
        </div>
      </section>

      {/* Form + details */}
      <section className="section-pad bg-background" aria-label="Contact form and office details">
        <div className="container-page">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
            <div id="contact-form" className="scroll-mt-24">
              <ContactForm />
            </div>

            <div className="space-y-5">
              {/* Hotline & office info */}
              <Reveal>
                <section
                  aria-labelledby="reach-us-heading"
                  className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
                >
                  <h2
                    id="reach-us-heading"
                    className="font-display text-xl font-bold tracking-tight text-foreground"
                  >
                    Reach us directly
                  </h2>
                  <ul className="mt-4 space-y-4">
                    <li className="flex items-start gap-3.5">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <PhoneCall className="size-4.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">
                          Patient hotline
                        </p>
                        <a
                          href={SUPPORT.hotlineHref}
                          className="mt-0.5 block text-sm font-bold text-primary underline-offset-2 hover:underline"
                        >
                          {SUPPORT.hotline}
                        </a>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {SUPPORT.hoursWeekday}
                          <br />
                          {SUPPORT.hoursFriday}
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3.5">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Mail className="size-4.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">Email support</p>
                        <a
                          href={`mailto:${SUPPORT.email}`}
                          className="mt-0.5 block break-all text-sm font-bold text-primary underline-offset-2 hover:underline"
                        >
                          {SUPPORT.email}
                        </a>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          Include your booking reference or ticket number for faster help.
                        </p>
                      </div>
                    </li>
                    <li className="flex items-start gap-3.5">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <MapPin className="size-4.5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground">Head office</p>
                        <p className="mt-0.5 text-sm leading-relaxed text-foreground/90">
                          {SUPPORT.address}
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Clock className="size-3.5" aria-hidden="true" />
                          Sat–Thu, 9:00 AM – 9:00 PM
                        </p>
                      </div>
                    </li>
                  </ul>
                </section>
              </Reveal>

              {/* Map */}
              <Reveal delay={0.06}>
                <section
                  aria-labelledby="map-heading"
                  className="overflow-hidden rounded-card border border-border bg-surface shadow-card"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-4 pt-5 sm:px-6">
                    <div>
                      <h2
                        id="map-heading"
                        className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
                      >
                        <MapPin className="size-4.5 text-primary" aria-hidden="true" />
                        Find our office
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Gulshan Avenue, Gulshan 2, Dhaka 1212
                      </p>
                    </div>
                    <a
                      href="https://www.openstreetmap.org/?mlat=23.7925&mlon=90.4078#map=16/23.7925/90.4078"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      Open map
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </a>
                  </div>
                  <iframe
                    title="Map showing Vonmed office near Gulshan 2, Dhaka"
                    src="https://www.openstreetmap.org/export/embed.html?bbox=90.4018%2C23.7875%2C90.4138%2C23.7975&layer=mapnik&marker=23.7925%2C90.4078"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="block h-[300px] w-full border-t border-border bg-muted"
                  />
                </section>
              </Reveal>

              {/* Emergency */}
              <Reveal delay={0.1}>
                <section
                  aria-labelledby="contact-emergency-heading"
                  className="rounded-card border border-danger/30 bg-danger/[0.05] p-5 shadow-card sm:p-6"
                >
                  <h2
                    id="contact-emergency-heading"
                    className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-foreground"
                  >
                    <Siren className="size-5 text-danger" aria-hidden="true" />
                    In an emergency
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Vonmed support cannot provide emergency medical help. If someone is
                    seriously unwell, call the national emergency service or request an
                    ambulance right away.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <Button asChild variant="destructive" size="sm">
                      <a href="tel:999">
                        <PhoneCall className="size-4" aria-hidden="true" />
                        Emergency · 999
                      </a>
                    </Button>
                    <Button asChild variant="outline" size="sm">
                      <a href="tel:16263">Ambulance · 16263</a>
                    </Button>
                  </div>
                  <p className="mt-3.5 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                    <Stethoscope className="mt-0.5 size-3.5 shrink-0 text-danger" aria-hidden="true" />
                    For non-urgent medical questions, book a consultation with a verified
                    specialist instead of waiting for a support reply.
                  </p>
                </section>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section-pad border-t border-border bg-surface/60" aria-labelledby="faq-heading">
        <div className="container-page">
          <div className="mx-auto max-w-3xl">
            <div className="mb-8 text-center">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                <HelpCircle className="size-3.5" aria-hidden="true" />
                Frequently asked questions
              </p>
              <h2
                id="faq-heading"
                className="text-balance font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
              >
                Quick answers before you write
              </h2>
              <p className="mt-3 text-pretty text-[15px] leading-relaxed text-muted-foreground">
                Booking, payments, records and joining as a doctor — the questions
                patients and specialists ask us most.
              </p>
            </div>

            <div className="rounded-card border border-border bg-surface px-5 shadow-card sm:px-7">
              <Accordion type="single" collapsible defaultValue="book" className="w-full">
                {FAQS.map((faq) => (
                  <AccordionItem key={faq.id} value={faq.id}>
                    <AccordionTrigger>{faq.question}</AccordionTrigger>
                    <AccordionContent>{faq.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Still have a question?{" "}
              <a
                href="#contact-form"
                className="font-semibold text-primary underline underline-offset-4 hover:text-primary-hover"
              >
                Send us a message
              </a>{" "}
              or call{" "}
              <a
                href={SUPPORT.hotlineHref}
                className="font-semibold text-primary underline underline-offset-4 hover:text-primary-hover"
              >
                {SUPPORT.hotline}
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
