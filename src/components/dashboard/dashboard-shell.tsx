"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Settings,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/brand/logo";
import { RoleBadge } from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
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
import {
  DASHBOARD_WORKSPACE,
  dashboardNavSections,
  findDashboardNavEntry,
  isDashboardNavActive,
  type DashboardNavItem,
  type DashboardNavSection,
} from "@/lib/dashboard-nav";
import { roleLabel } from "@/lib/roles";
import { cn } from "@/lib/utils";
import type { AuthUser, Role } from "@/types/api";

function SidebarNavLink({
  item,
  active,
  onNavigate,
}: {
  item: DashboardNavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      title={item.hint}
      className={cn(
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-ring/60",
        active
          ? "bg-primary/10 font-semibold text-primary"
          : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <Icon
        className={cn(
          "size-[18px] shrink-0 transition-colors",
          active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
        )}
        aria-hidden="true"
      />
      <span className="truncate">{item.label}</span>
      {active ? (
        <span className="ml-auto size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
      ) : null}
    </Link>
  );
}

function SidebarContent({
  role,
  sections,
  pathname,
  user,
  onNavigate,
  onLogout,
}: {
  role: Role;
  sections: DashboardNavSection[];
  pathname: string;
  user: AuthUser | null;
  onNavigate?: () => void;
  onLogout: () => void;
}) {
  const workspace = DASHBOARD_WORKSPACE[role];
  const WorkspaceIcon = workspace.icon;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
        <Link
          href="/"
          onClick={onNavigate}
          aria-label="Vonmed home"
          className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          <Logo markClassName="size-8" wordmarkClassName="text-xl" />
        </Link>
      </div>

      {/* Workspace identity */}
      <div className="shrink-0 px-4 pt-4">
        <div className="flex items-center gap-3 rounded-2xl border border-border/80 bg-background/70 p-3">
          <span
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
            aria-hidden="true"
          >
            <WorkspaceIcon className="size-[18px]" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold tracking-tight text-foreground">
              {workspace.label}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{workspace.tagline}</p>
          </div>
        </div>
      </div>

      {/* Primary navigation */}
      <nav
        aria-label={`${workspace.label} navigation`}
        className="thin-scrollbar flex-1 overflow-y-auto px-3 py-4"
      >
        <div className="space-y-5">
          {sections.map((section) => (
            <div key={section.title}>
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80">
                {section.title}
              </p>
              <ul className="space-y-1">
                {section.items.map((item) => (
                  <li key={item.href}>
                    <SidebarNavLink
                      item={item}
                      active={isDashboardNavActive(pathname, item.href, role)}
                      onNavigate={onNavigate}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      {/* Signed-in account */}
      {user ? (
        <div className="shrink-0 border-t border-border p-3">
          <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
            <UserAvatar src={user.image} name={user.name} className="size-9" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="shrink-0 text-muted-foreground hover:bg-danger/10 hover:text-danger"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </Button>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 px-2">
            <RoleBadge role={user.role} />
            <Link
              href="/"
              onClick={onNavigate}
              className="rounded-md text-[11px] font-medium text-muted-foreground underline-offset-4 outline-none transition-colors hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Back to vonmed.com
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Responsive dashboard chrome shared by the patient, doctor and admin
 * workspaces: fixed sidebar on desktop, sheet navigation + sticky top bar on
 * mobile, theme toggle and account menu everywhere.
 */
export function DashboardShell({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const sections = React.useMemo(
    () => dashboardNavSections(role, user?._id),
    [role, user?._id]
  );
  const currentEntry = findDashboardNavEntry(pathname, sections);
  const workspace = DASHBOARD_WORKSPACE[role];
  const currentLabel = currentEntry?.item.label ?? `${roleLabel(role)} dashboard`;

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
  };

  return (
    <div className="min-h-dvh bg-background">
      {/* Desktop sidebar */}
      <aside
        className="fixed inset-y-0 left-0 z-40 hidden w-[272px] flex-col border-r border-border bg-surface lg:flex"
        aria-label={`${workspace.label} sidebar`}
      >
        <SidebarContent
          role={role}
          sections={sections}
          pathname={pathname}
          user={user}
          onLogout={handleLogout}
        />
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          className="w-[min(19.5rem,88vw)] p-0"
          aria-describedby={undefined}
        >
          <SheetHeader className="sr-only">
            <SheetTitle>{workspace.label} navigation</SheetTitle>
            <SheetDescription>
              Navigate between sections of your Vonmed dashboard.
            </SheetDescription>
          </SheetHeader>
          <SidebarContent
            role={role}
            sections={sections}
            pathname={pathname}
            user={user}
            onNavigate={() => setMobileOpen(false)}
            onLogout={handleLogout}
          />
        </SheetContent>
      </Sheet>

      <div className="flex min-h-dvh flex-col lg:pl-[272px]">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 rounded-lg lg:hidden"
              aria-label="Open dashboard navigation"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-5" aria-hidden="true" />
            </Button>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate font-display text-base font-bold tracking-tight text-foreground lg:hidden">
                {currentLabel}
              </span>
              <div className="hidden items-center gap-2 text-sm lg:flex">
                <span className="text-muted-foreground">{workspace.label}</span>
                <ChevronRight
                  className="size-3.5 text-muted-foreground/70"
                  aria-hidden="true"
                />
                <span className="font-semibold text-foreground">{currentLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle className="size-9 rounded-lg" />
            {user ? (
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
                      className="size-8 ring-0"
                      textClassName="text-[10px]"
                    />
                    <span className="hidden max-w-[8.5rem] truncate text-sm font-semibold text-foreground sm:inline">
                      {user.name}
                    </span>
                    <ChevronDown
                      className="hidden size-3.5 text-muted-foreground sm:block"
                      aria-hidden="true"
                    />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-72 p-2">
                  <DropdownMenuLabel className="flex items-center gap-3 px-2 py-2 normal-case tracking-normal">
                    <UserAvatar src={user.image} name={user.name} className="size-10" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-foreground">
                        {user.name}
                      </span>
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
                    <Link href="/profile">
                      <Settings aria-hidden="true" />
                      Profile settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href={workspace.rootHref}>
                      <UserRound aria-hidden="true" />
                      Workspace overview
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/">
                      <ChevronRight aria-hidden="true" />
                      Public website
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={(event) => {
                      event.preventDefault();
                      handleLogout();
                    }}
                    className="text-danger focus:bg-danger/10 focus:text-danger [&_svg]:text-danger"
                  >
                    <LogOut aria-hidden="true" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <span
                className="skeleton inline-block size-9 rounded-full"
                aria-hidden="true"
              />
            )}
          </div>
        </header>

        {/* Page content */}
        <main id="main-content" className="flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9">
          <div className="mx-auto w-full max-w-[1120px]">{children}</div>
        </main>

        <footer className="border-t border-border/70 px-4 py-4 text-center text-[11px] leading-relaxed text-muted-foreground sm:px-6 lg:px-8">
          Vonmed is not a medical provider. In a medical emergency call 999 immediately.
        </footer>
      </div>
    </div>
  );
}
