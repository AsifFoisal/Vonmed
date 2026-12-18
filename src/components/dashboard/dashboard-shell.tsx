"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  CalendarCheck,
  CreditCard,
  Heart,
  CalendarDays,
  Users,
  BarChart3,
  ShieldCheck,
  UserCog,
  Layers,
  Receipt,
  ClipboardList,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  Settings,
} from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import { VonmedLogo } from "@/components/brand/vonmed-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Role } from "@/types/vonmed";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  user: [
    { label: "Overview", href: "/dashboard/patient", icon: LayoutDashboard },
    {
      label: "My Appointments",
      href: "/dashboard/patient/appointments",
      icon: CalendarCheck,
    },
    {
      label: "Payment History",
      href: "/dashboard/patient/payments",
      icon: CreditCard,
    },
    {
      label: "Saved Specialists",
      href: "/dashboard/patient/saved",
      icon: Heart,
    },
  ],
  operator: [
    { label: "Overview", href: "/dashboard/operator", icon: LayoutDashboard },
    {
      label: "Manage Schedule",
      href: "/dashboard/operator/schedule",
      icon: CalendarDays,
    },
    {
      label: "My Patients Queue",
      href: "/dashboard/operator/patients",
      icon: Users,
    },
    {
      label: "Analytics & Earnings",
      href: "/dashboard/operator/earnings",
      icon: BarChart3,
    },
  ],
  admin: [
    { label: "Global Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    {
      label: "Doctor Verification",
      href: "/dashboard/admin/doctors",
      icon: ShieldCheck,
    },
    { label: "User Management", href: "/dashboard/admin/users", icon: UserCog },
    {
      label: "Departments",
      href: "/dashboard/admin/departments",
      icon: Layers,
    },
    {
      label: "All Bookings",
      href: "/dashboard/admin/appointments",
      icon: ClipboardList,
    },
    {
      label: "Transaction Audit",
      href: "/dashboard/admin/transactions",
      icon: Receipt,
    },
  ],
};

export function DashboardShell({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const items = NAV_BY_ROLE[role];
  const currentItem =
    items.find((it) => it.href === pathname) ??
    items.find((it) => pathname.startsWith(it.href) && it.href !== `/dashboard/${role === "user" ? "patient" : role}`) ??
    items[0];

  const roleLabel =
    role === "admin"
      ? "Admin Console"
      : role === "operator"
      ? "Specialist Portal"
      : "Patient Portal";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 pb-6">
          <VonmedLogo href="/" />
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-muted hover:bg-elevated lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          {roleLabel}
        </p>

        <nav aria-label="Dashboard sidebar" className="space-y-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted hover:bg-elevated/60 hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-border pt-4 space-y-1">
          <Link
            href="/profile"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted hover:bg-elevated/60 hover:text-foreground"
          >
            <Settings className="h-4 w-4" />
            Profile Settings
          </Link>
          <Link
            href="/doctors"
            onClick={() => setMobileOpen(false)}
            className="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-muted hover:bg-elevated/60 hover:text-foreground"
          >
            <span>Browse Specialists</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <Button
          type="button"
          variant="ghost"
          onClick={() => logout()}
          className="w-full justify-start text-danger hover:bg-danger/10 hover:text-danger"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-surface lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Sheet Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-border bg-surface shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Open dashboard menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                {roleLabel}
              </p>
              <h1 className="truncate font-display text-base font-bold text-foreground sm:text-lg">
                {currentItem?.label || "Overview"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <ThemeToggle />
            {user && (
              <Link
                href="/profile"
                className="flex items-center gap-2.5 rounded-xl border border-border bg-background px-2.5 py-1.5 hover:bg-elevated/40"
              >
                <Avatar className="h-7 w-7">
                  <AvatarImage src={user.image} alt={user.name} />
                  <AvatarFallback>
                    {user.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden text-xs font-semibold text-foreground sm:inline">
                  {user.name.split(" ")[0]}
                </span>
                <Badge variant="secondary" className="hidden text-[10px] sm:inline-flex">
                  {role === "operator" ? "Doctor" : role === "user" ? "Patient" : "Admin"}
                </Badge>
              </Link>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
