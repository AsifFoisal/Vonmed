import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Saved Specialists",
  description: "Your saved BMDC-verified specialist doctors on Vonmed.",
  noIndex: true,
});

export default function PatientSavedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
