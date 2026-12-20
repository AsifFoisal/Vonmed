import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Dashboard",
  description: "Your Vonmed account dashboard.",
  noIndex: true,
});

export default function DashboardRootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
