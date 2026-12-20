import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Doctor Verification",
  description:
    "Review specialist applications, BMDC credentials, and verification statuses on Vonmed.",
  noIndex: true,
});

export default function AdminDoctorsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
