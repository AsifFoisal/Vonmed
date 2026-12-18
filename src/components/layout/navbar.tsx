"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  LayoutDashboard,
  CalendarCheck,
  UserCog,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { VonmedLogo } from "@/components/brand/vonmed-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  cn,
  getRoleAppointmentsPath,
  getRoleDashboardPath,
} from "@/lib/utils";
import type { Role } from "@/types/vonmed";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Specialists", href: "/doctors" },
  { label: "Departments", href: "/#departments" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "AI Assistant", href: "/ai-assistant" },
];

function getRoleMeta(role: Role) {
  switch (role) {
    case "admin":
      return {
        label: "Admin",
        className:
          "border-violet-500/30 bg-violet-500/12 text-violet-700 dark:text-violet-300",
      };
    case "operator":
      return {
        label: "Doctor",
        className:
          "border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300",
      };
    case "user":
    default:
      return {
        label: "Patient",
        className:
          "border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
      };
  }
}

export function Navbar() {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const roleMeta = user ? getRoleMeta(user.role) : null;
  const dashboardHref = getRoleDashboardPath(user?.role);
  const roleQueue = getRoleAppointmentsPath(user?.role);
  const initials =
    user?.name
      ?.split(" ")
      .map((s) => s[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "VM";

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-all duration-200",
        scrolled
          ? "border-border bg-surface/90 shadow-[0_4px_20px_rgba(15,23,42,0.05)] backdrop-blur-md"
          : "border-border/70 bg-surface/80 backdrop-blur-sm"
      )}
    >
      <div className="mx-auto flex h-[72px] max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <VonmedLogo href="/" />
        </div>

        {/* Desktop Nav */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-1.5 lg:flex xl:gap-2"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href.startsWith("/#")
                  ? false
                  : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-[14px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 xl:px-5",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                    : "bg-elevated text-foreground hover:-translate-y-px hover:bg-primary/10 hover:text-primary"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />

          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-full bg-elevated" />
          ) : user && roleMeta ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-elevated/70 px-2 py-1.5 text-left transition-colors hover:bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <Avatar className="h-7 w-7">
                    <AvatarImage src={user.image} alt={user.name} />
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <span className="hidden max-w-[110px] truncate text-sm font-medium text-foreground sm:inline">
                    {user.name.split(" ")[0]}
                  </span>
                  <Badge
                    className={cn(
                      "hidden px-2 py-0 text-[11px] sm:inline-flex",
                      roleMeta.className
                    )}
                  >
                    {roleMeta.label}
                  </Badge>
                  <ChevronDown className="h-3.5 w-3.5 text-muted" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60 rounded-2xl">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {user.name}
                      </p>
                      <Badge className={cn("text-[10px]", roleMeta.className)}>
                        {roleMeta.label}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={dashboardHref}>
                    <LayoutDashboard className="h-4 w-4 text-primary" />
                    Dashboard
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href={roleQueue.href}>
                    <CalendarCheck className="h-4 w-4 text-primary" />
                    {roleQueue.label}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/profile">
                    <UserCog className="h-4 w-4 text-primary" />
                    Profile Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => logout()}
                  className="text-danger focus:bg-danger/10 focus:text-danger"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center rounded-full bg-elevated px-2 py-1.5 sm:flex">
              <Link
                href="/login"
                className="rounded-full px-4 py-1.5 text-[14px] font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                Log in
              </Link>
              <span aria-hidden="true" className="h-4 w-px bg-border" />
              <Link
                href="/register"
                className="rounded-full px-4 py-1.5 text-[14px] font-medium text-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              >
                Sign up
              </Link>
            </div>
          )}

          {/* Mobile Drawer Trigger */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="h-10 w-10 rounded-full bg-elevated text-foreground hover:bg-primary/10 hover:text-primary lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Menu Slide-down */}
      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 pb-5 pt-3 shadow-lg lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            {NAV_LINKS.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : !item.href.startsWith("/#") &&
                    pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-elevated"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          {!user && (
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4">
              <Button variant="outline" asChild>
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  Log in
                </Link>
              </Button>
              <Button asChild>
                <Link href="/register" onClick={() => setMobileOpen(false)}>
                  Sign up
                </Link>
              </Button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
