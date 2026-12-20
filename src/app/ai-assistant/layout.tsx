import type { ReactNode } from "react";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "AI Health Assistant",
  description:
    "Chat with Vonmed's AI health assistant for preliminary triage guidance and specialist recommendations in Bangladesh.",
  path: "/ai-assistant",
});

export default function AiAssistantLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <>{children}</>;
}
