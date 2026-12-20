import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Contact & Support",
  description:
    "Contact the Vonmed care team for booking help, doctor onboarding, or urgent medical guidance across Bangladesh.",
  path: "/contact",
});

export default function ContactLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
