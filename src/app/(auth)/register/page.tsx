import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { RegisterClient } from "./RegisterClient";

export const metadata: Metadata = {
  title: "Create your account",
  description:
    "Create a Vonmed account as a patient or a doctor-operator. Book verified specialists across Bangladesh or manage your consultation schedule.",
  alternates: { canonical: "/register" },
  robots: { index: false, follow: true },
};

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton />}>
      <RegisterClient />
    </Suspense>
  );
}
