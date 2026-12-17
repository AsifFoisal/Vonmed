import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarCheck2,
  FileHeart,
  PhoneCall,
  ShieldCheck,
  Siren,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { SUPPORT } from "@/lib/constants";

const TRUST_POINTS = [
  {
    icon: BadgeCheck,
    title: "BMDC-verified specialists only",
    copy: "Every doctor profile is reviewed against BMDC registration before it goes live.",
  },
  {
    icon: CalendarCheck2,
    title: "Book in-clinic or online slots",
    copy: "See real availability across Bangladesh and lock a time that fits your day.",
  },
  {
    icon: FileHeart,
    title: "Secure payments & digital records",
    copy: "Pay via SSLCommerz, then download invoices and prescriptions whenever you need them.",
  },
] as const;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh bg-background">
      {/* Brand / trust panel */}
      <aside className="auth-panel relative hidden w-[46%] max-w-[640px] shrink-0 flex-col justify-between overflow-hidden px-10 py-10 text-white lg:flex xl:px-14 xl:py-12">
        <div
          className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-teal-300/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-cyan-300/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative">
          <Link
            href="/"
            className="inline-flex rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            aria-label="Vonmed home"
          >
            <Logo variant="light" />
          </Link>

          <span className="mt-12 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-100 backdrop-blur">
            Bangladesh&apos;s specialist care network
          </span>
          <h2 className="mt-5 max-w-md text-balance font-display text-[2.35rem] font-extrabold leading-[1.1] tracking-[-0.03em] xl:text-[2.7rem]">
            Specialist care that fits around your life.
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-teal-50/85">
            From a first concern to a confirmed consultation — find verified
            specialists across Dhaka, Chattogram, Sylhet and beyond, and manage
            every visit from one calm, secure dashboard.
          </p>

          <ul className="mt-9 space-y-4">
            {TRUST_POINTS.map((point) => (
              <li key={point.title} className="flex items-start gap-3.5">
                <span className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-teal-100">
                  <point.icon className="size-[18px]" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-white">
                    {point.title}
                  </span>
                  <span className="mt-0.5 block max-w-sm text-[13px] leading-relaxed text-teal-50/75">
                    {point.copy}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-teal-200" aria-hidden="true" />
            <p className="text-[13px] leading-relaxed text-teal-50/90">
              Your health details stay private. Sessions are protected with
              signed tokens and we never share your records with advertisers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-teal-50/85">
            <a
              href={SUPPORT.hotlineHref}
              className="inline-flex items-center gap-2 font-semibold text-white transition-colors hover:text-teal-200"
            >
              <PhoneCall className="size-4" aria-hidden="true" />
              {SUPPORT.hotline}
            </a>
            <span className="inline-flex items-center gap-1.5 text-amber-200">
              <Siren className="size-4" aria-hidden="true" />
              Emergency: call 999
            </span>
          </div>
          <p className="text-xs text-teal-100/60">
            © 2026 Vonmed. All rights reserved.
          </p>
        </div>
      </aside>

      {/* Form panel */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-8 lg:justify-end lg:px-10 lg:pt-7">
          <Link
            href="/"
            className="inline-flex rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60 lg:hidden"
            aria-label="Vonmed home"
          >
            <Logo markClassName="size-8" wordmarkClassName="text-xl" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
        <main
          id="main-content"
          className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8 lg:px-10 lg:py-10"
        >
          <div className="w-full max-w-[27rem]">{children}</div>
        </main>
        <p className="px-5 pb-6 text-center text-xs text-muted-foreground sm:px-8 lg:hidden">
          Vonmed is not a medical provider. In a medical emergency call 999.
        </p>
      </div>
    </div>
  );
}
