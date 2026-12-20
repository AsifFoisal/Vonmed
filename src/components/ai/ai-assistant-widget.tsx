"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowRight,
  Bot,
  Maximize2,
  PhoneCall,
  RotateCcw,
  Send,
  Star,
  Stethoscope,
  User as UserIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn, formatBdt } from "@/lib/utils";
import {
  RenderSafeMarkdown,
  SUGGESTED_PROMPTS,
  UrgencyBadge,
  WELCOME_MESSAGE,
  type ChatMessage,
} from "@/components/ai/ai-chat-shared";
import type { RobotAction } from "@/components/ai/robot-scene";
import type { AiChatResponse } from "@/types/vonmed";

/**
 * Floating Medi-Bot assistant: the 3D robot sits at the bottom-right of every
 * page, waves on hover, and opens a compact AI triage chat panel when clicked.
 * The Three.js scene is loaded lazily so it never blocks initial page render.
 */
export function AiAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");

  const robotContainerRef = useRef<HTMLSpanElement | null>(null);
  const actionRef = useRef<RobotAction>("idle");
  const feedRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const idCounterRef = useRef(0);
  const lastHistoryRef = useRef<
    { role: "user" | "assistant"; content: string }[]
  >([]);

  // Mount the 3D scene lazily once, and dispose it on unmount or StrictMode re-run.
  useEffect(() => {
    const container = robotContainerRef.current;
    if (!container) return;

    let disposed = false;
    let cleanup: (() => void) | undefined;

    void import("@/components/ai/robot-scene")
      .then(({ mountDoctorRobot }) => {
        if (disposed) return;
        cleanup = mountDoctorRobot(container, {
          getAction: () => actionRef.current,
        });
      })
      .catch(() => {
        // WebGL unavailable: the chat button still works, just without the 3D scene.
      });

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  useEffect(() => {
    actionRef.current = open ? "scan" : hovered ? "wave" : "idle";
  }, [open, hovered]);

  const scrollToBottom = useCallback(() => {
    const feed = feedRef.current;
    if (!feed) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    feed.scrollTo({
      top: feed.scrollHeight,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 120);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const chatMutation = useMutation({
    mutationFn: (history: { role: "user" | "assistant"; content: string }[]) =>
      apiFetch<AiChatResponse>("/ai/chat", {
        method: "POST",
        body: { messages: history.slice(-12) },
      }),
    onSuccess: (res) => {
      idCounterRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `asst_${idCounterRef.current}`,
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

  useEffect(() => {
    if (open) scrollToBottom();
  }, [messages, open, chatMutation.isPending, scrollToBottom]);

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

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage(input);
    }
  };

  const resetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setInput("");
    lastHistoryRef.current = [];
    inputRef.current?.focus();
  };

  return (
    <div className="pointer-events-none fixed bottom-[-1rem] right-4 z-[80] flex flex-col items-end gap-3 sm:bottom-[-1.5rem] sm:-right-3">
      {open && (
        <section
          role="dialog"
          aria-label="Medi-Bot AI Health Assistant"
          className="pointer-events-auto flex h-[min(62vh,560px)] w-[min(92vw,390px)] flex-col overflow-hidden rounded-3xl border border-border bg-surface text-foreground shadow-2xl shadow-slate-900/25"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-elevated/70 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#17c98f]/15 text-[#0f7553] dark:text-[#49f2b6]">
                <Bot className="h-5 w-5" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-[#17c98f]" />
              </div>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-foreground">
                  Medi-Bot Assistant
                </p>
                <p className="truncate text-[11px] text-muted">
                  AI Health Triage • Online
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <Link
                href="/ai-assistant"
                onClick={() => setOpen(false)}
                aria-label="Open full AI assistant page"
                title="Open full page"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={resetChat}
                aria-label="Start new conversation"
                title="New conversation"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI assistant"
                title="Close"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Message feed */}
          <div
            ref={feedRef}
            aria-live="polite"
            className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "flex items-start gap-2.5",
                  msg.role === "user" && "flex-row-reverse"
                )}
              >
                <div
                  className={cn(
                    "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border",
                    msg.role === "user"
                      ? "border-primary/30 bg-primary text-primary-foreground"
                      : "border-border bg-elevated text-primary"
                  )}
                >
                  {msg.role === "user" ? (
                    <UserIcon className="h-3.5 w-3.5" />
                  ) : (
                    <Bot className="h-3.5 w-3.5" />
                  )}
                </div>

                <div
                  className={cn(
                    "max-w-[85%] space-y-2.5 rounded-2xl px-3.5 py-2.5",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-background text-foreground"
                  )}
                >
                  {msg.urgency && <UrgencyBadge urgency={msg.urgency} />}

                  {msg.role === "user" ? (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </p>
                  ) : (
                    <RenderSafeMarkdown text={msg.content} />
                  )}

                  {msg.urgency === "high" && (
                    <div className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 p-2.5 text-xs font-medium text-danger">
                      <PhoneCall className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        High urgency detected: If symptoms are happening right
                        now, call <strong>999</strong> immediately.
                      </span>
                    </div>
                  )}

                  {msg.departments && msg.departments.length > 0 && (
                    <div className="pt-0.5">
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                        Recommended Departments
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.departments.map((d) => (
                          <Link
                            key={d.slug}
                            href={`/doctors?department=${encodeURIComponent(d.slug)}`}
                            onClick={() => setOpen(false)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
                          >
                            <Stethoscope className="h-3 w-3" />
                            {d.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {msg.doctors && msg.doctors.length > 0 && (
                    <div className="pt-0.5">
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                        Available Verified Specialists
                      </p>
                      <div className="grid gap-2">
                        {msg.doctors.map((doc) => (
                          <Link
                            key={doc._id}
                            href={`/doctors/${doc._id}`}
                            onClick={() => setOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl border border-border bg-surface p-2 transition-colors hover:border-primary/40"
                          >
                            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg bg-elevated">
                              <Image
                                src={doc.image || "/images/doc-farhana.jpg"}
                                alt={doc.name}
                                fill
                                sizes="36px"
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
                    <p className="border-t border-border/70 pt-2 text-[10px] leading-relaxed text-muted">
                      {msg.disclaimer}
                    </p>
                  )}
                </div>
              </div>
            ))}

            {chatMutation.isPending && (
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-elevated text-primary">
                  <Bot className="h-3.5 w-3.5" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl border border-border bg-background px-3.5 py-2.5">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
                </div>
              </div>
            )}
          </div>

          {/* Suggested prompts */}
          {messages.length <= 1 && (
            <div className="flex gap-1.5 overflow-x-auto border-t border-border bg-background/60 px-3 py-2 [scrollbar-width:none]">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={chatMutation.isPending}
                  onClick={() => sendMessage(prompt)}
                  className="shrink-0 cursor-pointer rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-primary/40 hover:text-primary disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input form */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage(input);
            }}
            className="flex items-end gap-2 border-t border-border bg-surface p-3"
          >
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={chatMutation.isPending}
              maxLength={2000}
              placeholder="Describe your symptoms..."
              aria-label="Describe symptoms to Medi-Bot"
              className="min-h-[42px] max-h-24 resize-none rounded-2xl py-2.5 text-sm"
              rows={1}
            />
            <Button
              type="submit"
              size="icon"
              disabled={chatMutation.isPending || !input.trim()}
              aria-label="Send message"
              className="h-10 w-10 shrink-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>

          <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-surface px-3.5 py-1.5 text-[10px] text-muted">
            <span>Not a diagnosis. In an emergency, call 999.</span>
            <a
              href="tel:999"
              className="shrink-0 font-semibold text-danger hover:underline"
            >
              Call 999
            </a>
          </div>
        </section>
      )}

      {/* Floating robot button */}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        aria-label={
          open ? "Close Medi-Bot AI assistant" : "Open Medi-Bot AI assistant"
        }
        aria-expanded={open}
        className="group pointer-events-auto relative h-[148px] w-[148px] shrink-0 cursor-pointer bg-transparent transition-transform duration-300 hover:-translate-y-1 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-[188px] sm:w-[188px]"
      >
        <span className="absolute inset-0 block">
          <span
            ref={robotContainerRef}
            aria-hidden="true"
            className="block h-full w-full"
          />
        </span>

        {!open && (
          <span className="pointer-events-none absolute -top-9 right-1 hidden whitespace-nowrap rounded-full border-2 border-[#1e232a] bg-white px-3 py-1 text-[11px] font-semibold text-[#1e232a] opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 sm:block">
            Ask Medi-Bot
          </span>
        )}
      </button>
    </div>
  );
}
