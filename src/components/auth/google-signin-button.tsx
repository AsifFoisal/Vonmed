"use client";

import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Role } from "@/types/vonmed";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: {
            client_id: string;
            callback: (res: { credential?: string }) => void;
          }) => void;
          renderButton: (
            el: HTMLElement,
            opts: Record<string, string | number>
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInButtonProps {
  role?: Role;
  onCredential: (credential: string) => Promise<void>;
  disabled?: boolean;
}

export function GoogleSignInButton({
  onCredential,
  disabled,
}: GoogleSignInButtonProps) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);

  useEffect(() => {
    if (!clientId) return;

    const initGis = () => {
      if (!window.google?.accounts?.id || !containerRef.current) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (res) => {
          if (res.credential) {
            void onCredential(res.credential);
          } else {
            toast.error("Google sign-in did not return a credential.");
          }
        },
      });
      containerRef.current.innerHTML = "";
      window.google.accounts.id.renderButton(containerRef.current, {
        theme: "outline",
        size: "large",
        width: 340,
        text: "continue_with",
        shape: "pill",
      });
      setScriptLoaded(true);
    };

    if (window.google?.accounts?.id) {
      initGis();
      return;
    }

    const existing = document.getElementById("google-gis-script");
    if (!existing) {
      const script = document.createElement("script");
      script.id = "google-gis-script";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = initGis;
      document.body.appendChild(script);
    } else {
      existing.addEventListener("load", initGis);
      return () => existing.removeEventListener("load", initGis);
    }
  }, [clientId, onCredential]);

  return (
    <div className="space-y-1.5">
      <div
        ref={containerRef}
        className={clientId ? "flex justify-center overflow-hidden" : "hidden"}
      />
      {(!clientId || !scriptLoaded) && (
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={() => {
            if (!clientId) {
              toast.info(
                "Configure NEXT_PUBLIC_GOOGLE_CLIENT_ID in your environment to enable Google Identity Services."
              );
            }
          }}
          className="w-full"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
            />
          </svg>
          {clientId ? "Loading Google Sign-In…" : "Continue with Google"}
        </Button>
      )}
    </div>
  );
}
