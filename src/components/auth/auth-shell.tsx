import Link from "next/link";
import type { ReactNode } from "react";
import { VonmedLogo } from "@/components/brand/vonmed-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";

interface AuthShellProps {
  mode: "login" | "register";
  children: ReactNode;
  contentClassName?: string;
}

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Doctors", href: "/doctors" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

/**
 * Shared frame for the sign-in and sign-up screens: a soft blue backdrop, a
 * quiet off-white card, and two halftone-dot artworks that echo the reference.
 */
export function AuthShell({
  mode,
  children,
  contentClassName,
}: AuthShellProps) {
  const isLogin = mode === "login";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#d6e8f2] p-3 sm:p-5 lg:p-7 dark:bg-[#050b13]">
      {/* Ambient blue gradient outside the card */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-40 -top-48 h-[560px] w-[560px] rounded-full bg-[#f2f7e8]/90 blur-[110px] dark:bg-[#0d2732]/70" />
        <div className="absolute -right-32 -top-24 h-[640px] w-[640px] rounded-full bg-[#7db8dc]/70 blur-[120px] dark:bg-[#0a3452]/70" />
        <div className="absolute -bottom-56 left-1/2 h-[520px] w-[980px] -translate-x-1/2 rounded-full bg-[#2b7cab]/55 blur-[120px] dark:bg-[#062238]" />
        <div className="absolute inset-0 bg-[linear-gradient(118deg,rgba(255,255,255,0.42),transparent_40%,rgba(21,92,138,0.16))] dark:bg-[linear-gradient(118deg,rgba(255,255,255,0.04),transparent_40%,rgba(30,120,180,0.12))]" />
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-1.5rem)] w-full max-w-[1380px] flex-col overflow-hidden rounded-[20px] border border-white/70 bg-[#f4f5f7] shadow-[0_36px_90px_-24px_rgba(20,63,91,0.45)] sm:min-h-[calc(100vh-2.5rem)] sm:rounded-[24px] dark:border-white/10 dark:bg-[#0c1522] dark:shadow-[0_36px_90px_-24px_rgba(0,0,0,0.75)]">
        <header className="relative z-30 flex h-[68px] items-center justify-between gap-4 border-b border-black/[0.055] px-5 sm:px-8 lg:px-10 dark:border-white/[0.07]">
          <VonmedLogo href="/" />

          <nav className="hidden items-center gap-7 text-[13px] font-medium text-[#5d6673] lg:flex dark:text-[#9aa8c2]">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-[#12151a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 dark:hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href={isLogin ? "/register" : "/login"}
              className="inline-flex h-9 items-center justify-center rounded-[8px] bg-[#14171c] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#2a2f37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f5f7] dark:bg-white dark:text-[#10141a] dark:hover:bg-[#dbe4f2] dark:focus-visible:ring-offset-[#0c1522]"
            >
              {isLogin ? "Get started" : "Sign in"}
            </Link>
          </div>
        </header>

        <main className="relative flex flex-1 items-center justify-center px-4 py-7 sm:px-8 sm:py-9">
          <AuthDotArt />
          <div className={cn("relative z-20 w-full", contentClassName)}>
            {children}
          </div>
        </main>

        <footer className="relative z-20 flex items-center justify-between gap-4 px-5 pb-5 text-[11px] text-[#8b93a0] sm:px-8 lg:px-10 dark:text-[#6b7a91]">
          <span>© 2026 Vonmed Healthcare</span>
          <span>Emergency: 999</span>
        </footer>
      </div>
    </div>
  );
}

function AuthDotArt() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden overflow-hidden sm:block"
    >
      <svg
        viewBox="0 0 360 820"
        preserveAspectRatio="xMinYMid slice"
        className="absolute inset-y-0 left-0 h-full w-[23%] min-w-[170px] max-w-[330px] text-[#161a20] opacity-60 mix-blend-multiply dark:text-[#dbe6f5] dark:opacity-25 dark:mix-blend-screen"
        fill="none"
      >
        <defs>
          <pattern
            id="auth-left-dots"
            width="7.5"
            height="7.5"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1.4" cy="1.4" r="1.05" fill="currentColor" />
          </pattern>
          <pattern
            id="auth-left-dense"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1.1" cy="1.1" r="1.35" fill="currentColor" />
          </pattern>
        </defs>

        <path
          d="M-90 96C-20 62 58 76 84 124C108 168 64 202 74 244C84 286 148 278 142 326C136 374 58 376 68 424C78 472 152 466 146 514C140 560 66 574 76 622C84 662 138 676 130 722C124 758 80 780-90 790Z"
          fill="url(#auth-left-dots)"
        />
        <path
          d="M-4 176C34 154 78 162 82 190C86 218 50 230 22 224C0 219-12 204-12 190Z"
          fill="url(#auth-left-dense)"
          opacity="0.9"
        />
        <path
          d="M22 322C58 304 112 312 112 344C112 376 70 386 42 376C20 368 8 352 8 338Z"
          fill="url(#auth-left-dense)"
          opacity="0.9"
        />
        <path
          d="M-8 522C30 502 88 510 90 540C92 572 50 584 20 574C-4 566-14 548-14 536Z"
          fill="url(#auth-left-dense)"
          opacity="0.9"
        />
        <path
          d="M16 664C48 648 94 654 96 680C98 708 62 718 38 710C16 702 4 690 4 676Z"
          fill="url(#auth-left-dense)"
          opacity="0.9"
        />

        <g fill="currentColor" opacity="0.45">
          <circle cx="126" cy="208" r="1.5" />
          <circle cx="141" cy="228" r="1" />
          <circle cx="116" cy="250" r="1.2" />
          <circle cx="131" cy="404" r="1.4" />
          <circle cx="150" cy="430" r="1" />
          <circle cx="112" cy="452" r="1.2" />
          <circle cx="128" cy="606" r="1.4" />
          <circle cx="148" cy="632" r="1" />
          <circle cx="111" cy="656" r="1.2" />
        </g>
      </svg>

      <svg
        viewBox="0 0 360 820"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-y-0 right-0 h-full w-[24%] min-w-[180px] max-w-[350px] text-[#161a20] opacity-60 mix-blend-multiply dark:text-[#dbe6f5] dark:opacity-25 dark:mix-blend-screen"
        fill="none"
      >
        <defs>
          <pattern
            id="auth-right-dots"
            width="7.5"
            height="7.5"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1.4" cy="1.4" r="1.05" fill="currentColor" />
          </pattern>
          <pattern
            id="auth-right-dense"
            width="5"
            height="5"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1.1" cy="1.1" r="1.35" fill="currentColor" />
          </pattern>
        </defs>

        <path
          d="M450 58C360 24 268 50 252 106C238 154 302 180 288 224C274 268 208 260 216 310C224 360 308 360 296 410C284 460 208 454 220 506C232 554 310 566 296 618C284 664 330 698 450 704Z"
          fill="url(#auth-right-dots)"
        />
        <path
          d="M302 150C266 128 220 136 214 166C208 196 244 208 274 200C296 194 310 178 310 164Z"
          fill="url(#auth-right-dense)"
          opacity="0.9"
        />
        <path
          d="M258 296C292 280 338 288 338 318C338 348 300 358 272 350C250 342 238 328 238 314Z"
          fill="url(#auth-right-dense)"
          opacity="0.9"
        />
        <path
          d="M320 472C282 452 236 460 232 490C228 520 266 532 296 524C318 518 332 502 332 488Z"
          fill="url(#auth-right-dense)"
          opacity="0.9"
        />
        <path
          d="M288 610C320 594 362 600 364 628C366 656 332 666 306 658C284 650 272 638 272 624Z"
          fill="url(#auth-right-dense)"
          opacity="0.9"
        />

        <g fill="currentColor" opacity="0.45">
          <circle cx="226" cy="186" r="1.5" />
          <circle cx="208" cy="208" r="1" />
          <circle cx="231" cy="232" r="1.2" />
          <circle cx="206" cy="384" r="1.4" />
          <circle cx="188" cy="410" r="1" />
          <circle cx="224" cy="432" r="1.2" />
          <circle cx="208" cy="570" r="1.4" />
          <circle cx="190" cy="596" r="1" />
          <circle cx="226" cy="620" r="1.2" />
        </g>
      </svg>
    </div>
  );
}
