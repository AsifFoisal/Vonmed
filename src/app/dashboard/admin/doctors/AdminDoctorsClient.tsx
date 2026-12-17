"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  BadgeCheck,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  Stethoscope,
  X,
  XCircle,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Pagination } from "@/components/common/pagination";
import { DashboardPageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { apiFetch } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import type { AdminDoctorQuery } from "@/lib/query-types";
import { cn, formatNumber } from "@/lib/utils";
import type {
  AdminDoctor,
  AdminDoctorsResponse,
  VerificationStatus,
} from "@/types/api";
import { AdminDoctorCard } from "./AdminDoctorCard";
import { AdminDoctorReviewDialog } from "./AdminDoctorReviewDialog";

const PAGE_SIZE = 8;

const STATUS_TABS: Array<{
  value: VerificationStatus;
  label: string;
  icon: typeof Clock;
}> = [
  { value: "pending", label: "Pending review", icon: Clock },
  { value: "approved", label: "Approved", icon: BadgeCheck },
  { value: "rejected", label: "Rejected", icon: XCircle },
];

function parseStatusTab(value: string | null): VerificationStatus {
  if (value === "approved" || value === "rejected") return value;
  return "pending";
}

function isVerificationStatus(value: string): value is VerificationStatus {
  return value === "pending" || value === "approved" || value === "rejected";
}

function buildAdminDoctorsPath(filters: AdminDoctorQuery): string {
  const params = new URLSearchParams();
  params.set("page", String(filters.page));
  params.set("limit", String(filters.limit));
  if (filters.status) params.set("status", filters.status);
  if (filters.search) params.set("search", filters.search);
  return `/admin/doctors?${params.toString()}`;
}

async function fetchDoctorCount(status: VerificationStatus): Promise<number> {
  const response = await apiFetch<AdminDoctorsResponse>(
    `/admin/doctors?status=${status}&page=1&limit=1`
  );
  const total = Number(response?.meta?.total);
  return Number.isFinite(total) && total > 0 ? total : 0;
}

/* -------------------------------------------------------------------------- */
/* Skeletons                                                                   */
/* -------------------------------------------------------------------------- */

function DoctorCardSkeleton() {
  return (
    <div
      className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      aria-hidden="true"
    >
      <div className="flex items-start gap-3.5">
        <Skeleton className="size-14 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-2">
              <Skeleton className="h-5 w-40 max-w-full" />
              <Skeleton className="h-3 w-48 max-w-full" />
            </div>
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
          <div className="flex gap-1.5">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-5 w-28 rounded-full" />
          </div>
        </div>
      </div>
      <Skeleton className="mt-4 h-[186px] w-full rounded-xl" />
      <div className="mt-5 flex items-center gap-2 border-t border-border/70 pt-4">
        <Skeleton className="h-9 w-36 rounded-lg" />
        <Skeleton className="ml-auto h-3 w-28" />
      </div>
    </div>
  );
}

function DoctorsGridSkeleton() {
  return (
    <div
      className="grid auto-rows-fr gap-4 xl:grid-cols-2"
      aria-label="Loading doctor verification files"
    >
      {Array.from({ length: 4 }).map((_, index) => (
        <DoctorCardSkeleton key={index} />
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Page client                                                                 */
/* -------------------------------------------------------------------------- */

export function AdminDoctorsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [status, setStatus] = React.useState<VerificationStatus>(() =>
    parseStatusTab(searchParams.get("status"))
  );
  const [searchInput, setSearchInput] = React.useState("");
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 350);

  const filterKey = `${status}|${debouncedSearch}`;
  const [pageState, setPageState] = React.useState<{
    key: string;
    page: number;
  }>({ key: filterKey, page: 1 });
  const page = pageState.key === filterKey ? pageState.page : 1;

  const [selected, setSelected] = React.useState<AdminDoctor | null>(null);

  const filters = React.useMemo<AdminDoctorQuery>(() => {
    const next: AdminDoctorQuery = {
      page,
      limit: PAGE_SIZE,
      status,
    };
    if (debouncedSearch) next.search = debouncedSearch;
    return next;
  }, [page, status, debouncedSearch]);

  const doctorsQuery = useQuery({
    queryKey: queryKeys.adminDoctors(filters),
    queryFn: () =>
      apiFetch<AdminDoctorsResponse>(buildAdminDoctorsPath(filters)),
    placeholderData: keepPreviousData,
  });

  const pendingCountQuery = useQuery({
    queryKey: queryKeys.adminDoctorCount("pending"),
    queryFn: () => fetchDoctorCount("pending"),
    staleTime: 30_000,
  });
  const approvedCountQuery = useQuery({
    queryKey: queryKeys.adminDoctorCount("approved"),
    queryFn: () => fetchDoctorCount("approved"),
    staleTime: 30_000,
  });
  const rejectedCountQuery = useQuery({
    queryKey: queryKeys.adminDoctorCount("rejected"),
    queryFn: () => fetchDoctorCount("rejected"),
    staleTime: 30_000,
  });

  const counts: Record<VerificationStatus, number | undefined> = {
    pending: pendingCountQuery.data,
    approved: approvedCountQuery.data,
    rejected: rejectedCountQuery.data,
  };

  const totalDoctors = React.useMemo(() => {
    const values = [
      pendingCountQuery.data,
      approvedCountQuery.data,
      rejectedCountQuery.data,
    ];
    if (values.some((value) => value === undefined)) return undefined;
    return values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  }, [
    pendingCountQuery.data,
    approvedCountQuery.data,
    rejectedCountQuery.data,
  ]);

  const doctors = React.useMemo<AdminDoctor[]>(
    () =>
      Array.isArray(doctorsQuery.data?.doctors)
        ? doctorsQuery.data.doctors
        : [],
    [doctorsQuery.data]
  );

  const meta = doctorsQuery.data?.meta;
  const total = Number.isFinite(Number(meta?.total)) ? Number(meta?.total) : 0;
  const totalPages =
    Number.isFinite(Number(meta?.totalPages)) && Number(meta?.totalPages) > 0
      ? Number(meta?.totalPages)
      : 1;
  const currentPage =
    Number.isFinite(Number(meta?.page)) && Number(meta?.page) > 0
      ? Number(meta?.page)
      : page;

  const isLoading = doctorsQuery.isPending;
  const isError = doctorsQuery.isError;
  const isRefreshing = doctorsQuery.isFetching && !doctorsQuery.isPending;
  const isCountsFetching =
    pendingCountQuery.isFetching ||
    approvedCountQuery.isFetching ||
    rejectedCountQuery.isFetching;
  const hasSearch = debouncedSearch.length > 0;

  const refetchAll = () => {
    void doctorsQuery.refetch();
    void pendingCountQuery.refetch();
    void approvedCountQuery.refetch();
    void rejectedCountQuery.refetch();
  };

  const handleTabChange = (value: string) => {
    if (!isVerificationStatus(value) || value === status) return;
    setStatus(value);
    const params = new URLSearchParams(searchParams.toString());
    if (value === "pending") params.delete("status");
    else params.set("status", value);
    const queryString = params.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, {
      scroll: false,
    });
  };

  const handlePageChange = (nextPage: number) => {
    setPageState({
      key: filterKey,
      page: Math.min(Math.max(1, nextPage), totalPages),
    });
  };

  const clearSearch = () => {
    setSearchInput("");
  };

  const activeTab = STATUS_TABS.find((tab) => tab.value === status);
  const activeTabLabel = activeTab?.label ?? "Doctors";

  let resultSummary = "Loading doctor records…";
  if (!isLoading && !isError) {
    if (total === 0 || doctors.length === 0) {
      resultSummary = hasSearch
        ? `No ${activeTabLabel.toLowerCase()} doctors match “${debouncedSearch}”`
        : `No doctors in ${activeTabLabel.toLowerCase()}`;
    } else {
      const first = (currentPage - 1) * PAGE_SIZE + 1;
      const last = Math.min(total, first + doctors.length - 1);
      resultSummary = `Showing ${formatNumber(first)}–${formatNumber(
        last
      )} of ${formatNumber(total)} ${activeTabLabel.toLowerCase()} doctor${
        total === 1 ? "" : "s"
      }${hasSearch ? ` matching “${debouncedSearch}”` : ""}`;
    }
  }

  const emptyCopy: Record<
    VerificationStatus,
    { title: string; description: string }
  > = {
    pending: {
      title: hasSearch
        ? "No matching applications"
        : "No pending verifications",
      description: hasSearch
        ? "No pending applications match your search. Try a different name, email, licence number or clinic."
        : "Every doctor application has been reviewed. New submissions from Profile → Professional credentials will appear here for approval.",
    },
    approved: {
      title: hasSearch ? "No matching approved doctors" : "No approved doctors yet",
      description: hasSearch
        ? "No approved doctors match your search. Try a different name, email, licence number or clinic."
        : "Approved doctors are listed in public search. Approve a pending application to add the first specialist here.",
    },
    rejected: {
      title: hasSearch
        ? "No matching rejected applications"
        : "No rejected applications",
      description: hasSearch
        ? "No rejected applications match your search. Try a different name, email, licence number or clinic."
        : "Rejected applications stay here until the doctor updates their credentials and you approve them.",
    },
  };

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Verification queue"
        title="Doctor Verification"
        icon={Stethoscope}
        description="Review BMDC licences and credentials, approve doctors for public search, control verified badges and suspend accounts when needed."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={refetchAll}
            disabled={doctorsQuery.isFetching || isCountsFetching}
          >
            <RefreshCw
              className={cn(
                "size-4",
                (doctorsQuery.isFetching || isCountsFetching) &&
                  "animate-spin"
              )}
              aria-hidden="true"
            />
            Refresh
          </Button>
        }
      />

      {/* Tabs + search */}
      <section
        aria-label="Filter doctor applications"
        className="mb-6 rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs value={status} onValueChange={handleTabChange}>
            <TabsList aria-label="Verification status">
              {STATUS_TABS.map((tab) => {
                const Icon = tab.icon;
                const count = counts[tab.value];
                return (
                  <TabsTrigger key={tab.value} value={tab.value}>
                    <Icon aria-hidden="true" />
                    {tab.label}
                    {count !== undefined ? (
                      <span
                        className={cn(
                          "ml-0.5 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums leading-none",
                          status === tab.value
                            ? "bg-primary/12 text-primary"
                            : "bg-muted-foreground/15 text-muted-foreground"
                        )}
                      >
                        {formatNumber(count)}
                      </span>
                    ) : null}
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>

          <div className="relative w-full lg:max-w-sm">
            <label htmlFor="admin-doctor-search" className="sr-only">
              Search doctors
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="admin-doctor-search"
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search name, email, licence or clinic…"
              maxLength={100}
              autoComplete="off"
              className="pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3.5 text-xs text-muted-foreground">
          <p>
            {totalDoctors !== undefined ? (
              <>
                <span className="font-semibold text-foreground">
                  {formatNumber(totalDoctors)}
                </span>{" "}
                doctor account{totalDoctors === 1 ? "" : "s"} in total ·{" "}
              </>
            ) : null}
            {activeTabLabel}
          </p>
          {searchInput.trim() !== debouncedSearch ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-primary">
              <Loader2 className="size-3 animate-spin" aria-hidden="true" />
              Searching…
            </span>
          ) : null}
        </div>
      </section>

      {/* Results */}
      <section aria-labelledby="admin-doctors-heading" aria-busy={isRefreshing || undefined}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2
              id="admin-doctors-heading"
              className="font-display text-lg font-bold tracking-tight text-foreground"
            >
              {activeTabLabel} doctors
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground" aria-live="polite">
              {resultSummary}
            </p>
          </div>
          {isRefreshing ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-primary">
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              Updating…
            </span>
          ) : null}
        </div>

        {isError ? (
          <ErrorState
            title="We couldn't load doctor applications"
            message="The verification queue is temporarily unavailable. Please check your connection and try again."
            onRetry={() => void doctorsQuery.refetch()}
            retrying={doctorsQuery.isFetching}
          />
        ) : isLoading ? (
          <DoctorsGridSkeleton />
        ) : doctors.length === 0 ? (
          <EmptyState
            icon={hasSearch ? Search : activeTab?.icon ?? Stethoscope}
            title={emptyCopy[status].title}
            description={emptyCopy[status].description}
            action={
              hasSearch ? (
                <Button type="button" variant="outline" onClick={clearSearch}>
                  <X aria-hidden="true" />
                  Clear search
                </Button>
              ) : status !== "pending" ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleTabChange("pending")}
                >
                  <Clock aria-hidden="true" />
                  Go to pending review
                </Button>
              ) : (
                <Button type="button" variant="outline" onClick={refetchAll}>
                  <RefreshCw aria-hidden="true" />
                  Check again
                </Button>
              )
            }
          />
        ) : (
          <>
            <div className="grid auto-rows-fr gap-4 xl:grid-cols-2">
              {doctors.map((doctor) => (
                <AdminDoctorCard
                  key={doctor._id}
                  doctor={doctor}
                  onReview={setSelected}
                />
              ))}
            </div>

            {totalPages > 1 ? (
              <div className="mt-6 flex flex-col items-center gap-2.5">
                <Pagination
                  page={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  disabled={isRefreshing}
                />
                <p className="text-[11px] text-muted-foreground">
                  Page {currentPage} of {totalPages} ·{" "}
                  {formatNumber(total)} doctor{total === 1 ? "" : "s"} in this
                  view
                </p>
              </div>
            ) : null}
          </>
        )}
      </section>

      {selected ? (
        <AdminDoctorReviewDialog
          key={selected._id}
          initial={selected}
          onClose={() => setSelected(null)}
        />
      ) : null}
    </div>
  );
}
