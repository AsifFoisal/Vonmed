import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Patient Queue",
  description:
    "Manage confirmed consultations, record attendance, and issue digital prescriptions on Vonmed.",
  noIndex: true,
});

export default function OperatorPatientsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
