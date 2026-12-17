import Link from "next/link";
import { Mail, MapPin, Phone, Siren } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SUPPORT } from "@/lib/constants";

const QUICK_LINKS = [
  { href: "/", label: "Home" },
  { href: "/doctors", label: "Find Specialists" },
  { href: "/ai-assistant", label: "AI Assistant" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const PATIENT_LINKS = [
  { href: "/dashboard/patient/appointments", label: "My Appointments" },
  { href: "/dashboard/patient/saved", label: "Saved Specialists" },
  { href: "/dashboard/patient/payments", label: "Payment History" },
];

const DOCTOR_LINKS = [
  { href: "/register?role=operator", label: "Join as Specialist" },
  { href: "/dashboard/operator", label: "Operator Dashboard" },
];

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

function FacebookLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M13.5 21v-7.5h2.52l.38-2.93H13.5V8.7c0-.85.24-1.43 1.45-1.43h1.56V4.65c-.27-.04-1.2-.12-2.28-.12-2.26 0-3.8 1.38-3.8 3.91v2.13H8v2.93h2.43V21h3.07Z" />
    </svg>
  );
}

function LinkedInLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M6.94 8.5H3.56V20.4h3.38V8.5ZM5.25 3.6a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.44 13.55c0-3.2-1.71-4.69-3.99-4.69-1.84 0-2.66 1.01-3.12 1.72V8.5H9.95c.04.95 0 11.9 0 11.9h3.38v-6.65c0-.36.03-.71.13-.97.29-.71.94-1.45 2.04-1.45 1.44 0 2.02 1.1 2.02 2.7v6.37h3.38l-.46-6.85Z" />
    </svg>
  );
}

const linkClass =
  "inline-flex w-fit items-center rounded-md text-sm text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="container-page py-14 lg:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_0.8fr_0.9fr_0.9fr_1.1fr] lg:gap-8">
          <div className="max-w-sm">
            <Link
              href="/"
              className="inline-flex rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              aria-label="Vonmed home"
            >
              <Logo />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Next-generation telehealth for Bangladesh — connecting patients with
              BMDC-verified specialists for online and in-clinic consultations, with
              secure payments and digital prescriptions.
            </p>

            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] p-3.5 text-sm leading-relaxed text-amber-900 dark:text-amber-200">
              <Siren className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                Vonmed is not a medical provider. In a medical emergency call{" "}
                <a href="tel:999" className="font-bold underline underline-offset-2">
                  999
                </a>{" "}
                immediately.
              </p>
            </div>

            <div className="mt-5 flex items-center gap-2.5">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X (Twitter)"
                title="X (Twitter)"
                className="inline-flex size-9 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <XLogo className="size-[15px]" />
              </a>
              <a
                href="https://www.facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                title="Facebook"
                className="inline-flex size-9 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <FacebookLogo className="size-[17px]" />
              </a>
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                title="LinkedIn"
                className="inline-flex size-9 items-center justify-center rounded-xl border border-border bg-background text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <LinkedInLogo className="size-[16px]" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-foreground">
              Quick Links
            </h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-foreground">
              For Patients
            </h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {PATIENT_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-foreground">
              For Doctors
            </h3>
            <ul className="mt-4 flex flex-col gap-2.5">
              {DOCTOR_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold uppercase tracking-[0.14em] text-foreground">
              Get in Touch
            </h3>
            <ul className="mt-4 flex flex-col gap-3.5 text-sm">
              <li>
                <a href={SUPPORT.hotlineHref} className="group flex items-start gap-2.5">
                  <Phone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    <span className="block font-semibold text-foreground transition-colors group-hover:text-primary">
                      {SUPPORT.hotline}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      Hotline · 9:00 AM – 9:00 PM
                    </span>
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${SUPPORT.email}`}
                  className="flex items-center gap-2.5 text-muted-foreground transition-colors hover:text-primary"
                >
                  <Mail className="size-4 shrink-0 text-primary" aria-hidden="true" />
                  {SUPPORT.email}
                </a>
              </li>
              <li className="flex items-start gap-2.5 text-muted-foreground">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>
                  Gulshan Avenue, Gulshan 2,
                  <br />
                  Dhaka 1212, Bangladesh
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Vonmed. All rights reserved.</p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>Health line 16263</span>
            <span aria-hidden="true">·</span>
            <span>Emergency 999</span>
            <span aria-hidden="true">·</span>
            <span>Made for better care in Bangladesh</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
