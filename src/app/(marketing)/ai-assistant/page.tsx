import type { Metadata } from "next";
import { AiAssistantClient } from "./AiAssistantClient";

export const metadata: Metadata = {
  title: "AI Health Assistant",
  description:
    "Describe your symptoms in plain language and let Vonmed AI suggest the right specialty and verified specialists in Bangladesh to consult.",
  alternates: { canonical: "/ai-assistant" },
  openGraph: {
    title: "AI Health Assistant | Vonmed",
    description:
      "Not sure which specialist you need? Vonmed AI suggests the right department and verified doctors to consult.",
    url: "/ai-assistant",
    siteName: "Vonmed",
    type: "website",
  },
};

export default function AiAssistantPage() {
  return <AiAssistantClient />;
}
