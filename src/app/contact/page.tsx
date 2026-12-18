"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  ShieldAlert,
  Send,
  CheckCircle2,
  Loader2,
  Ambulance,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { ContactTicket } from "@/types/vonmed";

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name")
    .max(80, "Name must be 80 characters or fewer"),
  email: z
    .string()
    .trim()
    .max(160, "Email is too long")
    .email("Please enter a valid email address"),
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters")
    .max(120, "Subject must be 120 characters or fewer"),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters")
    .max(2000, "Message must be 2000 characters or fewer"),
});

type ContactFormValues = z.infer<typeof contactSchema>;

const FAQS = [
  {
    q: "How are doctors verified on Vonmed?",
    a: "Every specialist submits their active BMDC registration number and license certificate during onboarding. Our administrative team reviews these documents before granting verified status.",
  },
  {
    q: "Can I cancel a pending appointment?",
    a: "Yes. Any unpaid pending appointment can be cancelled directly from your Patient Dashboard or the Checkout screen, immediately releasing the time slot.",
  },
  {
    q: "How do I receive my prescription and payment receipt?",
    a: "Once paid via SSLCommerz, you can download your official PDF invoice anytime. After your specialist completes your consultation and issues your prescription, a downloadable Prescription PDF appears in your appointment details.",
  },
  {
    q: "Is the AI Health Assistant a substitute for a doctor?",
    a: "No. The AI Health Assistant is an informational triage tool designed to point you toward the appropriate medical department and available verified specialists.",
  },
  {
    q: "How can clinics or specialists join Vonmed?",
    a: "Register with the Doctor-Operator role, upload your BMDC license certificate under Profile > Professional Credentials, and our verification team reviews applications within 24 hours.",
  },
];

export default function ContactPage() {
  const [submittedTicket, setSubmittedTicket] = useState<ContactTicket | null>(
    null
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
  });

  const submitMutation = useMutation({
    mutationFn: (values: ContactFormValues) =>
      apiFetch<{ ticket: ContactTicket }>("/contact", {
        method: "POST",
        body: values,
      }),
    onSuccess: (res) => {
      setSubmittedTicket(res.ticket);
      toast.success("Support ticket submitted! Our care desk will respond soon.");
      reset();
    },
    onError: (err: Error) => {
      toast.error(err.message || "Could not submit message.");
    },
  });

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
            Support & Helpdesk
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Contact Vonmed Care Desk
          </h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Questions about bookings, specialist verification, or payment
            receipts? Reach our Dhaka support team directly.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Left Form */}
          <section className="lg:col-span-7">
            <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-xs">
              <h2 className="font-display text-xl font-semibold text-foreground">
                Send a Support Message
              </h2>

              {submittedTicket && (
                <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-foreground">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                  <div>
                    <p className="font-semibold">
                      Ticket Received (#{submittedTicket._id.slice(-6).toUpperCase()})
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      Thank you, {submittedTicket.name}. Confirmation has been
                      logged for {submittedTicket.email}.
                    </p>
                  </div>
                </div>
              )}

              <form
                onSubmit={handleSubmit((vals) => submitMutation.mutate(vals))}
                className="mt-6 space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="contact-name">Full Name</Label>
                    <Input
                      id="contact-name"
                      autoComplete="name"
                      maxLength={80}
                      placeholder="Tahmidul Islam"
                      className="mt-1.5"
                      {...register("name")}
                    />
                    {errors.name && (
                      <p className="mt-1 text-xs text-danger">
                        {errors.name.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="contact-email">Email Address</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      autoComplete="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      maxLength={160}
                      placeholder="you@domain.com"
                      className="mt-1.5"
                      {...register("email")}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-danger">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <Label htmlFor="contact-subject">Subject</Label>
                  <Input
                    id="contact-subject"
                    maxLength={120}
                    placeholder="Booking inquiry or clinic onboarding"
                    className="mt-1.5"
                    {...register("subject")}
                  />
                  {errors.subject && (
                    <p className="mt-1 text-xs text-danger">
                      {errors.subject.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="contact-message">Message</Label>
                  <Textarea
                    id="contact-message"
                    rows={5}
                    maxLength={2000}
                    placeholder="Share your booking reference or question..."
                    className="mt-1.5"
                    {...register("message")}
                  />
                  {errors.message && (
                    <p className="mt-1 text-xs text-danger">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  size="lg"
                  disabled={submitMutation.isPending}
                >
                  {submitMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Submit Support Ticket
                </Button>
              </form>
            </div>
          </section>

          {/* Right Support Cards + Map */}
          <aside className="space-y-5 lg:col-span-5">
            {/* Emergency Highlighted Card */}
            <div className="rounded-2xl border border-danger/35 bg-danger/10 p-6">
              <div className="flex items-center gap-2.5 text-danger">
                <ShieldAlert className="h-5 w-5" />
                <h2 className="font-display text-lg font-bold">
                  Medical Emergency Helpline
                </h2>
              </div>
              <p className="mt-2 text-sm text-foreground">
                For urgent life-threatening situations in Bangladesh, do not
                wait for online booking replies.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <a
                  href="tel:999"
                  className="flex items-center justify-center gap-2 rounded-xl bg-danger px-4 py-2.5 font-bold text-white hover:brightness-95"
                >
                  <Phone className="h-4 w-4" />
                  Call 999
                </a>
                <a
                  href="tel:16263"
                  className="flex items-center justify-center gap-2 rounded-xl border border-danger/30 bg-surface px-4 py-2.5 font-semibold text-foreground hover:bg-background"
                >
                  <Ambulance className="h-4 w-4 text-danger" />
                  Health 16263
                </a>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <div className="rounded-2xl border border-border bg-surface p-5 space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <p className="font-semibold text-foreground">
                      Care Hotline
                    </p>
                    <p className="text-muted">+880 9612 345678</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <p className="font-semibold text-foreground">
                      Support Email
                    </p>
                    <p className="text-muted">support@vonmed.com</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <p className="font-semibold text-foreground">Office Hours</p>
                    <p className="text-muted">Daily, 9:00 AM – 9:00 PM BST</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 text-primary" />
                  <div>
                    <p className="font-semibold text-foreground">Dhaka Office</p>
                    <p className="text-muted">
                      Level 6, 48 Gulshan Avenue, Dhaka 1212
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Embedded OpenStreetMap iframe centered on Dhaka */}
            <div className="overflow-hidden rounded-2xl border border-border bg-surface">
              <iframe
                title="Vonmed Dhaka Office Location Map"
                src="https://www.openstreetmap.org/export/embed.html?bbox=90.3980%2C23.7750%2C90.4320%2C23.8020&layer=mapnik&marker=23.7888%2C90.4153"
                className="h-56 w-full border-0"
                loading="lazy"
              />
            </div>
          </aside>
        </div>

        {/* FAQ Accordion */}
        <section className="mt-16 rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-foreground">
            Frequently Asked Questions
          </h2>
          <Accordion type="single" collapsible className="mt-4">
            {FAQS.map((faq, idx) => (
              <AccordionItem key={idx} value={`faq-${idx}`}>
                <AccordionTrigger>{faq.q}</AccordionTrigger>
                <AccordionContent>{faq.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>
      <Footer />
    </div>
  );
}
