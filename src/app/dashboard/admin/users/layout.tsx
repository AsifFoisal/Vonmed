import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "User Management",
  description:
    "Manage patient, doctor-operator, and administrator accounts on Vonmed.",
  noIndex: true,
});

export default function AdminUsersLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
