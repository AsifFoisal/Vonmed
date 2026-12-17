import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Reveal } from "@/components/common/motion";
import { DepartmentsSection } from "@/components/home/departments-section";
import { FeaturedDoctors } from "@/components/home/featured-doctors";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { TrustTestimonialsSection } from "@/components/home/trust-testimonials";
import { Button } from "@/components/ui/button";

export function HomeClient() {
  return (
    <>
      <Hero />
      <FeaturedDoctors />
      <DepartmentsSection />
      <HowItWorks />
      <TrustTestimonialsSection />

      <section className="pb-16 pt-14 sm:pb-24 sm:pt-20">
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
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    Your health, on your schedule
                  </p>
                  <h2 className="mt-4 text-balance font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[40px]">
                    Book a verified specialist in minutes
                  </h2>
                  <p className="mt-3.5 max-w-xl text-pretty text-[15px] leading-relaxed text-teal-50/90 sm:text-base">
                    Compare trusted consultants, pick an open slot and pay securely —
                    all in one place. Need a nudge first? Our AI Health Assistant
                    helps you choose the right department.
                  </p>
                  <p className="mt-4 text-xs font-medium text-teal-100/80">
                    No hidden platform fee · Instant confirmation · Digital prescriptions
                  </p>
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
                    className="border-white/30 bg-white/5 text-white hover:border-white/60 hover:bg-white/15 hover:text-white"
                  >
                    <Link href="/ai-assistant">
                      <Sparkles className="size-4" aria-hidden="true" />
                      Ask AI Assistant
                    </Link>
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
