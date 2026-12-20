import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Departments",
  description:
    "Create and manage the clinical departments offered on Vonmed.",
  noIndex: true,
});

export default function AdminDepartmentsLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
