"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatDateDisplay } from "@/lib/utils";
import type { AdminUser, PaginationMeta, Role } from "@/types/vonmed";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  const [pendingRoleChange, setPendingRoleChange] = useState<{
    user: AdminUser;
    newRole: Role;
  } | null>(null);
  const [pendingSuspend, setPendingSuspend] = useState<{
    user: AdminUser;
    nextSuspended: boolean;
  } | null>(null);

  const queryParams = new URLSearchParams();
  if (roleFilter !== "all") queryParams.set("role", roleFilter);
  if (search.trim()) queryParams.set("search", search.trim());
  queryParams.set("limit", "50");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin", "users", roleFilter, search],
    queryFn: () =>
      apiFetch<{ users: AdminUser[]; meta: PaginationMeta }>(
        `/admin/users?${queryParams.toString()}`
      ),
  });

  const roleMutation = useMutation({
    mutationFn: (payload: { id: string; role: Role }) =>
      apiFetch(`/admin/users/${payload.id}/role`, {
        method: "PATCH",
        body: { role: payload.role },
      }),
    onSuccess: () => {
      toast.success("User role updated.");
      setPendingRoleChange(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const suspendMutation = useMutation({
    mutationFn: (payload: { id: string; isSuspended: boolean }) =>
      apiFetch(`/admin/users/${payload.id}/suspend`, {
        method: "PATCH",
        body: { isSuspended: payload.isSuspended },
      }),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.isSuspended ? "User account suspended." : "User account reactivated."
      );
      setPendingSuspend(null);
      void queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const usersList = data?.users ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user name or email..."
            className="pl-9"
          />
        </div>

        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All roles" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            <SelectItem value="user">Patients</SelectItem>
            <SelectItem value="operator">Specialists</SelectItem>
            <SelectItem value="admin">Admins</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-72 rounded-2xl" />
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-muted">Unable to load users right now.</p>
          <Button variant="outline" className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : usersList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="font-display text-base font-semibold text-foreground">
            No users match these filters
          </p>
          <p className="mt-1 text-sm text-muted">
            Try a different search term or role filter.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => {
              setSearch("");
              setRoleFilter("all");
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="responsive-table w-full text-left text-sm">
              <thead className="border-b border-border bg-background/60 text-xs uppercase text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Joined</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Suspended
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {usersList.map((u) => {
                  const isSelf = u._id === currentUser?._id;
                  return (
                    <tr key={u._id}>
                      <td data-label="User" className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9">
                            <AvatarImage src={u.image} alt={u.name} />
                            <AvatarFallback>
                              {u.name.slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold text-foreground">
                              {u.name} {isSelf && "(You)"}
                            </p>
                            <p className="text-xs text-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td data-label="Role" className="px-4 py-3">
                        {isSelf ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="inline-block">
                                <Select value={u.role} disabled>
                                  <SelectTrigger className="h-8 w-32 text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="admin">Admin</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              You cannot change your own role
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <Select
                            value={u.role}
                            onValueChange={(newRole) => {
                              if (newRole !== u.role) {
                                setPendingRoleChange({
                                  user: u,
                                  newRole: newRole as Role,
                                });
                              }
                            }}
                          >
                            <SelectTrigger className="h-8 w-32 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">Patient</SelectItem>
                              <SelectItem value="operator">Doctor</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </td>

                      <td data-label="Status" className="px-4 py-3">
                        {u.isSuspended ? (
                          <Badge variant="danger">Suspended</Badge>
                        ) : (
                          <Badge variant="success">Active</Badge>
                        )}
                      </td>

                      <td data-label="Joined" className="px-4 py-3 text-xs text-muted">
                        {u.createdAt
                          ? formatDateDisplay(
                              u.createdAt.slice(0, 10),
                              "dd MMM yyyy"
                            )
                          : "—"}
                      </td>

                      <td data-label="Suspended" className="px-4 py-3 text-right">
                        {isSelf ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="inline-block">
                                <Switch checked={false} disabled />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>
                              Cannot suspend your own account
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <Switch
                            checked={u.isSuspended}
                            onCheckedChange={(checked) =>
                              setPendingSuspend({
                                user: u,
                                nextSuspended: checked,
                              })
                            }
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Role Change Confirmation */}
      <AlertDialog
        open={Boolean(pendingRoleChange)}
        onOpenChange={(open) => !open && setPendingRoleChange(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Change user role?</AlertDialogTitle>
            <AlertDialogDescription>
              Update {pendingRoleChange?.user.name}&apos;s role from{" "}
              <strong>{pendingRoleChange?.user.role}</strong> to{" "}
              <strong>{pendingRoleChange?.newRole}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                pendingRoleChange &&
                roleMutation.mutate({
                  id: pendingRoleChange.user._id,
                  role: pendingRoleChange.newRole,
                })
              }
            >
              Confirm Role Update
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Suspend Confirmation */}
      <AlertDialog
        open={Boolean(pendingSuspend)}
        onOpenChange={(open) => !open && setPendingSuspend(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingSuspend?.nextSuspended
                ? "Suspend user account?"
                : "Reactivate user account?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingSuspend?.nextSuspended
                ? `${pendingSuspend.user.name} will be immediately blocked from accessing Vonmed.`
                : `${pendingSuspend?.user.name} will regain full platform access.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className={
                pendingSuspend?.nextSuspended
                  ? "bg-danger hover:bg-danger/90"
                  : ""
              }
              onClick={() =>
                pendingSuspend &&
                suspendMutation.mutate({
                  id: pendingSuspend.user._id,
                  isSuspended: pendingSuspend.nextSuspended,
                })
              }
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
