"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  CircleX,
  FilterX,
  Loader2,
  MapPin,
  Search,
  SearchX,
  SlidersHorizontal,
  Stethoscope,
} from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Reveal } from "@/components/common/motion";
import { Pagination } from "@/components/common/pagination";
import { DoctorCard, DoctorCardSkeleton } from "@/components/doctors/doctor-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { apiFetch } from "@/lib/api";
import { BD_CITIES } from "@/lib/constants";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import type { DepartmentsResponse, DoctorsResponse } from "@/types/api";

const PAGE_LIMIT = 9;

const SORT_OPTIONS = [
  { value: "default", label: "Recommended" },
  { value: "rating", label: "Highest rated" },
  { value: "fee_asc", label: "Lowest fee" },
  { value: "fee_desc", label: "Highest fee" },
  { value: "experience", label: "Most experienced" },
] as const;

const MIN_FEE_OPTIONS = [300, 500, 800, 1000, 1500, 2000] as const;
const MAX_FEE_OPTIONS = [500, 800, 1000, 1500, 2000, 3000, 5000] as const;

const SORT_VALUES = new Set<string>(SORT_OPTIONS.map((option) => option.value));

function parseFee(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

interface ActiveChip {
  key: string;
  label: string;
  clear: Record<string, string | null>;
  resetSearch?: boolean;
}

export function DoctorsClient() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlSearch = searchParams.get("q") ?? "";
  const department = searchParams.get("department") ?? "";
  const location = searchParams.get("location") ?? "";
  const minFee = parseFee(searchParams.get("minFee"));
  const maxFee = parseFee(searchParams.get("maxFee"));
  const rawSort = searchParams.get("sort") ?? "";
  const sort = SORT_VALUES.has(rawSort) && rawSort !== "default" ? rawSort : "";
  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [searchInput, setSearchInput] = React.useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 420);
  const lastPushedSearch = React.useRef(urlSearch);

  const buildHref = React.useCallback(
    (updates: Record<string, string | null>, options?: { resetPage?: boolean }) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") params.delete(key);
        else params.set(key, value);
      }
      if (options?.resetPage) params.delete("page");
      const queryString = params.toString();
      return queryString ? `${pathname}?${queryString}` : pathname;
    },
    [pathname, searchParams]
  );

  const updateParams = React.useCallback(
    (updates: Record<string, string | null>, options?: { resetPage?: boolean }) => {
      router.replace(buildHref(updates, options), { scroll: false });
    },
    [buildHref, router]
  );

  /* Push the debounced search term into the URL. */
  React.useEffect(() => {
    if (debouncedSearch === lastPushedSearch.current) return;
    lastPushedSearch.current = debouncedSearch;
    if (debouncedSearch === urlSearch) return;
    updateParams({ q: debouncedSearch || null }, { resetPage: true });
  }, [debouncedSearch, urlSearch, updateParams]);

  /* Keep the input in sync when the URL changes from elsewhere (back/forward, clear). */
  const previousUrlSearch = React.useRef(urlSearch);
  React.useEffect(() => {
    if (urlSearch === previousUrlSearch.current) return;
    previousUrlSearch.current = urlSearch;
    lastPushedSearch.current = urlSearch;
    setSearchInput(urlSearch);
  }, [urlSearch]);

  const departmentsQuery = useQuery({
    queryKey: queryKeys.departments(),
    queryFn: () => apiFetch<DepartmentsResponse>("/departments"),
    staleTime: 5 * 60_000,
  });

  const departments = (departmentsQuery.data?.departments ?? []).filter(
    (dept) => dept.isActive !== false
  );
  const hasUnknownDepartment =
    Boolean(department) && !departments.some((dept) => dept.slug === department);

  const queryParams = React.useMemo(() => {
    const params: Record<string, string | number> = {
      page,
      limit: PAGE_LIMIT,
    };
    if (urlSearch) params.search = urlSearch;
    if (department) params.department = department;
    if (location) params.location = location;
    if (minFee !== null) params.minFee = minFee;
    if (maxFee !== null) params.maxFee = maxFee;
    if (sort) params.sort = sort;
    return params;
  }, [page, urlSearch, department, location, minFee, maxFee, sort]);

  const doctorsQuery = useQuery({
    queryKey: queryKeys.doctors(queryParams),
    queryFn: () => {
      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(queryParams)) {
        search.set(key, String(value));
      }
      return apiFetch<DoctorsResponse>(`/doctors?${search.toString()}`);
    },
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  const doctors = doctorsQuery.data?.doctors ?? [];
  const meta = doctorsQuery.data?.meta;
  const totalPages = Math.max(1, meta?.totalPages ?? 1);
  const totalCount = meta?.total ?? doctors.length;
  const startIndex = totalCount === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const endIndex = Math.min(page * PAGE_LIMIT, totalCount);

  const activeChips = React.useMemo<ActiveChip[]>(() => {
    const chips: ActiveChip[] = [];
    if (urlSearch) {
      chips.push({
        key: "q",
        label: `“${urlSearch}”`,
        clear: { q: null },
        resetSearch: true,
      });
    }
    if (department) {
      const dept = departments.find((item) => item.slug === department);
      chips.push({
        key: "department",
        label: dept?.name ?? department,
        clear: { department: null },
      });
    }
    if (location) {
      chips.push({ key: "location", label: location, clear: { location: null } });
    }
    if (minFee !== null) {
      chips.push({ key: "minFee", label: `Min ৳${minFee}`, clear: { minFee: null } });
    }
    if (maxFee !== null) {
      chips.push({ key: "maxFee", label: `Max ৳${maxFee}`, clear: { maxFee: null } });
    }
    if (sort) {
      const sortLabel = SORT_OPTIONS.find((option) => option.value === sort)?.label ?? sort;
      chips.push({ key: "sort", label: sortLabel, clear: { sort: null } });
    }
    return chips;
  }, [urlSearch, department, departments, location, minFee, maxFee, sort]);

  const hasActiveFilters = activeChips.length > 0 || page > 1;

  const clearFilter = (chip: ActiveChip) => {
    if (chip.resetSearch) {
      lastPushedSearch.current = "";
      setSearchInput("");
    }
    updateParams(chip.clear, { resetPage: true });
  };

  const clearAll = () => {
    lastPushedSearch.current = "";
    setSearchInput("");
    router.replace(pathname, { scroll: false });
  };

  const handleMinFee = (value: string) => {
    const nextMin = value === "all" ? null : Number.parseInt(value, 10);
    const nextMax = maxFee !== null && nextMin !== null && nextMin >= maxFee ? null : maxFee;
    updateParams(
      {
        minFee: nextMin !== null ? String(nextMin) : null,
        maxFee: nextMax !== null ? String(nextMax) : null,
      },
      { resetPage: true }
    );
  };

  const handleMaxFee = (value: string) => {
    const nextMax = value === "all" ? null : Number.parseInt(value, 10);
    const nextMin = minFee !== null && nextMax !== null && minFee >= nextMax ? null : minFee;
    updateParams(
      {
        maxFee: nextMax !== null ? String(nextMax) : null,
        minFee: nextMin !== null ? String(nextMin) : null,
      },
      { resetPage: true }
    );
  };

  const goToPage = (nextPage: number) => {
    const target = Math.min(Math.max(1, nextPage), totalPages);
    updateParams({ page: target > 1 ? String(target) : null });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      {/* Page header */}
      <section className="border-b border-border bg-surface/70">
        <div className="container-page py-10 sm:py-12">
          <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/"
              className="rounded-md transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-foreground">Find Specialists</span>
          </nav>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                <Stethoscope className="size-3.5" aria-hidden="true" />
                Specialist directory
              </p>
              <h1 className="text-balance font-display text-3xl font-extrabold tracking-[-0.03em] text-foreground sm:text-4xl">
                Find a verified specialist
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
                Compare BMDC-verified consultants by specialty, city, experience
                and consultation fee — then pick an in-clinic or online slot.
              </p>
            </div>
            <Button asChild variant="outline" className="w-fit">
              <Link href="/ai-assistant">
                Not sure who to see? Ask AI
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="section-pad bg-background" aria-label="Specialist search results">
        <div className="container-page">
          {/* Filters */}
          <form
            role="search"
            aria-label="Filter specialists"
            onSubmit={(event) => event.preventDefault()}
            className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
          >
            <div className="grid gap-3 lg:grid-cols-12">
              <div className="relative lg:col-span-4">
                <label htmlFor="doctors-search" className="sr-only">
                  Search specialists
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="doctors-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search doctor, clinic or condition…"
                  autoComplete="off"
                  className="h-10 pl-10"
                />
              </div>

              <div className="lg:col-span-3">
                <label htmlFor="doctors-department" className="sr-only">
                  Specialty
                </label>
                <Select
                  value={department || "all"}
                  onValueChange={(value) =>
                    updateParams({ department: value === "all" ? null : value }, { resetPage: true })
                  }
                >
                  <SelectTrigger id="doctors-department" aria-label="Filter by specialty">
                    <span className="inline-flex items-center gap-2 truncate">
                      <SlidersHorizontal className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <SelectValue placeholder="All specialties" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All specialties</SelectItem>
                    {hasUnknownDepartment ? (
                      <SelectItem value={department}>{department}</SelectItem>
                    ) : null}
                    {departments.map((dept) => (
                      <SelectItem key={dept._id} value={dept.slug}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="lg:col-span-2">
                <label htmlFor="doctors-location" className="sr-only">
                  City
                </label>
                <Select
                  value={location || "all"}
                  onValueChange={(value) =>
                    updateParams({ location: value === "all" ? null : value }, { resetPage: true })
                  }
                >
                  <SelectTrigger id="doctors-location" aria-label="Filter by city">
                    <span className="inline-flex items-center gap-2 truncate">
                      <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <SelectValue placeholder="All cities" />
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All cities</SelectItem>
                    {BD_CITIES.map((city) => (
                      <SelectItem key={city} value={city}>
                        {city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:col-span-3">
                <div>
                  <label htmlFor="doctors-min-fee" className="sr-only">
                    Minimum fee
                  </label>
                  <Select value={minFee !== null ? String(minFee) : "all"} onValueChange={handleMinFee}>
                    <SelectTrigger id="doctors-min-fee" aria-label="Minimum consultation fee">
                      <SelectValue placeholder="Min fee" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Min fee</SelectItem>
                      {MIN_FEE_OPTIONS.map((fee) => (
                        <SelectItem key={fee} value={String(fee)}>
                          ৳{fee}+
                        </SelectItem>
                      ))}
                      {minFee !== null && !(MIN_FEE_OPTIONS as readonly number[]).includes(minFee) ? (
                        <SelectItem value={String(minFee)}>৳{minFee}+</SelectItem>
                      ) : null}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="doctors-max-fee" className="sr-only">
                    Maximum fee
                  </label>
                  <Select value={maxFee !== null ? String(maxFee) : "all"} onValueChange={handleMaxFee}>
                    <SelectTrigger id="doctors-max-fee" aria-label="Maximum consultation fee">
                      <SelectValue placeholder="Max fee" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Max fee</SelectItem>
                      {MAX_FEE_OPTIONS.map((fee) => (
                        <SelectItem key={fee} value={String(fee)}>
                          Up to ৳{fee}
                        </SelectItem>
                      ))}
                      {maxFee !== null && !(MAX_FEE_OPTIONS as readonly number[]).includes(maxFee) ? (
                        <SelectItem value={String(maxFee)}>Up to ৳{maxFee}</SelectItem>
                      ) : null}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 border-t border-border/80 pt-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {activeChips.length > 0 ? (
                  <>
                    <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                      <SlidersHorizontal className="size-3.5" aria-hidden="true" />
                      Active:
                    </span>
                    {activeChips.map((chip) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={() => clearFilter(chip)}
                        className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/25 bg-primary/[0.07] px-2.5 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                        aria-label={`Remove filter ${chip.label}`}
                      >
                        <span className="truncate">{chip.label}</span>
                        <CircleX className="size-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    ))}
                  </>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Showing all verified specialists — refine with the filters above.
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!doctorsQuery.isPending && !doctorsQuery.isError ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    {doctorsQuery.isFetching ? (
                      <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden="true" />
                    ) : null}
                    {totalCount > 0
                      ? `${startIndex}–${endIndex} of ${totalCount} specialists`
                      : "No specialists found"}
                  </span>
                ) : null}
                <label htmlFor="doctors-sort" className="sr-only">
                  Sort results
                </label>
                <Select
                  value={sort || "default"}
                  onValueChange={(value) =>
                    updateParams(
                      { sort: value === "default" ? null : value },
                      { resetPage: true }
                    )
                  }
                >
                  <SelectTrigger id="doctors-sort" size="sm" className="w-[168px]" aria-label="Sort specialists">
                    <SelectValue placeholder="Sort" />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearAll}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <FilterX className="size-4" aria-hidden="true" />
                    Clear all
                  </Button>
                ) : null}
              </div>
            </div>
          </form>

          {/* Results */}
          <div className="mt-8">
            {doctorsQuery.isPending ? (
              <div
                className="grid auto-rows-fr gap-5 sm:grid-cols-2 xl:grid-cols-3"
                aria-busy="true"
                aria-label="Loading specialists"
              >
                {Array.from({ length: 6 }).map((_, index) => (
                  <DoctorCardSkeleton key={index} />
                ))}
              </div>
            ) : doctorsQuery.isError ? (
              <ErrorState
                title="We couldn't load specialists"
                message="The specialist directory is unavailable right now. Check your connection and try again."
                onRetry={() => void doctorsQuery.refetch()}
                retrying={doctorsQuery.isFetching}
              />
            ) : doctors.length === 0 ? (
              <EmptyState
                icon={SearchX}
                title="No specialists match these filters"
                description={
                  hasActiveFilters
                    ? "Try widening the fee range, choosing another city, or clearing one of the active filters."
                    : "No verified specialists are listed yet. Please check back soon or ask our AI assistant for guidance."
                }
                action={
                  hasActiveFilters ? (
                    <Button onClick={clearAll}>
                      <FilterX className="size-4" aria-hidden="true" />
                      Clear all filters
                    </Button>
                  ) : (
                    <Button asChild variant="outline">
                      <Link href="/ai-assistant">Ask the AI Health Assistant</Link>
                    </Button>
                  )
                }
              />
            ) : (
              <>
                <div
                  className={cn(
                    "grid auto-rows-fr gap-5 transition-opacity duration-200 sm:grid-cols-2 xl:grid-cols-3",
                    doctorsQuery.isFetching && "opacity-70"
                  )}
                >
                  {doctors.map((doctor, index) => (
                    <Reveal
                      key={doctor._id}
                      delay={Math.min(index, 5) * 0.05}
                      className="h-full"
                    >
                      <DoctorCard doctor={doctor} />
                    </Reveal>
                  ))}
                </div>

                <div className="mt-10">
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    onPageChange={goToPage}
                    disabled={doctorsQuery.isFetching}
                  />
                  {totalPages > 1 ? (
                    <p className="mt-3 text-center text-xs text-muted-foreground">
                      Page {Math.min(page, totalPages)} of {totalPages}
                    </p>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
