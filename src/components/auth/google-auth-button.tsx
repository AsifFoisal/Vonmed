"use client";

import * as React from "react";
import Script from "next/script";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import "@/types/google";

const GSI_SRC = "https://accounts.google.com/gsi/client";

/** Four-colour Google "G" mark for the fallback trigger. */
function GoogleGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.86c2.26-2.08 3.58-5.15 3.58-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.86-3c-1.07.72-2.45 1.15-4.09 1.15-3.14 0-5.8-2.12-6.75-4.97H1.27v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.25 14.27a7.2 7.2 0 0 1 0-4.54v-3.1H1.27a12 12 0 0 0 0 10.74l3.98-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.6 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.27 6.63l3.98 3.1C6.2 6.88 8.86 4.76 12 4.76Z"
      />
    </svg>
  );
}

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
            <GoogleGlyph className="size-[18px]" />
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
