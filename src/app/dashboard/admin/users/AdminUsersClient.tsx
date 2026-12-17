"use client";

import * as React from "react";
import {
  Ban,
  CheckCircle2,
  FilterX,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Pagination } from "@/components/common/pagination";
import { RoleBadge } from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ApiError, apiFetch } from "@/lib/api";
import { toastApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import type { AdminDoctorQuery } from "@/lib/query-types";
import { roleLabel } from "@/lib/roles";
import { cn, formatDateValue, formatNumber } from "@/lib/utils";
import type { AdminUser, AdminUsersResponse, Role } from "@/types/api";

const PAGE_SIZE = 8;

const ROLE_VALUES: readonly Role[] = ["user", "operator", "admin"];

type RoleFilter = "all" | Role;

const ROLE_FILTER_OPTIONS: Array<{ value: RoleFilter; label: string }> = [
  { value: "all", label: "All roles" },
  { value: "user", label: "Patients" },
  { value: "operator", label: "Doctors" },
  { value: "admin", label: "Admins" },
];

function isRole(value: string): value is Role {
  return (ROLE_VALUES as readonly string[]).includes(value);
}

function isRoleFilter(value: string): value is RoleFilter {
  return value === "all" || isRole(value);
}

function normalizeRole(value: unknown): Role {
  return value === "admin" || value === "operator" ? value : "user";
}

function buildAdminUsersPath(filters: AdminDoctorQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(filters.page));
  params.set("limit", String(filters.limit));
  if (filters.role) params.set("role", filters.role);
  if (filters.search) params.set("search", filters.search);
  return `/admin/users?${params.toString()}`;
}

function displayName(user: AdminUser): string {
  return user.name?.trim() || user.email?.trim() || "this user";
}

/* -------------------------------------------------------------------------- */
/* Row controls                                                                */
/* -------------------------------------------------------------------------- */

function UserRoleControl({
  user,
  role,
  disabled,
  isSelf,
  onRequestChange,
}: {
  user: AdminUser;
  role: Role;
  disabled: boolean;
  isSelf: boolean;
  onRequestChange: (user: AdminUser, nextRole: Role) => void;
}) {
  return (
    <Select
      value={role}
      onValueChange={(value) => {
        if (!isRole(value) || value === role) return;
        onRequestChange(user, value);
      }}
      disabled={disabled || isSelf}
    >
      <SelectTrigger
        className="h-9 w-[136px] rounded-lg text-xs font-semibold"
        aria-label={
          isSelf
            ? "You can't change your own role"
            : `Change role for ${displayName(user)}`
        }
        title={isSelf ? "You can't change your own role." : undefined}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {ROLE_VALUES.map((value) => (
          <SelectItem key={value} value={value}>
            {roleLabel(value)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function UserAccessButton({
  user,
  disabled,
  isSelf,
  pending,
  onRequestChange,
}: {
  user: AdminUser;
  disabled: boolean;
  isSelf: boolean;
  pending: boolean;
  onRequestChange: (user: AdminUser, nextSuspended: boolean) => void;
}) {
  if (user.isSuspended) {
    return (
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-9 rounded-lg"
        onClick={() => onRequestChange(user, false)}
        disabled={disabled || pending}
        aria-busy={pending || undefined}
        title={isSelf ? "You can't change your own access." : undefined}
      >
        {pending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        ) : (
          <RotateCcw className="size-4" aria-hidden="true" />
        )}
        Restore
      </Button>
    );
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="h-9 rounded-lg border-danger/25 text-danger hover:border-danger/40 hover:bg-danger/[0.06] hover:text-danger"
      onClick={() => onRequestChange(user, true)}
      disabled={disabled || isSelf}
      aria-busy={pending || undefined}
      title={isSelf ? "You can't suspend your own account." : undefined}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Ban className="size-4" aria-hidden="true" />
      )}
      Suspend
    </Button>
  );
}

function AccountStatusBadge({ suspended }: { suspended: boolean }) {
  return suspended ? (
    <span className="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-rose-500/25 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-semibold leading-5 text-rose-700 dark:border-rose-400/25 dark:text-rose-300">
      <Ban className="size-3" aria-hidden="true" />
      Suspended
    </span>
  ) : (
    <span className="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold leading-5 text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-300">
      <CheckCircle2 className="size-3" aria-hidden="true" />
      Active
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Skeleton                                                                    */
/* -------------------------------------------------------------------------- */

function UsersSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-card border border-border bg-surface shadow-card"
      aria-label="Loading user accounts"
    >
      <div className="hidden border-b border-border/70 bg-muted/30 px-5 py-3 md:flex md:items-center md:gap-4">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="ml-auto h-3 w-16" />
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-3 w-28" />
      </div>
      <ul className="divide-y divide-border/70">
        {Array.from({ length: 5 }).map((_, index) => (
          <li key={index} className="flex items-center gap-3.5 px-5 py-4">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-40 max-w-full" />
              <Skeleton className="h-3 w-56 max-w-full" />
            </div>
            <div className="hidden shrink-0 flex-col gap-2 sm:flex">
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-3 w-20" />
            </div>
            <div className="hidden shrink-0 gap-2 md:flex">
              <Skeleton className="h-9 w-[136px] rounded-lg" />
              <Skeleton className="h-9 w-24 rounded-lg" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

interface RoleChangeTarget {
  user: AdminUser;
  from: Role;
  to: Role;
}

interface SuspendTarget {
  user: AdminUser;
  nextSuspended: boolean;
}

export function AdminUsersClient() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();
  const currentUserId = currentUser?._id ?? null;

  const [roleFilter, setRoleFilter] = React.useState<RoleFilter>("all");
  const [searchInput, setSearchInput] = React.useState("");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 350);

  const filterKey = `${roleFilter}|${debouncedSearch}`;
  const [pageState, setPageState] = React.useState<{
    key: string;
    page: number;
  }>({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const [roleTarget, setRoleTarget] = React.useState<RoleChangeTarget | null>(
    null
  );
  const [suspendTarget, setSuspendTarget] =
    React.useState<SuspendTarget | null>(null);

  const filters = React.useMemo<AdminDoctorQuery>(() => {
    const next: AdminDoctorQuery = { page, limit: PAGE_SIZE };
    if (roleFilter !== "all") next.role = roleFilter;
    if (debouncedSearch) next.search = debouncedSearch;
    return next;
  }, [page, roleFilter, debouncedSearch]);

  const usersQuery = useQuery({
    queryKey: queryKeys.adminUsers(filters),
    queryFn: () => apiFetch<AdminUsersResponse>(buildAdminUsersPath(filters)),
    placeholderData: keepPreviousData,
  });

  const users = React.useMemo<AdminUser[]>(
    () => (Array.isArray(usersQuery.data?.users) ? usersQuery.data.users : []),
    [usersQuery.data]
  );

  const meta = usersQuery.data?.meta;
  const total = Number.isFinite(Number(meta?.total)) ? Number(meta?.total) : 0;
  const totalPages =
    Number.isFinite(Number(meta?.totalPages)) && Number(meta?.totalPages) > 0
      ? Number(meta?.totalPages)
      : 1;
  const currentPage =
    Number.isFinite(Number(meta?.page)) && Number(meta?.page) > 0
      ? Number(meta?.page)
      : page;

  const isLoading = usersQuery.isPending;
  const isError = usersQuery.isError;
  const isRefreshing = usersQuery.isFetching && !usersQuery.isPending;
  const hasFilters = roleFilter !== "all" || debouncedSearch.length > 0;

  const invalidateRelated = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin"] }),
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics("admin") }),
      queryClient.invalidateQueries({ queryKey: ["doctors"] }),
      queryClient.invalidateQueries({ queryKey: ["doctor"] }),
    ]);
  };

  const roleMutation = useMutation({
    mutationFn: (input: { user: AdminUser; role: Role }) =>
      apiFetch<unknown>(
        `/admin/users/${encodeURIComponent(input.user._id)}/role`,
        {
          method: "PATCH",
          body: { role: input.role },
        }
      ),
  });

  const suspendMutation = useMutation({
    mutationFn: (input: { user: AdminUser; isSuspended: boolean }) =>
      apiFetch<unknown>(
        `/admin/users/${encodeURIComponent(input.user._id)}/suspend`,
        {
          method: "PATCH",
          body: { isSuspended: input.isSuspended },
        }
      ),
  });

  const rolePending = roleMutation.isPending;
  const suspendPending = suspendMutation.isPending;
  const pendingRoleUserId = rolePending ? roleMutation.variables?.user._id : null;
  const pendingSuspendUserId = suspendPending
    ? suspendMutation.variables?.user._id
    : null;

  const clearFilters = () => {
    setRoleFilter("all");
    setSearchInput("");
  };

  const handlePageChange = (nextPage: number) => {
    setPageState({
      key: filterKey,
      page: Math.min(Math.max(1, nextPage), totalPages),
    });
  };

  const handleRoleFilterChange = (value: string) => {
    if (!isRoleFilter(value)) return;
    setRoleFilter(value);
  };

  const requestRoleChange = (user: AdminUser, nextRole: Role) => {
    const from = normalizeRole(user.role);
    if (nextRole === from) return;
    setRoleTarget({ user: { ...user, role: from }, from, to: nextRole });
  };

  const confirmRoleChange = async () => {
    if (!roleTarget || rolePending) return;
    const { user, to } = roleTarget;
    if (currentUserId && user._id === currentUserId) {
      toast.error("You can't change your own role.");
      setRoleTarget(null);
      return;
    }
    try {
      await roleMutation.mutateAsync({ user, role: to });
      setRoleTarget(null);
      toast.success(
        `Role updated — ${displayName(user)} is now ${roleLabel(to)}.`
      );
      await invalidateRelated();
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      toastApiError(
        error,
        "We couldn't update this user's role. Please try again."
      );
    }
  };

  const confirmSuspendChange = async () => {
    if (!suspendTarget || suspendPending) return;
    const { user, nextSuspended } = suspendTarget;
    if (currentUserId && user._id === currentUserId) {
      toast.error("You can't change your own account access.");
      setSuspendTarget(null);
      return;
    }
    try {
      await suspendMutation.mutateAsync({ user, isSuspended: nextSuspended });
      setSuspendTarget(null);
      toast.success(
        nextSuspended
          ? `${displayName(user)} has been suspended and can no longer sign in.`
          : `${displayName(user)}'s account has been restored.`
      );
      await invalidateRelated();
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      toastApiError(
        error,
        nextSuspended
          ? "We couldn't suspend this account. Please try again."
          : "We couldn't restore this account. Please try again."
      );
    }
  };

  let resultSummary = "Loading user accounts…";
  if (!isLoading && !isError) {
    if (total === 0 || users.length === 0) {
      resultSummary = hasFilters
        ? "No accounts match the selected filters"
        : "No accounts to show";
    } else {
      const first = (currentPage - 1) * PAGE_SIZE + 1;
      const last = Math.min(total, first + users.length - 1);
      resultSummary = `Showing ${formatNumber(first)}–${formatNumber(
        last
      )} of ${formatNumber(total)} account${total === 1 ? "" : "s"}`;
      if (roleFilter !== "all") {
        resultSummary += ` · ${roleLabel(roleFilter)}`;
      }
      if (debouncedSearch) {
        resultSummary += ` matching “${debouncedSearch}”`;
      }
    }
  }

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Accounts"
        title="Users & Roles"
        icon={Users}
        description="Search every Vonmed account, adjust roles between patients, doctors and admins, and suspend or restore access when needed."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => void usersQuery.refetch()}
            disabled={usersQuery.isFetching}
          >
            <RefreshCw
              className={cn("size-4", usersQuery.isFetching && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </Button>
        }
      />

      {/* Filters */}
      <section
        aria-label="Filter user accounts"
        className="mb-6 rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-end">
          <div className="space-y-2">
            <Label htmlFor="admin-user-search">Search accounts</Label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="admin-user-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by name or email…"
                maxLength={100}
                autoComplete="off"
                className="pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="admin-user-role">Account role</Label>
            <Select value={roleFilter} onValueChange={handleRoleFilterChange}>
              <SelectTrigger
                id="admin-user-role"
                aria-label="Filter by account role"
              >
                <SelectValue placeholder="All roles" />
              </SelectTrigger>
              <SelectContent>
                {ROLE_FILTER_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center md:justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              disabled={!hasFilters}
              className="h-10 rounded-xl"
            >
              <FilterX aria-hidden="true" />
              Clear filters
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5 text-xs text-muted-foreground">
          <p className="font-medium">{resultSummary}</p>
          {searchInput.trim() !== debouncedSearch ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
              Searching…
            </span>
          ) : null}
        </div>
      </section>

      {/* Results */}
      <section aria-labelledby="admin-users-heading" aria-busy={isRefreshing || undefined}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <h2
            id="admin-users-heading"
            className="font-display text-lg font-bold tracking-tight text-foreground"
          >
            Account directory
          </h2>
          {isRefreshing ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Updating…
            </span>
          ) : null}
        </div>

        {isError ? (
          <ErrorState
            title="We couldn't load user accounts"
            message="The account directory is temporarily unavailable. Please check your connection and try again."
            onRetry={() => void usersQuery.refetch()}
            retrying={usersQuery.isFetching}
          />
        ) : isLoading ? (
          <UsersSkeleton />
        ) : users.length === 0 ? (
          <EmptyState
            icon={hasFilters ? Users : UserCog}
            title={
              hasFilters
                ? "No accounts match these filters"
                : "No user accounts yet"
            }
            description={
              hasFilters
                ? "Try a different role or search term, or clear the filters to browse every registered account."
                : "Registered patients, doctors and administrators will appear here as soon as they create a Vonmed account."
            }
            action={
              hasFilters ? (
                <Button type="button" variant="outline" onClick={clearFilters}>
                  <FilterX aria-hidden="true" />
                  Clear filters
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void usersQuery.refetch()}
                >
                  <RefreshCw aria-hidden="true" />
                  Check again
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-hidden rounded-card border border-border bg-surface shadow-card md:block">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableHead scope="col" className="w-[34%] px-5">
                        Account
                      </TableHead>
                      <TableHead scope="col" className="px-4">
                        Role
                      </TableHead>
                      <TableHead scope="col" className="px-4">
                        Status
                      </TableHead>
                      <TableHead scope="col" className="px-4">
                        Joined
                      </TableHead>
                      <TableHead scope="col" className="px-5 text-right">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => {
                      const role = normalizeRole(user.role);
                      const isSelf = Boolean(
                        currentUserId && user._id === currentUserId
                      );
                      const rowBusy =
                        pendingRoleUserId === user._id ||
                        pendingSuspendUserId === user._id;
                      const anyPending = rolePending || suspendPending;
                      return (
                        <TableRow
                          key={user._id}
                          className={cn(
                            "align-middle",
                            rowBusy && "bg-primary/[0.03]"
                          )}
                        >
                          <TableCell className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <UserAvatar
                                src={user.image}
                                name={user.name || user.email}
                                className="size-10"
                                textClassName="text-xs"
                                sizes="80px"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="truncate text-sm font-semibold text-foreground">
                                    {user.name || "Unnamed account"}
                                  </p>
                                  {isSelf ? (
                                    <span className="inline-flex shrink-0 items-center rounded-full border border-primary/25 bg-primary/[0.07] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                                      You
                                    </span>
                                  ) : null}
                                </div>
                                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                  {user.email || "No email on file"}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="px-4 py-4">
                            <RoleBadge role={role} />
                          </TableCell>
                          <TableCell className="px-4 py-4">
                            <AccountStatusBadge
                              suspended={Boolean(user.isSuspended)}
                            />
                          </TableCell>
                          <TableCell className="whitespace-nowrap px-4 py-4 text-xs text-muted-foreground">
                            {formatDateValue(user.createdAt, "d MMM yyyy")}
                          </TableCell>
                          <TableCell className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <UserRoleControl
                                user={user}
                                role={role}
                                disabled={anyPending}
                                isSelf={isSelf}
                                onRequestChange={requestRoleChange}
                              />
                              <UserAccessButton
                                user={user}
                                disabled={anyPending}
                                isSelf={isSelf}
                                pending={pendingSuspendUserId === user._id}
                                onRequestChange={(target, nextSuspended) =>
                                  setSuspendTarget({
                                    user: { ...target, role },
                                    nextSuspended,
                                  })
                                }
                              />
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Mobile cards */}
            <ul className="space-y-3 md:hidden">
              {users.map((user) => {
                const role = normalizeRole(user.role);
                const isSelf = Boolean(
                  currentUserId && user._id === currentUserId
                );
                const anyPending = rolePending || suspendPending;
                return (
                  <li
                    key={user._id}
                    className="rounded-card border border-border bg-surface p-4 shadow-card"
                  >
                    <div className="flex items-start gap-3">
                      <UserAvatar
                        src={user.image}
                        name={user.name || user.email}
                        className="size-10"
                        textClassName="text-xs"
                        sizes="80px"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {user.name || "Unnamed account"}
                          </p>
                          {isSelf ? (
                            <span className="inline-flex shrink-0 items-center rounded-full border border-primary/25 bg-primary/[0.07] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                              You
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {user.email || "No email on file"}
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          <RoleBadge role={role} />
                          <AccountStatusBadge
                            suspended={Boolean(user.isSuspended)}
                          />
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 text-[11px] text-muted-foreground">
                      Joined {formatDateValue(user.createdAt, "d MMM yyyy")}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/70 pt-3.5">
                      <UserRoleControl
                        user={user}
                        role={role}
                        disabled={anyPending}
                        isSelf={isSelf}
                        onRequestChange={requestRoleChange}
                      />
                      <UserAccessButton
                        user={user}
                        disabled={anyPending}
                        isSelf={isSelf}
                        pending={pendingSuspendUserId === user._id}
                        onRequestChange={(target, nextSuspended) =>
                          setSuspendTarget({
                            user: { ...target, role },
                            nextSuspended,
                          })
                        }
                      />
                    </div>
                  </li>
                );
              })}
            </ul>

            {totalPages > 1 ? (
              <div className="mt-6 flex flex-col items-center gap-2.5">
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  disabled={isRefreshing}
                />
                <p className="text-[11px] text-muted-foreground">
                  Page {currentPage} of {totalPages} · {formatNumber(total)}{" "}
                  account{total === 1 ? "" : "s"} in this view
                </p>
              </div>
            ) : null}
          </>
        )}
      </section>

      <p className="mt-6 flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <ShieldAlert
          className="mt-0.5 size-4 shrink-0 text-primary"
          aria-hidden="true"
        />
        <span>
          Role changes take effect immediately. Suspending an account signs the
          user out and blocks future sign-ins without deleting their
          appointments, payments or records. You can&apos;t change your own role
          or suspend the account you&apos;re signed in with.
        </span>
      </p>

      {/* Role change confirmation */}
      <AlertDialog
        open={Boolean(roleTarget)}
        onOpenChange={(open) => {
          if (!open && !rolePending) setRoleTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Change role to {roleTarget ? roleLabel(roleTarget.to) : ""}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {roleTarget ? (
                <>
                  {displayName(roleTarget.user)} will move from{" "}
                  <span className="font-semibold text-foreground">
                    {roleLabel(roleTarget.from)}
                  </span>{" "}
                  to{" "}
                  <span className="font-semibold text-foreground">
                    {roleLabel(roleTarget.to)}
                  </span>
                  . Their dashboard and permissions update immediately.
                  {roleTarget.to === "operator" ? (
                    <>
                      {" "}
                      Doctor accounts stay out of public search until their
                      credentials are approved, and their profile details should
                      be completed from Profile → Professional credentials.
                    </>
                  ) : null}
                </>
              ) : (
                "The account's dashboard and permissions will update immediately."
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={rolePending}>Cancel</AlertDialogCancel>
            <Button
              type="button"
              onClick={() => void confirmRoleChange()}
              disabled={rolePending}
              aria-busy={rolePending || undefined}
            >
              {rolePending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Updating role…
                </>
              ) : (
                <>
                  <UserCog className="size-4" aria-hidden="true" />
                  Yes, change role
                </>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Suspend / restore confirmation */}
      <AlertDialog
        open={Boolean(suspendTarget)}
        onOpenChange={(open) => {
          if (!open && !suspendPending) setSuspendTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {suspendTarget?.nextSuspended
                ? `Suspend ${displayName(suspendTarget.user)}'s account?`
                : `Restore ${suspendTarget ? displayName(suspendTarget.user) : "this"}'s account?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {suspendTarget?.nextSuspended
                ? "They will be signed out and blocked from signing in until you restore the account. Their existing appointments, payments and records are kept."
                : "They will be able to sign in again with their existing role and credentials straight away."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {suspendTarget?.nextSuspended &&
          suspendTarget.user.role === "operator" ? (
            <Alert variant="destructive">
              <Ban aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <AlertTitle>This is a doctor account</AlertTitle>
                <AlertDescription>
                  Suspending blocks access to the doctor workspace, schedule and
                  patient records right away. If the concern is only their
                  public listing, consider updating verification instead.
                </AlertDescription>
              </div>
            </Alert>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={suspendPending}>
              Cancel
            </AlertDialogCancel>
            {suspendTarget?.nextSuspended ? (
              <Button
                type="button"
                variant="destructive"
                onClick={() => void confirmSuspendChange()}
                disabled={suspendPending}
                aria-busy={suspendPending || undefined}
              >
                {suspendPending ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Suspending…
                  </>
                ) : (
                  <>
                    <Ban className="size-4" aria-hidden="true" />
                    Yes, suspend account
                  </>
                )}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => void confirmSuspendChange()}
                disabled={suspendPending}
                aria-busy={suspendPending || undefined}
              >
                {suspendPending ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Restoring…
                  </>
                ) : (
                  <>
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Yes, restore account
                  </>
                )}
              </Button>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
