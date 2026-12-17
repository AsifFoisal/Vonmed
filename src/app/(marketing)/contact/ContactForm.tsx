"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Headphones,
  Loader2,
  Mail,
  MessageSquareText,
  PhoneCall,
  RotateCcw,
  Send,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { extractTicketReference } from "@/lib/adapters";
import { apiFetch } from "@/lib/api";
import { SUPPORT } from "@/lib/constants";
import { getErrorMessage } from "@/lib/errors";
import {
  BANGLADESH_PHONE_PATTERN,
  emailSchema,
  nameSchema,
} from "@/lib/validation";
import type { ContactResponse } from "@/types/api";

const contactSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || BANGLADESH_PHONE_PATTERN.test(value),
      "Enter a valid Bangladeshi mobile number (e.g. 01712345678) or leave it blank."
    ),
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters.")
    .max(120, "Subject must be 120 characters or fewer."),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters so our team can help.")
    .max(2000, "Message must be 2000 characters or fewer."),
});

type ContactValues = z.infer<typeof contactSchema>;

interface TicketResult {
  reference: string | null;
  createdAt?: string;
  name: string;
  subject: string;
  email: string;
}

const SUBJECT_SUGGESTIONS = [
  "Booking help",
  "Payment or refund",
  "Prescription or invoice",
  "Doctor verification",
  "Something else",
] as const;

function FieldMessage({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs font-medium text-danger" role="alert">
      {message}
    </p>
  );
}

export function ContactForm() {
  const [result, setResult] = React.useState<TicketResult | null>(null);
  const [rootError, setRootError] = React.useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: Record<string, string>) =>
      apiFetch<ContactResponse>("/contact", {
        method: "POST",
        body: payload,
      }),
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", phone: "", subject: "", message: "" },
    mode: "onTouched",
  });

  const messageValue = useWatch({ control, name: "message" }) ?? "";

  const applyServerErrors = React.useCallback(
    (error: unknown) => {
      const apiErrors =
        error && typeof error === "object" && "errors" in error
          ? ((error as { errors?: Array<{ path: string; message: string }> }).errors ?? [])
          : [];
      const known = new Set(["name", "email", "phone", "subject", "message"]);
      let mapped = false;
      for (const item of apiErrors) {
        const field = item.path.split(".")[0];
        if (known.has(field)) {
          setError(field as keyof ContactValues, {
            type: "server",
            message: item.message,
          });
          mapped = true;
        }
      }
      if (!mapped) {
        setRootError(
          getErrorMessage(
            error,
            "We couldn't send your message just now. Please try again or call our hotline."
          )
        );
      }
    },
    [setError]
  );

  const onSubmit = async (values: ContactValues) => {
    setRootError(null);
    clearErrors();
    const payload: Record<string, string> = {
      name: values.name.trim(),
      email: values.email.trim().toLowerCase(),
      subject: values.subject.trim(),
      message: values.message.trim(),
    };
    const phone = values.phone.trim();
    if (phone) payload.phone = phone;

    try {
      const data = await mutation.mutateAsync(payload);
      const ticket = data?.ticket;
      const reference =
        extractTicketReference(data) ??
        (ticket?.ticketId ? String(ticket.ticketId) : null) ??
        (ticket?._id ? String(ticket._id) : null);
      setResult({
        reference,
        createdAt: ticket?.createdAt,
        name: payload.name,
        subject: payload.subject,
        email: payload.email,
      });
      toast.success("Message sent — our support team will get back to you.", {
        description: reference
          ? `Your ticket reference is ${reference}.`
          : "Keep an eye on your inbox for our reply.",
      });
      reset();
    } catch (error) {
      applyServerErrors(error);
    }
  };

  const handleSendAnother = () => {
    setResult(null);
    setRootError(null);
    clearErrors();
  };

  if (result) {
    return (
      <div
        className="animate-fade-up rounded-card border border-emerald-500/30 bg-surface p-6 shadow-card sm:p-8"
        role="status"
        aria-live="polite"
      >
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-foreground">
          Thanks, {result.name.split(" ")[0]} — your message is with our team
        </h2>
        <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
          We&apos;ve logged your enquiry and sent a confirmation to{" "}
          <span className="font-semibold text-foreground">{result.email}</span>. Our
          Dhaka support team usually replies within one business day.
        </p>

        <dl className="mt-6 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2">
          <div className="bg-background/70 px-4 py-3.5">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Ticket reference
            </dt>
            <dd className="mt-1 font-mono text-sm font-bold text-foreground">
              {result.reference ?? "Sent to support"}
            </dd>
          </div>
          <div className="bg-background/70 px-4 py-3.5">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Subject
            </dt>
            <dd className="mt-1 text-sm font-semibold text-foreground">
              {result.subject}
            </dd>
          </div>
          <div className="bg-background/70 px-4 py-3.5 sm:col-span-2">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              What happens next
            </dt>
            <dd className="mt-1 text-sm leading-relaxed text-foreground/90">
              A support specialist reviews your message and replies by email. For
              anything urgent, call our hotline at{" "}
              <a
                href={SUPPORT.hotlineHref}
                className="font-semibold text-primary underline underline-offset-2"
              >
                {SUPPORT.hotline}
              </a>
              .
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={handleSendAnother}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Send another message
          </Button>
          <Button asChild variant="ghost">
            <a href={SUPPORT.hotlineHref}>
              <PhoneCall className="size-4" aria-hidden="true" />
              Call support instead
            </a>
          </Button>
        </div>
      </div>
    );
  }

  const busy = isSubmitting || mutation.isPending;

  return (
    <div className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-7">
      <div className="mb-6">
        <p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
          <MessageSquareText className="size-3.5" aria-hidden="true" />
          Send a message
        </p>
        <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-foreground">
          Tell us how we can help
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Share a few details and our team will create a support ticket for you.
          Please don&apos;t include sensitive medical records in this form.
        </p>
      </div>

      {rootError ? (
        <Alert variant="destructive" className="mb-5">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{rootError}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="contact-name">Full name</Label>
            <div className="relative">
              <UserRound
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="contact-name"
                autoComplete="name"
                placeholder="e.g. Farzana Akter"
                className="h-11 pl-10"
                aria-invalid={errors.name ? true : undefined}
                aria-describedby={errors.name ? "contact-name-error" : undefined}
                {...register("name")}
              />
            </div>
            <FieldMessage id="contact-name-error" message={errors.name?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contact-email">Email address</Label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="contact-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="h-11 pl-10"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? "contact-email-error" : undefined}
                {...register("email")}
              />
            </div>
            <FieldMessage id="contact-email-error" message={errors.email?.message} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="contact-phone">
              Mobile number{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <div className="relative">
              <PhoneCall
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="contact-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="01712345678"
                className="h-11 pl-10"
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby={errors.phone ? "contact-phone-error" : undefined}
                {...register("phone")}
              />
            </div>
            <FieldMessage id="contact-phone-error" message={errors.phone?.message} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contact-subject">Subject</Label>
            <Input
              id="contact-subject"
              placeholder="e.g. Booking help for a cardiology visit"
              className="h-11"
              aria-invalid={errors.subject ? true : undefined}
              aria-describedby={errors.subject ? "contact-subject-error" : undefined}
              {...register("subject")}
            />
            <FieldMessage id="contact-subject-error" message={errors.subject?.message} />
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Common topics — tap to fill the subject
          </p>
          <div className="flex flex-wrap gap-2">
            {SUBJECT_SUGGESTIONS.map((topic) => (
              <button
                key={topic}
                type="button"
                disabled={busy}
                onClick={() => {
                  clearErrors("subject");
                  setValue("subject", topic, { shouldValidate: true, shouldDirty: true });
                }}
                className="rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/[0.05] hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-60"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="contact-message">Message</Label>
          <Textarea
            id="contact-message"
            rows={6}
            placeholder="Describe your question, the specialist or appointment involved, and any ticket or booking reference…"
            maxLength={2000}
            className="min-h-36 resize-y"
            aria-invalid={errors.message ? true : undefined}
            aria-describedby={errors.message ? "contact-message-error contact-message-count" : "contact-message-count"}
            {...register("message")}
          />
          <div className="flex items-start justify-between gap-3">
            <FieldMessage id="contact-message-error" message={errors.message?.message} />
            <p id="contact-message-count" className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground">
              {messageValue.length}/2000
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-border/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground sm:max-w-xs">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
            By submitting you agree to be contacted about this enquiry.
          </p>
          <Button type="submit" size="lg" disabled={busy} aria-busy={busy}>
            {busy ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Sending…
              </>
            ) : (
              <>
                <Send className="size-4" aria-hidden="true" />
                Send message
              </>
            )}
          </Button>
        </div>
      </form>

      <p className="mt-5 flex items-start gap-2 rounded-xl border border-border/80 bg-background/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
        <Clock className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
        Support hours: {SUPPORT.hoursWeekday}. For a medical emergency, call{" "}
        <a href="tel:999" className="font-bold text-danger underline underline-offset-2">
          999
        </a>{" "}
        — don&apos;t wait for an email reply.
      </p>
    </div>
  );
}

/** Compact channel strip reused above the form column. */
export function ContactChannels() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <a
        href={SUPPORT.hotlineHref}
        className="group flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Headphones className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Hotline
          </span>
          <span className="mt-0.5 block text-sm font-bold text-foreground group-hover:text-primary">
            {SUPPORT.hotline}
          </span>
          <span className="mt-0.5 block text-[11px] text-muted-foreground">
            Sat–Thu, 9 AM – 9 PM
          </span>
        </span>
      </a>
      <a
        href={`mailto:${SUPPORT.email}`}
        className="group flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-xs outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Mail className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Email
          </span>
          <span className="mt-0.5 block truncate text-sm font-bold text-foreground group-hover:text-primary">
            {SUPPORT.email}
          </span>
          <span className="mt-0.5 block text-[11px] text-muted-foreground">
            Replies within 1 business day
          </span>
        </span>
      </a>
      <a
        href="tel:999"
        className="group flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger/[0.05] p-4 shadow-xs outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-danger/50 hover:shadow-card focus-visible:ring-2 focus-visible:ring-danger/40"
      >
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
          <PhoneCall className="size-5" aria-hidden="true" />
        </span>
        <span className="min-w-0">
          <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-danger">
            Emergency
          </span>
          <span className="mt-0.5 block text-sm font-bold text-foreground group-hover:text-danger">
            Call 999 · Ambulance 16263
          </span>
          <span className="mt-0.5 block text-[11px] text-muted-foreground">
            24/7 national emergency line
          </span>
        </span>
      </a>
    </div>
  );
}
