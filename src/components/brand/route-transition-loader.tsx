"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { VonmedLoader } from "@/components/brand/vonmed-loader";

/**
 * Keep the transition on screen long enough to be seen, even when the
 * destination route was prefetched and renders almost instantly.
 */
const MIN_VISIBLE_MS = 550;
/** Safety net so a cancelled or blocked navigation can never trap the overlay. */
const MAX_VISIBLE_MS = 6000;

/**
 * Global branded transition loader. Intercepts same-origin anchor clicks,
 * covers the viewport with the animated Vonmed heartbeat while the route
 * commits, then dismisses itself once history updates (after the minimum
 * display time). This makes the loader visible on every page navigation,
 * including fully prefetched static routes where `loading.tsx` never runs.
 */
export function RouteTransitionLoader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const visibleRef = useRef(false);
  const shownAtRef = useRef(0);
  const hideTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const hideRef = useRef<() => void>(() => {});

  useEffect(() => {
    const clearHideTimer = () => {
      if (hideTimerRef.current !== null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };

    const clearSafetyTimer = () => {
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current);
        safetyTimerRef.current = null;
      }
    };

    const finish = () => {
      clearSafetyTimer();
      visibleRef.current = false;
      setVisible(false);
    };

    const hide = () => {
      if (!visibleRef.current) return;
      const elapsed = Date.now() - shownAtRef.current;
      if (elapsed >= MIN_VISIBLE_MS) {
        clearHideTimer();
        finish();
        return;
      }
      if (hideTimerRef.current !== null) return;
      hideTimerRef.current = window.setTimeout(() => {
        hideTimerRef.current = null;
        finish();
      }, MIN_VISIBLE_MS - elapsed);
    };

    hideRef.current = hide;

    const show = () => {
      if (visibleRef.current) return;
      clearHideTimer();
      visibleRef.current = true;
      shownAtRef.current = Date.now();
      setVisible(true);
      clearSafetyTimer();
      safetyTimerRef.current = window.setTimeout(() => {
        safetyTimerRef.current = null;
        finish();
      }, MAX_VISIBLE_MS);
    };

    const onLocationChange = () => hide();

    const onDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      if (/^(mailto:|tel:|javascript:)/i.test(href)) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // Same path + query (for example an in-page hash link): nothing to load.
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      ) {
        return;
      }
      show();
    };

    const originalPushState = window.history.pushState;
    const originalReplaceState = window.history.replaceState;

    const patchedPushState: History["pushState"] = function (
      data,
      unused,
      url
    ) {
      originalPushState.call(window.history, data, unused, url);
      window.dispatchEvent(new Event("vonmed:locationchange"));
    };
    const patchedReplaceState: History["replaceState"] = function (
      data,
      unused,
      url
    ) {
      originalReplaceState.call(window.history, data, unused, url);
      window.dispatchEvent(new Event("vonmed:locationchange"));
    };

    window.history.pushState = patchedPushState;
    window.history.replaceState = patchedReplaceState;
    window.addEventListener("popstate", onLocationChange);
    window.addEventListener("vonmed:locationchange", onLocationChange);
    document.addEventListener("click", onDocumentClick, true);

    return () => {
      clearHideTimer();
      clearSafetyTimer();
      window.removeEventListener("popstate", onLocationChange);
      window.removeEventListener("vonmed:locationchange", onLocationChange);
      document.removeEventListener("click", onDocumentClick, true);
      window.history.pushState = originalPushState;
      window.history.replaceState = originalReplaceState;
    };
  }, []);

  // Any committed App Router pathname change also dismisses the overlay.
  useEffect(() => {
    hideRef.current();
  }, [pathname]);

  if (!visible) return null;

  return (
    <div
      aria-live="polite"
      className="fixed inset-0 z-[200] flex items-center justify-center bg-background/95 px-6 backdrop-blur-sm"
    >
      <div className="w-full max-w-[360px]">
        <VonmedLoader label="Loading page" className="bg-transparent" />
      </div>
    </div>
  );
}
