import type { Metadata } from "next";
import { HomeClient } from "./HomeClient";

export const metadata: Metadata = {
  title: {
    absolute: "Vonmed — Book Verified Specialists Across Bangladesh",
  },
  description:
    "Find BMDC-verified cardiologists, neurologists, paediatricians and dermatologists across Bangladesh. Pick a clinic or online slot, pay securely via SSLCommerz and receive digital prescriptions.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Vonmed — Specialist care, without the waiting room",
    description:
      "Book verified specialists in Dhaka, Chattogram, Sylhet, Rajshahi and Khulna — online or in person.",
    url: "/",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function HomePage() {
  return <HomeClient />;
}
