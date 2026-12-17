"use client";

import * as React from "react";
import Script from "next/script";
import { Chrome, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import "@/types/google";

const GSI_SRC = "https://accounts.google.com/gsi/client";

function getGoogleClientId(): string {
  const value = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  if (!value) return "";
  // Treat the values shipped in .env.example as "not configured".
  if (/your[-_ ]|placeholder|changeme|example|replace|xxxx/i.test(value)) return "";
  if (!value.endsWith(".apps.googleusercontent.com")) return "";
  return value;
}

interface GoogleAuthButtonProps {
  mode: "signin" | "signup";
  onCredential: (credential: string) => Promise<void> | void;
  busy?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Google Identity Services button, loaded lazily with next/script.
 * Falls back to an explanatory button when no valid client ID is configured.
 */
export function GoogleAuthButton({
  mode,
  onCredential,
  busy = false,
  disabled = false,
  className,
}: GoogleAuthButtonProps) {
  const clientId = getGoogleClientId();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const credentialRef = React.useRef(onCredential);
  const initialisedRef = React.useRef(false);
  const [scriptFailed, setScriptFailed] = React.useState(false);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    credentialRef.current = onCredential;
  }, [onCredential]);

  React.useEffect(() => {
    if (!clientId || scriptFailed || initialisedRef.current) return;
    const google = window.google;
    const container = containerRef.current;
    if (!google?.accounts?.id || !container) return;

    google.accounts.id.initialize({
      client_id: clientId,
      callback: (response) => {
        if (response?.credential) {
          void credentialRef.current(response.credential);
        } else {
          toast.error("Google didn't return a sign-in credential. Please try again.");
        }
      },
      ux_mode: "popup",
      context: mode === "signup" ? "signup" : "signin",
    });

    const width = Math.min(400, Math.max(220, Math.floor(container.clientWidth || 320)));
    container.replaceChildren();
    google.accounts.id.renderButton(container, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: mode === "signup" ? "signup_with" : "signin_with",
      shape: "rectangular",
      logo_alignment: "center",
      width,
    });
    initialisedRef.current = true;
    setReady(true);
  }, [clientId, scriptFailed, mode]);

  const configured = Boolean(clientId) && !scriptFailed;

  if (!configured) {
    return (
      <div className={className}>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="relative w-full"
          disabled={disabled || busy}
          onClick={() => {
            toast.info("Google Sign-In isn't configured in this preview.", {
              description:
                "Add a valid NEXT_PUBLIC_GOOGLE_CLIENT_ID (…apps.googleusercontent.com) to .env.local and restart the dev server. Email sign-in works right now.",
              duration: 6500,
            });
          }}
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Chrome className="size-[18px]" aria-hidden="true" />
          )}
          Continue with Google
        </Button>
        <p className="mt-1.5 text-center text-[11px] leading-relaxed text-muted-foreground">
          Google sign-in appears automatically once a Google OAuth client ID is configured.
        </p>
      </div>
    );
  }

  return (
    <div className={className}>
      <Script
        src={GSI_SRC}
        strategy="lazyOnload"
        onReady={() => setScriptFailed(false)}
        onError={() => {
          setScriptFailed(true);
          toast.error("Google Sign-In couldn't load. Check your connection or use email instead.");
        }}
      />
      <div
        ref={containerRef}
        aria-label={mode === "signup" ? "Sign up with Google" : "Sign in with Google"}
        aria-busy={!ready || busy}
        className="relative flex min-h-11 w-full items-center justify-center overflow-hidden rounded-xl [&>div]:!w-full [&_iframe]:mx-auto"
      />
      {!ready ? (
        <div className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface text-sm font-medium text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Loading Google Sign-In…
        </div>
      ) : null}
      {ready ? (
        <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
          {mode === "signup"
            ? "Google sign-up creates this account with the role you picked above."
            : "Use the Google account linked to your Vonmed profile."}
        </p>
      ) : null}
    </div>
  );
}
