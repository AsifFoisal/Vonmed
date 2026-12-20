"use client";

import { useEffect, useState } from "react";
import { VonmedLoader } from "@/components/brand/vonmed-loader";

/** Keep the startup screen up long enough for the full logo animation to land. */
const MIN_VISIBLE_MS = 1800;
/** Never let a slow asset hold the site hostage. */
const MAX_VISIBLE_MS = 5000;
const FADE_OUT_MS = 300;

type Phase = "visible" | "leaving" | "hidden";

/**
 * Startup loading screen shown once when the site is first visited. The root
 * layout stays mounted across App Router navigations, so this splash plays on
 * initial load only and never replays on redirects or client-side navigation.
 */
export function SiteBootLoader() {
  const [phase, setPhase] = useState<Phase>("visible");

  useEffect(() => {
    let cancelled = false;
    let scheduled = false;
    const shownAt = performance.now();
    let hideTimer: number | undefined;
    let removeTimer: number | undefined;
    let maxTimer: number | undefined;

    const beginLeaving = () => {
      if (cancelled || scheduled) return;
      scheduled = true;
      if (maxTimer !== undefined) window.clearTimeout(maxTimer);
      const elapsed = performance.now() - shownAt;
      hideTimer = window.setTimeout(
        () => {
          if (cancelled) return;
          setPhase("leaving");
          removeTimer = window.setTimeout(() => {
            if (!cancelled) setPhase("hidden");
          }, FADE_OUT_MS);
        },
        Math.max(0, MIN_VISIBLE_MS - elapsed)
      );
    };

    const dismiss = () => beginLeaving();

    if (document.readyState === "complete") {
      dismiss();
    } else {
      window.addEventListener("load", dismiss, { once: true });
      maxTimer = window.setTimeout(dismiss, MAX_VISIBLE_MS);
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", dismiss);
      if (maxTimer !== undefined) window.clearTimeout(maxTimer);
      if (hideTimer !== undefined) window.clearTimeout(hideTimer);
      if (removeTimer !== undefined) window.clearTimeout(removeTimer);
    };
  }, []);

  if (phase === "hidden") return null;

  return (
    <div
      aria-hidden={phase === "leaving"}
      className={`fixed inset-0 z-[300] flex items-center justify-center bg-background px-6 transition-opacity duration-300 ease-out ${
        phase === "leaving" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="w-full max-w-[360px]">
        <VonmedLoader label="Loading Vonmed" className="bg-transparent" />
      </div>
    </div>
  );
}
