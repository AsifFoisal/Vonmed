import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { HomeClient } from "@/components/home/home-client";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Vonmed — Next-Gen Telehealth & Specialist Care Booking Platform",
  description:
    "Book BMDC-verified Bangladeshi specialists online or in-person with live time slots, secure checkout, AI triage guidance, and digital prescriptions.",
  path: "/",
  absoluteTitle: true,
});

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <HomeClient />
      <Footer />
    </div>
  );
}
