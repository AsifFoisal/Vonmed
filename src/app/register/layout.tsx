import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Create Account",
  description:
    "Create a Vonmed patient or doctor-operator account to book verified specialists and manage consultations online.",
  path: "/register",
});

export default function RegisterLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
