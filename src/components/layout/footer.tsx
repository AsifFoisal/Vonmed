import Link from "next/link";
import { Phone, Mail, ShieldAlert } from "lucide-react";
import { VonmedLogo } from "@/components/brand/vonmed-logo";

export function Footer() {
  return (
    <footer className="border-t border-border bg-surface text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand + Mission + Disclaimer */}
          <div className="space-y-4">
            <VonmedLogo href="/" />
            <p className="text-sm leading-relaxed text-muted">
              Connecting patients across Bangladesh with BMDC-verified specialist
              consultants through transparent scheduling and digital records.
            </p>
            <div className="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/5 p-3 text-xs leading-relaxed text-foreground">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              <span>
                Vonmed is not a medical provider. In a medical emergency call{" "}
                <strong className="font-semibold text-danger">999</strong>{" "}
                immediately.
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">
              Platform
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-muted">
              <li>
                <Link href="/" className="transition-colors hover:text-primary">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/doctors"
                  className="transition-colors hover:text-primary"
                >
                  Find Specialists
                </Link>
              </li>
              <li>
                <Link
                  href="/ai-assistant"
                  className="transition-colors hover:text-primary"
                >
                  AI Health Assistant
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="transition-colors hover:text-primary"
                >
                  About Vonmed
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="transition-colors hover:text-primary"
                >
                  Contact & Support
                </Link>
              </li>
            </ul>
          </div>

          {/* For Patients & Doctors */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-1">
            <div>
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">
                For Patients
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                <li>
                  <Link
                    href="/dashboard/patient/appointments"
                    className="transition-colors hover:text-primary"
                  >
                    My Appointments
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/patient/saved"
                    className="transition-colors hover:text-primary"
                  >
                    Saved Specialists
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/patient/payments"
                    className="transition-colors hover:text-primary"
                  >
                    Payment History
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">
                For Doctors
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-muted">
                <li>
                  <Link
                    href="/register"
                    className="transition-colors hover:text-primary"
                  >
                    Join as Specialist
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/operator"
                    className="transition-colors hover:text-primary"
                  >
                    Operator Dashboard
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Support & Social */}
          <div className="space-y-4">
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-foreground">
              Care Helpline
            </h3>
            <div className="space-y-2.5 text-sm text-muted">
              <a
                href="tel:+8809612345678"
                className="flex items-center gap-2 transition-colors hover:text-primary"
              >
                <Phone className="h-4 w-4 text-primary" />
                +880 9612 345678 (9am–9pm)
              </a>
              <a
                href="mailto:support@vonmed.com"
                className="flex items-center gap-2 transition-colors hover:text-primary"
              >
                <Mail className="h-4 w-4 text-primary" />
                support@vonmed.com
              </a>
              <p className="text-xs text-muted">
                National Health Line: <strong className="text-foreground">16263</strong>{" "}
                • Emergency: <strong className="text-danger">999</strong>
              </p>
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Vonmed on X"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                {/* Modern X logo inline SVG */}
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Vonmed on Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.7V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.2V11H8v3h2.4v8h3.1z" />
                </svg>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Vonmed on LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.21 16.29 8.21C14.48 8.21 13.67 9.2 13.22 9.91V8.5H9.85C9.9 9.48 9.85 19.5 9.85 19.5H13.22V13.36C13.22 13.02 13.25 12.69 13.35 12.45C13.62 11.78 14.23 11.09 15.27 11.09C16.61 11.09 17.16 12.11 17.16 13.61V19.5H20.44V13.02Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted sm:flex-row">
          <p>© 2026 Vonmed. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/about" className="hover:text-primary">
              Clinical Standards
            </Link>
            <Link href="/contact" className="hover:text-primary">
              Help Center
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
