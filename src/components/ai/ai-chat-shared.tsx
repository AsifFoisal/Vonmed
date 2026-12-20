import React from "react";
import { Badge } from "@/components/ui/badge";
import type { DoctorCard } from "@/types/vonmed";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  urgency?: "low" | "medium" | "high";
  departments?: { name: string; slug: string }[];
  doctors?: DoctorCard[];
  disclaimer?: string;
}

export const SUGGESTED_PROMPTS = [
  "Chest tightness when climbing stairs",
  "Recurring migraine with nausea",
  "Child fever for 3 days",
  "Persistent skin rash",
];

export const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hello! I am the **Vonmed AI Health Assistant**. Tell me about your symptoms, how long they have lasted, or the age group involved, and I will help identify the most relevant medical specialty and verified doctors.",
  disclaimer:
    "Educational triage guidance only — not a medical diagnosis. In an emergency, call 999 immediately.",
};

export function RenderSafeMarkdown({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        const isBullet = trimmed.startsWith("- ") || trimmed.startsWith("* ");
        const cleanLine = isBullet ? trimmed.slice(2) : trimmed;

        const parts = cleanLine.split(/(\*\*[^*]+\*\*)/g).map((seg, idx) => {
          if (seg.startsWith("**") && seg.endsWith("**")) {
            return (
              <strong key={idx} className="font-semibold text-foreground">
                {seg.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={idx}>{seg}</React.Fragment>;
        });

        if (isBullet) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <span>{parts}</span>
            </div>
          );
        }

        return <p key={i}>{parts}</p>;
      })}
    </div>
  );
}

export function UrgencyBadge({ urgency }: { urgency: "low" | "medium" | "high" }) {
  if (urgency === "high") {
    return (
      <Badge variant="danger" className="uppercase">
        High Urgency — Call 999 if active
      </Badge>
    );
  }
  if (urgency === "medium") {
    return (
      <Badge variant="warning" className="uppercase">
        Moderate Urgency — Prompt Consult
      </Badge>
    );
  }
  return (
    <Badge variant="success" className="uppercase">
      Routine Specialist Consult
    </Badge>
  );
}
