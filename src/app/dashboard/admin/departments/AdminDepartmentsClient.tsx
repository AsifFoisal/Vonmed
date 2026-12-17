"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  CheckCircle2,
  EyeOff,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DepartmentIcon } from "@/components/common/department-icon";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { StatCard, StatCardSkeleton } from "@/components/dashboard/stat-card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, apiFetch } from "@/lib/api";
import { toastApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import { cn, formatNumber } from "@/lib/utils";
import type { Department, DepartmentsResponse } from "@/types/api";
import {
  DepartmentFormDialog,
  invalidateDepartmentQueries,
} from "./DepartmentFormDialog";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function safeCount(value: unknown): number | null {
  const numeric = Number(value);
  return Number.isFinite(numeric) && numeric >= 0 ? numeric : null;
}

function doctorCountLabel(count: number | null): string {
  if (count === null) return "Doctor count unavailable";
  return `${formatNumber(count)} doctor${count === 1 ? "" : "s"}`;
}

/* -------------------------------------------------------------------------- */
/* Skeletons                                                                   */
/* -------------------------------------------------------------------------- */

function DepartmentCardSkeleton() {
  return (
    <div
      className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      aria-hidden="true"
    >
      <div className="flex items-start gap-3.5">
        <Skeleton className="size-12 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-2">
              <Skeleton className="h-5 w-36 max-w-full" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-11/12" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-6 w-28 rounded-full" />
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>
      <div className="mt-5 flex gap-2 border-t border-border/70 pt-4">
        <Skeleton className="h-9 w-20 rounded-lg" />
        <Skeleton className="ml-auto h-9 w-24 rounded-lg" />
      </div>
    </div>
  );
}

function DepartmentsBoardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading departments">
      <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <StatCardSkeleton key={index} />
        ))}
      </div>
      <div className="mt-6 grid auto-rows-fr gap-4 xl:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <DepartmentCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Department card                                                             */
/* -------------------------------------------------------------------------- */

function DepartmentCard({
  department,
  onEdit,
  onDelete,
}: {
  department: Department;
  onEdit: (department: Department) => void;
  onDelete: (department: Department) => void;
}) {
  const doctorCount = safeCount(department.doctorCount);
  const active = Boolean(department.isActive);

  return (
    <article className="flex h-full flex-col rounded-card border border-border bg-surface p-5 shadow-card transition-shadow duration-200 hover:shadow-lift sm:p-6">
      <div className="flex items-start gap-3.5">
        <span
          className={cn(
            "inline-flex size-12 shrink-0 items-center justify-center rounded-2xl",
            active
              ? "bg-primary/10 text-primary"
              : "bg-muted text-muted-foreground"
          )}
          aria-hidden="true"
        >
          <DepartmentIcon
            icon={department.icon}
            slug={department.slug}
            className="size-[22px]"
          />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="truncate font-display text-lg font-bold tracking-tight text-foreground">
                {department.name || "Unnamed specialty"}
              </h3>
              <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                /doctors?department={department.slug || "—"}
              </p>
            </div>
            {active ? (
              <span className="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold leading-5 text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-300">
                <CheckCircle2 className="size-3" aria-hidden="true" />
                Active
              </span>
            ) : (
              <span className="inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-semibold leading-5 text-muted-foreground">
                <EyeOff className="size-3" aria-hidden="true" />
                Hidden
              </span>
            )}
          </div>
        </div>
      </div>

      <p className="mt-3.5 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
        {department.description?.trim() ||
          "No description has been added for this specialty yet."}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/50 px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
          <Stethoscope className="size-3.5 text-primary" aria-hidden="true" />
          {doctorCountLabel(doctorCount)}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-background/50 px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
          icon: {department.icon || "—"}
        </span>
      </div>

      <div className="mt-auto pt-5">
        <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-4">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onEdit(department)}
          >
            <Pencil aria-hidden="true" />
            Edit
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="ml-auto border-danger/25 text-danger hover:border-danger/40 hover:bg-danger/[0.06] hover:text-danger"
            onClick={() => onDelete(department)}
          >
            <Trash2 aria-hidden="true" />
            Delete
          </Button>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

interface FormState {
  open: boolean;
  /** `null` = create a new department. */
  editing: Department | null;
}

export function AdminDepartmentsClient() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = React.useState("");
  const [formState, setFormState] = React.useState<FormState>({
    open: false,
    editing: null,
  });
  const [deleteTarget, setDeleteTarget] = React.useState<Department | null>(
    null
  );

  const departmentsQuery = useQuery({
    queryKey: queryKeys.departments(),
    queryFn: () => apiFetch<DepartmentsResponse>("/departments"),
  });

  const departments = React.useMemo<Department[]>(
    () =>
      Array.isArray(departmentsQuery.data?.departments)
        ? departmentsQuery.data.departments
        : [],
    [departmentsQuery.data]
  );

  const normalizedSearch = searchInput.trim().toLowerCase();
  const filtered = React.useMemo(() => {
    if (!normalizedSearch) return departments;
    return departments.filter((department) => {
      const haystack = `${department.name ?? ""} ${department.slug ?? ""} ${
        department.description ?? ""
      }`.toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [departments, normalizedSearch]);

  const stats = React.useMemo(() => {
    let active = 0;
    let hidden = 0;
    let doctors = 0;
    let doctorsKnown = true;
    for (const department of departments) {
      if (department.isActive) active += 1;
      else hidden += 1;
      const count = safeCount(department.doctorCount);
      if (count === null) doctorsKnown = false;
      else doctors += count;
    }
    return { active, hidden, doctors, doctorsKnown };
  }, [departments]);

  const isLoading = departmentsQuery.isPending;
  const isError = departmentsQuery.isError;
  const isRefreshing = departmentsQuery.isFetching && !departmentsQuery.isPending;

  const deleteMutation = useMutation({
    mutationFn: (department: Department) =>
      apiFetch<unknown>(
        `/departments/${encodeURIComponent(department._id)}`,
        { method: "DELETE" }
      ),
  });

  const deletePending = deleteMutation.isPending;

  const openCreate = () => setFormState({ open: true, editing: null });
  const openEdit = (department: Department) =>
    setFormState({ open: true, editing: department });
  const closeForm = () => setFormState({ open: false, editing: null });

  const confirmDelete = async () => {
    if (!deleteTarget || deletePending) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget);
      toast.success(
        `${deleteTarget.name || "Department"} removed from the catalogue.`
      );
      setDeleteTarget(null);
      await invalidateDepartmentQueries(queryClient);
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      toastApiError(
        error,
        "We couldn't delete this department. It may still be assigned to doctors — try hiding it instead."
      );
    }
  };

  let listSummary = "Loading specialties…";
  if (!isLoading && !isError) {
    if (departments.length === 0) {
      listSummary = "No departments in the catalogue yet";
    } else if (filtered.length === 0) {
      listSummary = `No specialties match “${searchInput.trim()}”`;
    } else {
      listSummary = `Showing ${formatNumber(filtered.length)} of ${formatNumber(
        departments.length
      )} department${departments.length === 1 ? "" : "s"}`;
    }
  }

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Catalogue"
        title="Departments"
        icon={Layers}
        description="Manage the medical specialties patients browse and filter by. Add new departments, update their icons and descriptions, or hide them from public search."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => void departmentsQuery.refetch()}
              disabled={departmentsQuery.isFetching}
            >
              <RefreshCw
                className={cn(
                  "size-4",
                  departmentsQuery.isFetching && "animate-spin"
                )}
                aria-hidden="true"
              />
              Refresh
            </Button>
            <Button type="button" onClick={openCreate}>
              <Plus aria-hidden="true" />
              Add department
            </Button>
          </>
        }
      />

      {isError ? (
        <ErrorState
          title="We couldn't load departments"
          message="The specialty catalogue is temporarily unavailable. Please check your connection and try again."
          onRetry={() => void departmentsQuery.refetch()}
          retrying={departmentsQuery.isFetching}
        />
      ) : isLoading ? (
        <DepartmentsBoardSkeleton />
      ) : (
        <div className="space-y-6">
          {/* Summary */}
          <section aria-label="Department summary">
            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total departments"
                value={formatNumber(departments.length)}
                hint="Specialties in the catalogue"
                icon={Layers}
                tone="primary"
              />
              <StatCard
                label="Active & visible"
                value={formatNumber(stats.active)}
                hint="Shown in public search and filters"
                icon={CheckCircle2}
                tone="success"
              />
              <StatCard
                label="Hidden"
                value={formatNumber(stats.hidden)}
                hint="Kept for records, removed from public view"
                icon={EyeOff}
                tone="warning"
              />
              <StatCard
                label="Listed doctors"
                value={stats.doctorsKnown ? formatNumber(stats.doctors) : "—"}
                hint="Across all departments"
                icon={Stethoscope}
                tone="info"
              />
            </div>
          </section>

          {/* Search */}
          <section
            aria-label="Search departments"
            className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="w-full max-w-md space-y-2">
                <label
                  htmlFor="department-search"
                  className="text-xs font-semibold text-foreground"
                >
                  Search specialties
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="department-search"
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Filter by name, slug or description…"
                    maxLength={80}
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
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {listSummary}
              </p>
            </div>
          </section>

          {/* Grid */}
          <section aria-labelledby="departments-list-heading">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <h2
                id="departments-list-heading"
                className="font-display text-lg font-bold tracking-tight text-foreground"
              >
                Specialty catalogue
              </h2>
              {isRefreshing ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary">
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  Updating…
                </span>
              ) : null}
            </div>

            {departments.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="No departments yet"
                description="Create your first specialty so doctors can be listed under it and patients can filter the catalogue."
                action={
                  <Button type="button" onClick={openCreate}>
                    <Plus aria-hidden="true" />
                    Add department
                  </Button>
                }
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No specialties match your search"
                description={`Nothing matched “${searchInput.trim()}”. Try a shorter keyword, or clear the search to see every department.`}
                action={
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSearchInput("")}
                  >
                    <X aria-hidden="true" />
                    Clear search
                  </Button>
                }
              />
            ) : (
              <div className="grid auto-rows-fr gap-4 xl:grid-cols-2">
                {filtered.map((department) => (
                  <DepartmentCard
                    key={department._id}
                    department={department}
                    onEdit={openEdit}
                    onDelete={setDeleteTarget}
                  />
                ))}
              </div>
            )}
          </section>

          <p className="flex items-start gap-2 rounded-xl border border-border/70 bg-surface px-4 py-3 text-xs leading-relaxed text-muted-foreground">
            <Ban
              className="mt-0.5 size-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>
              Hiding a department removes it from public filters and the
              specialties catalogue without touching existing doctors or
              appointments. A department that still has doctors assigned may not
              be deletable — hide it instead to keep records intact.
            </span>
          </p>
        </div>
      )}

      {/* Create / edit dialog */}
      {formState.open ? (
        <DepartmentFormDialog
          key={formState.editing?._id ?? "new"}
          department={formState.editing}
          onClose={closeForm}
        />
      ) : null}

      {/* Delete confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deletePending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {deleteTarget?.name || "this department"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the specialty from the catalogue. Doctors
              currently assigned to it may lose their specialty listing, and the
              action can&apos;t be undone. If doctors are still assigned, the
              server may refuse removal — hiding the department is a safer
              option.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteTarget && (safeCount(deleteTarget.doctorCount) ?? 0) > 0 ? (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/[0.07] px-3.5 py-3 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
              <span className="font-semibold">
                {doctorCountLabel(safeCount(deleteTarget.doctorCount))} are
                currently listed under {deleteTarget.name || "this department"}.
              </span>{" "}
              Consider editing it and switching off “Visible in public
              catalogue” instead.
            </p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePending}>Cancel</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void confirmDelete()}
              disabled={deletePending}
              aria-busy={deletePending || undefined}
            >
              {deletePending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Deleting…
                </>
              ) : (
                <>
                  <Trash2 className="size-4" aria-hidden="true" />
                  Yes, delete department
                </>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
