"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Stethoscope,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserAvatar } from "@/components/common/user-avatar";
import { RoleBadge } from "@/components/common/status-badges";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { dashboardPathForRole } from "@/lib/roles";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/api";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/doctors", label: "Find Specialists" },
  { href: "/#departments", label: "Clinics & Departments" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/ai-assistant", label: "AI Health Assistant" },
] as const;

const ROLE_SHORTCUT: Record<Role, { label: string; href: string; icon: typeof CalendarDays }> = {
  user: { label: "My Appointments", href: "/dashboard/patient/appointments", icon: CalendarDays },
  operator: { label: "Schedule Queue", href: "/dashboard/operator/schedule", icon: CalendarDays },
  admin: { label: "Verification Queue", href: "/dashboard/admin/doctors", icon: ClipboardCheck },
};

function isLinkActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href.startsWith("/#")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const dashboardHref = user ? dashboardPathForRole(user.role) : "/login";
  const shortcut = user ? ROLE_SHORTCUT[user.role] : null;
  const ShortcutIcon = shortcut?.icon;

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b transition-[background-color,border-color,box-shadow] duration-300",
        scrolled
          ? "border-border/80 bg-background/85 shadow-[0_8px_30px_-20px_rgba(15,23,42,0.35)] backdrop-blur-xl"
          : "border-transparent bg-background/70 backdrop-blur-md"
      )}
    >
      <div className="container-page flex h-16 items-center justify-between gap-3 lg:h-[72px]">
        <Link
          href="/"
          className="shrink-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          aria-label="Vonmed home"
        >
          <Logo markClassName="size-8 sm:size-9" wordmarkClassName="text-xl sm:text-[1.4rem]" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 xl:flex">
          {NAV_LINKS.map((link) => {
            const active = isLinkActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  active
                    ? "bg-primary/[0.08] text-primary"
                    : "text-muted-foreground hover:bg-accent/70 hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <ThemeToggle className="size-9 rounded-lg sm:size-10" />

          {loading ? (
            <span
              className="skeleton inline-flex h-9 w-9 rounded-full sm:w-24"
              aria-hidden="true"
            />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-1.5 text-left shadow-xs outline-none transition-colors hover:border-primary/40 hover:bg-accent/70 focus-visible:ring-2 focus-visible:ring-ring/60 sm:pr-2.5"
                  aria-label={`Open account menu for ${user.name}`}
                >
                  <UserAvatar
                    src={user.image}
                    name={user.name}
                    className="size-7 ring-0"
                    textClassName="text-[10px]"
                  />
                  <span className="hidden max-w-[7.5rem] truncate text-sm font-semibold text-foreground sm:inline">
                    {user.name}
                  </span>
                  <RoleBadge role={user.role} className="hidden md:inline-flex" />
                  <ChevronDown className="hidden size-3.5 text-muted-foreground sm:block" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72 p-2">
                <DropdownMenuLabel className="flex items-center gap-3 px-2 py-2 normal-case tracking-normal">
                  <UserAvatar src={user.image} name={user.name} className="size-10" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
                    <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground">
                      {user.email}
                    </span>
                  </span>
                </DropdownMenuLabel>
                <div className="px-2 pb-2">
                  <RoleBadge role={user.role} />
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={dashboardHref}>
                    <LayoutDashboard aria-hidden="true" />
                    Dashboard
                  </Link>
                </DropdownMenuItem>
                {shortcut ? (
                  <DropdownMenuItem asChild>
                    <Link href={shortcut.href}>
                      {ShortcutIcon ? <ShortcutIcon aria-hidden="true" /> : null}
                      {shortcut.label}
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <Settings aria-hidden="true" />
                    Profile Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={(event) => {
                    event.preventDefault();
                    logout();
                  }}
                  className="text-danger focus:bg-danger/10 focus:text-danger [&_svg]:text-danger"
                >
                  <LogOut aria-hidden="true" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "hidden text-muted-foreground hover:text-foreground sm:inline-flex"
                )}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={cn(buttonVariants({ size: "sm" }), "px-3 sm:px-4")}
              >
                Register
              </Link>
            </>
          )}

          <Button
            variant="ghost"
            size="icon"
            className="size-9 rounded-lg xl:hidden"
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="right" className="w-[min(22rem,90vw)] p-0" aria-describedby={undefined}>
          <SheetHeader className="border-b border-border p-5">
            <SheetTitle className="sr-only">Vonmed navigation</SheetTitle>
            <SheetDescription className="sr-only">
              Browse Vonmed pages and access your account.
            </SheetDescription>
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="w-fit rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              aria-label="Vonmed home"
            >
              <Logo />
            </Link>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-3 py-4 thin-scrollbar">
            <nav aria-label="Mobile primary" className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const active = isLinkActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "rounded-xl px-3.5 py-3 text-[15px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                      active
                        ? "bg-primary/[0.08] text-primary"
                        : "text-foreground hover:bg-accent"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-5 border-t border-border pt-5">
              {user ? (
                <div className="space-y-1.5">
                  <div className="mb-3 flex items-center gap-3 rounded-xl bg-muted/60 p-3">
                    <UserAvatar src={user.image} name={user.name} className="size-10" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
                      <span className="mt-0.5 block"><RoleBadge role={user.role} /></span>
                    </span>
                  </div>
                  <Link
                    href={dashboardHref}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    <LayoutDashboard className="size-4 text-muted-foreground" aria-hidden="true" />
                    Dashboard
                  </Link>
                  {shortcut ? (
                    <Link
                      href={shortcut.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                    >
                      {ShortcutIcon ? (
                        <ShortcutIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                      ) : null}
                      {shortcut.label}
                    </Link>
                  ) : null}
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                  >
                    <Settings className="size-4 text-muted-foreground" aria-hidden="true" />
                    Profile Settings
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-danger transition-colors hover:bg-danger/10"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    Logout
                  </button>
                </div>
              ) : (
                <div className="grid gap-2.5">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
                  >
                    Login
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className={cn(buttonVariants({ size: "lg" }), "w-full")}
                  >
                    Register
                  </Link>
                  <Link
                    href="/register?role=operator"
                    onClick={() => setMobileOpen(false)}
                    className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/[0.07]"
                  >
                    <Stethoscope className="size-4" aria-hidden="true" />
                    Join as a specialist
                  </Link>
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
