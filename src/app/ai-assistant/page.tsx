"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useMutation } from "@tanstack/react-query";
import {
  Sparkles,
  Send,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
  Star,
  ArrowRight,
  PhoneCall,
  Bot,
  User as UserIcon,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatBdt } from "@/lib/utils";
import type { AiChatResponse, DoctorCard } from "@/types/vonmed";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  urgency?: "low" | "medium" | "high";
  departments?: { name: string; slug: string }[];
  doctors?: DoctorCard[];
  disclaimer?: string;
}

const SUGGESTED_PROMPTS = [
  "Chest tightness when climbing stairs",
  "Recurring migraine with nausea",
  "Child fever for 3 days",
  "Persistent skin rash",
];

const WELCOME_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hello! I am the **Vonmed AI Health Assistant**. Tell me about your symptoms, how long they have lasted, or the age group involved, and I will help identify the most relevant medical specialty and verified doctors.",
  disclaimer:
    "Educational triage guidance only — not a medical diagnosis. In an emergency, call 999 immediately.",
};

function RenderSafeMarkdown({ text }: { text: string }) {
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

function UrgencyBadge({ urgency }: { urgency: "low" | "medium" | "high" }) {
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

export default function AiAssistantPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const idCounterRef = useRef(0);
  const lastHistoryRef = useRef<
    { role: "user" | "assistant"; content: string }[]
  >([]);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const chatMutation = useMutation({
    mutationFn: (history: { role: "user" | "assistant"; content: string }[]) =>
      apiFetch<AiChatResponse>("/ai/chat", {
        method: "POST",
        body: { messages: history.slice(-12) },
      }),
    onSuccess: (res) => {
      idCounterRef.current += 1;
      const nextId = `asst_${idCounterRef.current}`;
      setMessages((prev) => [
        ...prev,
        {
          id: nextId,
          role: "assistant",
          content: res.reply,
          urgency: res.urgency,
          departments: res.departments,
          doctors: res.doctors,
          disclaimer: res.disclaimer,
        },
      ]);
    },
    onError: (err: Error) => {
      toast.error(err.message || "AI triage failed. Please try again.", {
        action: {
          label: "Retry",
          onClick: () => chatMutation.mutate(lastHistoryRef.current),
        },
      });
    },
  });

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || chatMutation.isPending) return;

    idCounterRef.current += 1;
    const userMsg: ChatMessage = {
      id: `usr_${idCounterRef.current}`,
      role: "user",
      content: trimmed,
    };

    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");

    const apiHistory = updated
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, content: m.content }));

    lastHistoryRef.current = apiHistory;
    chatMutation.mutate(apiHistory);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const resetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setInput("");
    lastHistoryRef.current = [];
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Persistent Safety Disclaimer Banner */}
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-foreground">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>Medical Disclaimer:</strong> Vonmed AI helps route your
              symptoms to the right specialty. It does not diagnose medical
              conditions.
            </span>
          </div>
          <a
            href="tel:999"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-danger px-3 py-1.5 font-semibold text-white hover:brightness-95"
          >
            <PhoneCall className="h-3.5 w-3.5" />
            Emergency: Call 999
          </a>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Informational Panel */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="rounded-2xl border border-border bg-surface p-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-coral/12 px-3 py-1 text-xs font-semibold text-coral">
                <Sparkles className="h-3.5 w-3.5" />
                Intelligent Care Triage
              </div>
              <h1 className="mt-3 font-display text-2xl font-bold text-foreground">
                AI Health Assistant
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Describe what you are experiencing in plain language. Vonmed
                maps your symptoms to clinical departments and available
                specialists.
              </p>

              <ul className="mt-5 space-y-3 border-t border-border pt-5 text-xs text-muted">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    Identifies urgency level (Routine, Moderate, or Urgent 999)
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    Matches active Vonmed specialties and live verified doctors
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>
                    Suggests preparation checklist before your consultation
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-danger/25 bg-danger/5 p-5">
              <p className="font-display text-sm font-bold text-danger">
                When to Seek Emergency Care
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                Severe chest pressure, sudden face droop or arm weakness,
                trouble breathing, uncontrolled bleeding, or loss of
                consciousness require immediate hospital care. Call{" "}
                <strong className="text-danger">999</strong> or ambulance{" "}
                <strong className="text-foreground">16263</strong>.
              </p>
            </div>
          </aside>

          {/* Right Chat Card */}
          <section className="flex h-[680px] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm lg:col-span-8">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-foreground">
                    Vonmed Clinical Triage Assistant
                  </h2>
                  <p className="text-xs text-muted">
                    Connected to live verified specialist panel
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetChat}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New conversation
              </Button>
            </div>

            {/* Message Feed */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex items-start gap-3",
                    msg.role === "user" && "flex-row-reverse"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
                      msg.role === "user"
                        ? "border-primary/30 bg-primary text-primary-foreground"
                        : "border-border bg-elevated text-primary"
                    )}
                  >
                    {msg.role === "user" ? (
                      <UserIcon className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </div>

                  <div
                    className={cn(
                      "max-w-[85%] space-y-3 rounded-2xl px-4 py-3.5",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-background text-foreground"
                    )}
                  >
                    {msg.urgency && (
                      <div className="flex flex-wrap items-center gap-2">
                        <UrgencyBadge urgency={msg.urgency} />
                      </div>
                    )}

                    {msg.role === "user" ? (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {msg.content}
                      </p>
                    ) : (
                      <RenderSafeMarkdown text={msg.content} />
                    )}

                    {msg.urgency === "high" && (
                      <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs font-medium text-danger">
                        <PhoneCall className="h-4 w-4 shrink-0" />
                        <span>
                          High urgency detected: If symptoms are happening right
                          now, please call <strong>999</strong> immediately.
                        </span>
                      </div>
                    )}

                    {/* Recommended Department Chips */}
                    {msg.departments && msg.departments.length > 0 && (
                      <div className="pt-1">
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                          Recommended Departments
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {msg.departments.map((d) => (
                            <Link
                              key={d.slug}
                              href={`/doctors?department=${encodeURIComponent(
                                d.slug
                              )}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
                            >
                              <Stethoscope className="h-3 w-3" />
                              {d.name}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Recommended Doctor Booking Cards */}
                    {msg.doctors && msg.doctors.length > 0 && (
                      <div className="pt-1">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                          Available Verified Specialists
                        </p>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {msg.doctors.map((doc) => (
                            <Link
                              key={doc._id}
                              href={`/doctors/${doc._id}`}
                              className="flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5 transition-colors hover:border-primary/40"
                            >
                              <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-elevated">
                                <Image
                                  src={doc.image || "/images/doc-farhana.jpg"}
                                  alt={doc.name}
                                  fill
                                  sizes="44px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-foreground">
                                  {doc.name}
                                </p>
                                <p className="truncate text-[11px] text-muted">
                                  {doc.department.name} • {formatBdt(doc.fee)}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-amber-500">
                                  <Star className="h-3 w-3 fill-current" />
                                  {doc.ratingAvg.toFixed(1)}
                                </p>
                              </div>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-primary" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}

                    {msg.disclaimer && (
                      <p className="border-t border-border/70 pt-2 text-[11px] text-muted">
                        {msg.disclaimer}
                      </p>
                    )}
                  </div>
                </div>
              ))}

              {chatMutation.isPending && (
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-elevated text-primary">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-1.5 rounded-2xl border border-border bg-background px-4 py-3">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
                  </div>
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Suggested Prompt Chips */}
            <div className="border-t border-border bg-background/60 px-5 py-2.5">
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={chatMutation.isPending}
                    onClick={() => sendMessage(prompt)}
                    className="cursor-pointer rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex items-end gap-2 border-t border-border bg-surface p-4"
            >
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={chatMutation.isPending}
                maxLength={2000}
                placeholder="Describe your symptoms (Enter to send, Shift+Enter for new line)..."
                aria-label="Describe symptoms to AI assistant"
                className="min-h-[44px] max-h-32 resize-none"
                rows={1}
              />
              <Button
                type="submit"
                size="icon"
                disabled={chatMutation.isPending || !input.trim()}
                aria-label="Send message"
                className="h-11 w-11 shrink-0"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
