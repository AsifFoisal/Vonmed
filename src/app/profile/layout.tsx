import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "My Profile",
  description:
    "Manage your Vonmed profile, personal details, medical information, and account security.",
  noIndex: true,
});

export default function ProfileLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
