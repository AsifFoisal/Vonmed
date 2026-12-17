"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  ArrowUp,
  Baby,
  Bot,
  Brain,
  HeartPulse,
  Info,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  Siren,
  Sparkles,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { CompactDoctorCard } from "@/components/ai/compact-doctor-card";
import { Button } from "@/components/ui/button";
import { ApiError, apiFetch } from "@/lib/api";
import { AI_DISCLAIMER, SUPPORT } from "@/lib/constants";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import type { AiChatResponse } from "@/types/api";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  meta?: AiChatResponse;
}

interface ChatError {
  message: string;
  retry: boolean;
}

interface ChatPayload {
  role: "user" | "assistant";
  content: string;
}

const SUGGESTIONS: Array<{ text: string; icon: LucideIcon; hint: string }> = [
  {
    text: "Chest tightness when climbing stairs",
    icon: HeartPulse,
    hint: "Cardiac symptoms",
  },
  {
    text: "Recurring migraine with nausea",
    icon: Brain,
    hint: "Neurology",
  },
  {
    text: "Child fever for 3 days",
    icon: Baby,
    hint: "Paediatrics",
  },
  {
    text: "Persistent skin rash",
    icon: Activity,
    hint: "Dermatology",
  },
];

const MAX_MESSAGE_LENGTH = 1000;
const HISTORY_LIMIT = 12;

const URGENCY_META: Record<
  AiChatResponse["urgency"],
  { label: string; className: string }
> = {
  low: {
    label: "Routine guidance",
    className:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-300",
  },
  medium: {
    label: "See a doctor soon",
    className:
      "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:border-amber-400/25 dark:text-amber-300",
  },
  high: {
    label: "Urgent — seek care now",
    className:
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:border-rose-400/25 dark:text-rose-300",
  },
};

const RED_FLAGS = [
  "Chest pain or pressure lasting more than a few minutes",
  "Sudden weakness, face drooping or trouble speaking",
  "Difficulty breathing or choking",
  "Severe bleeding, a seizure or loss of consciousness",
];

function newId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildHistory(messages: ChatMessage[]): ChatPayload[] {
  return messages
    .filter((message) => message.content.trim().length > 0)
    .slice(-HISTORY_LIMIT)
    .map((message) => ({ role: message.role, content: message.content }));
}

function MarkdownReply({ content }: { content: string }) {
  return (
    <div className="chat-markdown text-[14.5px] leading-relaxed text-foreground">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        components={{
          a: ({ href, children }) => {
            const target = typeof href === "string" ? href : "";
            if (target.startsWith("/")) {
              return (
                <Link href={target} className="font-semibold text-primary underline underline-offset-2">
                  {children}
                </Link>
              );
            }
            return (
              <a
                href={target}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="font-semibold text-primary underline underline-offset-2"
              >
                {children}
              </a>
            );
          },
          img: () => null,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex items-end gap-2.5">
      <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Bot className="size-4" aria-hidden="true" />
      </span>
      <div
        className="flex items-center gap-3 rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground shadow-xs"
        role="status"
        aria-live="polite"
      >
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="typing-dot size-1.5 rounded-full bg-primary" />
          <span className="typing-dot size-1.5 rounded-full bg-primary" />
          <span className="typing-dot size-1.5 rounded-full bg-primary" />
        </span>
        <span className="text-xs font-medium">Vonmed AI is thinking…</span>
      </div>
    </div>
  );
}

function AssistantMessage({ message }: { message: ChatMessage }) {
  const meta = message.meta;
  const urgency = meta?.urgency ? URGENCY_META[meta.urgency] : null;
  const departments = Array.isArray(meta?.departments) ? meta.departments : [];
  const doctors = Array.isArray(meta?.doctors) ? meta.doctors.slice(0, 4) : [];

  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Bot className="size-4" aria-hidden="true" />
      </span>
      <div className="min-w-0 max-w-[92%] flex-1 space-y-3">
        <div className="rounded-2xl rounded-tl-md border border-border bg-card px-4 py-3.5 text-card-foreground shadow-xs">
          {meta?.urgency === "high" ? (
            <div className="mb-3.5 flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger/[0.08] px-3.5 py-3 text-sm leading-relaxed text-red-800 dark:text-red-200">
              <Siren className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                <span className="font-bold">These symptoms may need emergency care.</span>{" "}
                Call{" "}
                <a href="tel:999" className="font-bold underline underline-offset-2">
                  999
                </a>{" "}
                or go to the nearest emergency department now — don&apos;t wait for an
                online consultation.
              </p>
            </div>
          ) : null}

          <MarkdownReply content={message.content} />

          {meta?.disclaimer ? (
            <p className="mt-3.5 flex items-start gap-1.5 border-t border-border/70 pt-3 text-[11px] leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>{meta.disclaimer}</span>
            </p>
          ) : null}
        </div>

        {urgency || departments.length > 0 || doctors.length > 0 ? (
          <div className="space-y-3">
            {urgency ? (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                    urgency.className
                  )}
                >
                  <ShieldAlert className="size-3.5" aria-hidden="true" />
                  {urgency.label}
                </span>
                {meta?.urgency === "medium" ? (
                  <span className="text-[11px] text-muted-foreground">
                    Try to book a consultation within the next 24–48 hours.
                  </span>
                ) : null}
              </div>
            ) : null}

            {departments.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Explore
                </span>
                {departments.map((dept) => (
                  <Link
                    key={dept.slug || dept.name}
                    href={`/doctors?department=${encodeURIComponent(dept.slug)}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/[0.07] px-3 py-1 text-xs font-semibold text-primary outline-none transition-colors hover:bg-primary/[0.13] focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    <Stethoscope className="size-3.5" aria-hidden="true" />
                    {dept.name}
                  </Link>
                ))}
              </div>
            ) : null}

            {doctors.length > 0 ? (
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Suggested specialists
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {doctors.map((doctor) => (
                    <CompactDoctorCard key={doctor._id} doctor={doctor} />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function AiAssistantClient() {
  const [messages, setMessages] = React.useState<ChatMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [error, setError] = React.useState<ChatError | null>(null);
  const [pending, setPending] = React.useState(false);

  const endRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const inFlightRef = React.useRef(false);
  const abortRef = React.useRef<AbortController | null>(null);
  const requestReplyRef = React.useRef<(conversation: ChatMessage[]) => Promise<void>>(
    async () => undefined
  );

  const scrollToBottom = React.useCallback(() => {
    window.requestAnimationFrame(() => {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    });
  }, []);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const requestReply = React.useCallback(
    async (conversation: ChatMessage[]) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setPending(true);
      setError(null);
      scrollToBottom();

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const data = await apiFetch<AiChatResponse>("/ai/chat", {
          method: "POST",
          body: { messages: buildHistory(conversation) },
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (!data || typeof data.reply !== "string" || !data.reply.trim()) {
          throw new ApiError("Vonmed AI returned an empty reply. Please try again.", 500);
        }
        setMessages((previous) => [
          ...previous,
          {
            id: newId("assistant"),
            role: "assistant",
            content: data.reply.trim(),
            meta: {
              ...data,
              departments: Array.isArray(data.departments) ? data.departments : [],
              doctors: Array.isArray(data.doctors) ? data.doctors : [],
              urgency: data.urgency ?? "low",
            },
          },
        ]);
        if (data.urgency === "high") {
          toast.warning("This may be urgent — call 999 if symptoms are severe.", {
            duration: 6000,
          });
        }
        scrollToBottom();
      } catch (caught) {
        if (controller.signal.aborted) return;
        if (caught instanceof ApiError && caught.handled) return;
        const isAbort =
          caught instanceof ApiError && caught.status === 0 && /cancel/i.test(caught.message);
        if (isAbort) return;
        const message = getErrorMessage(
          caught,
          "We couldn't reach the AI assistant. Check your connection and try again."
        );
        const retryMessage: ChatError = { message, retry: true };
        setError(retryMessage);
        toast.error(message, {
          action: {
            label: "Retry",
            onClick: () => {
              void requestReplyRef.current(conversation);
            },
          },
        });
        scrollToBottom();
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        inFlightRef.current = false;
        if (!controller.signal.aborted) setPending(false);
      }
    },
    [scrollToBottom]
  );

  React.useEffect(() => {
    requestReplyRef.current = requestReply;
  }, [requestReply]);

  const sendMessage = React.useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text || inFlightRef.current) return;
      if (text.length > MAX_MESSAGE_LENGTH) {
        toast.info(`Please keep each message under ${MAX_MESSAGE_LENGTH} characters.`);
        return;
      }
      const userMessage: ChatMessage = {
        id: newId("user"),
        role: "user",
        content: text,
      };
      const next = [...messages, userMessage];
      setMessages(next);
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
      void requestReply(next);
    },
    [messages, requestReply]
  );

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!input.trim() || pending) return;
    const text = input;
    setInput("");
    sendMessage(text);
  };

  const handleRetry = () => {
    if (inFlightRef.current || !error) return;
    void requestReply(messages);
  };

  const handleNewConversation = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    inFlightRef.current = false;
    setPending(false);
    setMessages([]);
    setError(null);
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.focus();
    }
    toast.success("Started a new conversation.");
  };

  const handleSuggestion = (text: string) => {
    if (pending) return;
    sendMessage(text);
  };

  const handleInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(event.target.value.slice(0, MAX_MESSAGE_LENGTH));
    const element = event.currentTarget;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 128)}px`;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const hasConversation = messages.length > 0;

  return (
    <>
      {/* Header */}
      <section className="border-b border-border bg-surface/70">
        <div className="container-page py-10 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/"
              className="rounded-md transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-foreground">AI Health Assistant</span>
          </nav>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Vonmed AI triage
              </p>
              <h1 className="text-balance font-display text-3xl font-extrabold tracking-[-0.03em] text-foreground sm:text-4xl">
                Not sure which specialist you need?
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
                Describe what you&apos;re feeling in plain language. Vonmed AI suggests
                the right department and verified specialists to consult — in seconds.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-border bg-background/70 px-3.5 py-2.5 text-xs text-muted-foreground">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/60" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
              </span>
              General guidance only · not a diagnosis
            </div>
          </div>
        </div>
      </section>

      <section className="section-pad bg-background" aria-label="AI health chat">
        <div className="container-page">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px] lg:items-start">
            {/* Chat card */}
            <section
              aria-labelledby="chat-panel-heading"
              className="flex min-w-0 flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card"
            >
              <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Bot className="size-5" aria-hidden="true" />
                    <span
                      className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface bg-emerald-500"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0">
                    <h2
                      id="chat-panel-heading"
                      className="truncate font-display text-[15px] font-bold text-foreground"
                    >
                      Vonmed AI Health Assistant
                    </h2>
                    <p className="truncate text-xs text-muted-foreground">
                      {pending
                        ? "Typing a response…"
                        : hasConversation
                          ? `${messages.length} ${messages.length === 1 ? "message" : "messages"} in this conversation`
                          : "Ask about symptoms, departments or which doctor to see"}
                    </p>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleNewConversation}
                  disabled={!hasConversation && !error && !pending}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">New conversation</span>
                  <span className="sm:hidden">New</span>
                </Button>
              </header>

              {/* Messages */}
              <div
                className="h-[min(62dvh,600px)] min-h-[420px] overflow-y-auto bg-background/40 px-4 py-5 thin-scrollbar sm:px-5"
                role="log"
                aria-live="polite"
                aria-label="Conversation with Vonmed AI"
              >
                {!hasConversation && !pending ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <span className="relative mb-4 inline-flex size-16 items-center justify-center rounded-3xl bg-primary/10 text-primary">
                      <span className="pulse-ring absolute inset-0 rounded-3xl bg-primary/20" aria-hidden="true" />
                      <Sparkles className="relative size-7" aria-hidden="true" />
                    </span>
                    <h3 className="font-display text-xl font-extrabold tracking-tight text-foreground">
                      Hi, I&apos;m Vonmed AI
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                      Tell me your symptoms, how long you&apos;ve had them and who
                      they affect. I&apos;ll suggest a department and specialists you
                      can book. Pick a starter below or type your own.
                    </p>
                    <div className="mt-6 grid w-full max-w-xl gap-2.5 sm:grid-cols-2">
                      {SUGGESTIONS.map((suggestion) => (
                        <button
                          key={suggestion.text}
                          type="button"
                          onClick={() => handleSuggestion(suggestion.text)}
                          className="group flex items-start gap-3 rounded-2xl border border-border bg-surface p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                        >
                          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                            <suggestion.icon className="size-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold leading-snug text-foreground">
                              {suggestion.text}
                            </span>
                            <span className="mt-0.5 block text-[11px] text-muted-foreground">
                              {suggestion.hint}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {messages.map((message) =>
                      message.role === "user" ? (
                        <div key={message.id} className="flex items-start justify-end gap-2.5">
                          <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-primary px-4 py-3 text-sm leading-relaxed text-primary-foreground shadow-sm">
                            <p className="whitespace-pre-wrap break-words">{message.content}</p>
                          </div>
                          <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                            <UserRound className="size-4" aria-hidden="true" />
                          </span>
                        </div>
                      ) : (
                        <AssistantMessage key={message.id} message={message} />
                      )
                    )}

                    {pending ? <TypingBubble /> : null}

                    {error && !pending ? (
                      <div className="flex items-start gap-2.5" role="alert">
                        <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
                          <AlertCircle className="size-4" aria-hidden="true" />
                        </span>
                        <div className="flex-1 rounded-2xl rounded-tl-md border border-danger/30 bg-danger/[0.06] p-4">
                          <p className="text-sm font-semibold text-foreground">
                            I couldn&apos;t answer that just now
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                            {error.message}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <Button size="sm" variant="outline" onClick={handleRetry}>
                              <RotateCcw className="size-3.5" aria-hidden="true" />
                              Retry
                            </Button>
                            <Button size="sm" variant="ghost" onClick={handleNewConversation}>
                              Start over
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : null}
                    <div ref={endRef} aria-hidden="true" />
                  </div>
                )}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSubmit}
                className="border-t border-border bg-surface p-3.5 sm:p-4"
              >
                <label htmlFor="ai-message" className="sr-only">
                  Describe your symptoms
                </label>
                <div className="flex items-end gap-2 rounded-2xl border border-border bg-background/70 p-2 pl-4 transition-colors focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-ring/20">
                  <textarea
                    id="ai-message"
                    ref={textareaRef}
                    rows={1}
                    value={input}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      hasConversation
                        ? "Ask a follow-up question…"
                        : "e.g. I've had a dry cough and mild fever for 3 days…"
                    }
                    maxLength={MAX_MESSAGE_LENGTH}
                    disabled={pending}
                    className="max-h-32 min-h-10 flex-1 resize-none bg-transparent py-2 text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground disabled:opacity-60 thin-scrollbar"
                  />
                  <Button
                    type="submit"
                    size="icon"
                    className="size-10 shrink-0 rounded-xl"
                    disabled={pending || !input.trim()}
                    aria-label="Send message"
                  >
                    <ArrowUp className="size-[18px]" aria-hidden="true" />
                  </Button>
                </div>
                <div className="mt-2 flex items-center justify-between gap-3 px-1 text-[11px] text-muted-foreground">
                  <span className="hidden sm:inline">
                    Enter to send · Shift + Enter for a new line
                  </span>
                  <span className="sm:hidden">General guidance only — not a diagnosis.</span>
                  <span className="hidden shrink-0 tabular-nums sm:inline">
                    {input.length}/{MAX_MESSAGE_LENGTH}
                  </span>
                </div>
              </form>
            </section>

            {/* Sidebar */}
            <aside className="space-y-5" aria-label="AI assistant guidance">
              <div className="rounded-card border border-danger/30 bg-danger/[0.05] p-5 shadow-card">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <Siren className="size-[18px] text-danger" aria-hidden="true" />
                  When to call 999 instead
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Don&apos;t wait for an AI reply or an online appointment if you notice:
                </p>
                <ul className="mt-3.5 space-y-2">
                  {RED_FLAGS.map((flag) => (
                    <li key={flag} className="flex items-start gap-2 text-xs leading-relaxed text-foreground/90">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-danger" aria-hidden="true" />
                      {flag}
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-col gap-2">
                  <Button asChild variant="destructive" size="sm" className="w-full">
                    <a href="tel:999">
                      <PhoneCall className="size-4" aria-hidden="true" />
                      Call 999 — National Emergency
                    </a>
                  </Button>
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <a href="tel:16263">Ambulance · 16263</a>
                  </Button>
                </div>
              </div>

              <div className="rounded-card border border-border bg-surface p-5 shadow-card">
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
                  <ShieldAlert className="size-[18px] text-primary" aria-hidden="true" />
                  Getting the best suggestions
                </h2>
                <ul className="mt-3.5 space-y-3 text-sm leading-relaxed text-muted-foreground">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    Mention main symptoms, how long they&apos;ve lasted and your age group.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    Share relevant conditions or medicines you already take.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
                    Ask for a department or specialist if the reply feels too general.
                  </li>
                </ul>
                <div className="mt-4 rounded-xl border border-border/80 bg-background/60 p-3.5 text-xs leading-relaxed text-muted-foreground">
                  <p className="flex items-start gap-2">
                    <Info className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                    {AI_DISCLAIMER}
                  </p>
                </div>
                <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                  <PhoneCall className="size-3.5 text-primary" aria-hidden="true" />
                  Vonmed health line:{" "}
                  <a
                    href={SUPPORT.hotlineHref}
                    className="font-semibold text-foreground transition-colors hover:text-primary"
                  >
                    {SUPPORT.hotline}
                  </a>
                </p>
              </div>

              <div className="rounded-card border border-primary/25 bg-primary/[0.05] p-5">
                <p className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground/90">
                  <Stethoscope className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    Ready to see someone?{" "}
                    <Link
                      href="/doctors"
                      className="font-semibold text-primary underline underline-offset-2 hover:text-primary-hover"
                    >
                      Browse all verified specialists
                    </Link>{" "}
                    and pick a slot that works for you.
                  </span>
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
