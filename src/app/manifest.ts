import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vonmed — Telehealth & Specialist Care",
    short_name: "Vonmed",
    description:
      "Book BMDC-verified Bangladeshi specialists online or in-person, consult AI triage guidance and manage prescriptions and invoices.",
    start_url: "/",
    display: "standalone",
    background_color: "#F6FAF9",
    theme_color: "#0F766E",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
