"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, SlidersHorizontal, RotateCcw, Users } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DoctorCard } from "@/components/doctors/doctor-card";
import type {
  Department,
  DoctorCard as DoctorCardType,
  PaginationMeta,
} from "@/types/vonmed";

const CITIES = ["all", "Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna"];

export function DoctorsDirectory() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const urlSearch = searchParams.get("search") || "";
  const department = searchParams.get("department") || "all";
  const rawLocation = searchParams.get("location") || "all";
  const location =
    CITIES.find((c) => c.toLowerCase() === rawLocation.toLowerCase()) ||
    rawLocation ||
    "all";
  const minFee = searchParams.get("minFee") || "";
  const maxFee = searchParams.get("maxFee") || "";
  const sort = searchParams.get("sort") || "rating";
  const verifiedOnly = searchParams.get("verified") !== "false";
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);

  const [searchInput, setSearchInput] = useState(urlSearch);

  const updateParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        if (!val || val === "all" || (key === "sort" && val === "rating")) {
          next.delete(key);
        } else {
          next.set(key, val);
        }
      }
      if (resetPage) {
        next.delete("page");
      }
      const qs = next.toString();
      router.replace(qs ? `/doctors?${qs}` : "/doctors", { scroll: false });
    },
    [router, searchParams]
  );

  // 350ms debounce for search input -> URL
  useEffect(() => {
    if (searchInput === urlSearch) return;
    const timer = setTimeout(() => {
      updateParams({ search: searchInput.trim() || null }, true);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput, urlSearch, updateParams]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (urlSearch) params.set("search", urlSearch);
    if (department && department !== "all") params.set("department", department);
    if (location && location !== "all") params.set("location", location);
    if (minFee) params.set("minFee", minFee);
    if (maxFee) params.set("maxFee", maxFee);
    params.set("sort", sort);
    params.set("verified", verifiedOnly ? "true" : "false");
    params.set("page", String(page));
    params.set("limit", "9");
    return params.toString();
  }, [urlSearch, department, location, minFee, maxFee, sort, verifiedOnly, page]);

  const { data: deptData } = useQuery({
    queryKey: ["departments"],
    queryFn: () => apiFetch<{ departments: Department[] }>("/departments"),
  });

  const {
    data: doctorsData,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["doctors", queryString],
    queryFn: () =>
      apiFetch<{ doctors: DoctorCardType[]; meta: PaginationMeta }>(
        `/doctors?${queryString}`
      ),
  });

  const { data: savedData } = useQuery({
    queryKey: ["saved-doctors"],
    queryFn: () => apiFetch<{ doctors: DoctorCardType[] }>("/saved-doctors"),
    enabled: Boolean(user && user.role === "user"),
  });

  const savedIds = useMemo(
    () => new Set((savedData?.doctors ?? []).map((d) => d._id)),
    [savedData]
  );

  const toggleSaveMutation = useMutation({
    mutationFn: async (doctorId: string) => {
      if (savedIds.has(doctorId)) {
        await apiFetch(`/saved-doctors/${doctorId}`, { method: "DELETE" });
        return { saved: false };
      } else {
        await apiFetch("/saved-doctors", {
          method: "POST",
          body: { doctorId },
        });
        return { saved: true };
      }
    },
    onSuccess: (res) => {
      toast.success(
        res.saved
          ? "Specialist saved to your list."
          : "Removed from saved specialists."
      );
      void queryClient.invalidateQueries({ queryKey: ["saved-doctors"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const clearFilters = () => {
    setSearchInput("");
    router.replace("/doctors", { scroll: false });
  };

  const departments = deptData?.departments ?? [];
  const doctors = doctorsData?.doctors ?? [];
  const meta = doctorsData?.meta;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="mb-8 border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary">
          Specialist Directory
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Find Verified Bangladeshi Specialists
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">
          Filter by specialty, hospital location, consultation fee in BDT, and
          verified credentials to book an immediate slot.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Sticky Left Filter Column */}
        <aside className="lg:col-span-3">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="inline-flex items-center gap-2 font-display text-sm font-semibold text-foreground">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                Filters
              </span>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <Label htmlFor="doctor-search" className="text-xs text-muted">
                  Search name, condition, clinic
                </Label>
                <div className="relative mt-1.5">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <Input
                    id="doctor-search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="e.g. Cardiology, Square..."
                    className="pl-9"
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted">Department</Label>
                <Select
                  value={department}
                  onValueChange={(v) => updateParams({ department: v })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="All departments" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All departments</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d._id} value={d.slug}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs text-muted">City / Location</Label>
                <Select
                  value={CITIES.includes(location) ? location : "all"}
                  onValueChange={(v) => updateParams({ location: v })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue placeholder="All cities" />
                  </SelectTrigger>
                  <SelectContent>
                    {CITIES.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c === "all" ? "All cities" : c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs text-muted">
                  Consultation Fee Range (BDT ৳)
                </Label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    min={0}
                    placeholder="Min ৳"
                    aria-label="Minimum fee in BDT"
                    value={minFee}
                    onChange={(e) =>
                      updateParams({ minFee: e.target.value || null })
                    }
                  />
                  <Input
                    type="number"
                    min={0}
                    placeholder="Max ৳"
                    aria-label="Maximum fee in BDT"
                    value={maxFee}
                    onChange={(e) =>
                      updateParams({ maxFee: e.target.value || null })
                    }
                  />
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted">Sort By</Label>
                <Select
                  value={sort}
                  onValueChange={(v) => updateParams({ sort: v })}
                >
                  <SelectTrigger className="mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="rating">Top rated</SelectItem>
                    <SelectItem value="fee_asc">Fee: Low to high</SelectItem>
                    <SelectItem value="fee_desc">Fee: High to low</SelectItem>
                    <SelectItem value="experience">Most experienced</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3 py-2.5">
                <Label
                  htmlFor="verified-only"
                  className="cursor-pointer text-xs font-medium text-foreground"
                >
                  BMDC Verified Only
                </Label>
                <Switch
                  id="verified-only"
                  checked={verifiedOnly}
                  onCheckedChange={(checked) =>
                    updateParams({ verified: checked ? null : "false" })
                  }
                />
              </div>
            </div>
          </div>
        </aside>

        {/* Results Column */}
        <section className="lg:col-span-9">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">
              {meta ? (
                <>
                  Showing{" "}
                  <span className="font-semibold text-foreground">
                    {doctors.length}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-foreground">
                    {meta.total}
                  </span>{" "}
                  specialists
                </>
              ) : (
                "Loading specialists..."
              )}
            </p>
          </div>

          {isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <Skeleton key={idx} className="h-80 rounded-2xl" />
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-2xl border border-border bg-surface p-10 text-center">
              <p className="text-sm text-muted">
                Unable to load specialists right now.
              </p>
              <Button className="mt-4" onClick={() => refetch()}>
                Retry
              </Button>
            </div>
          ) : doctors.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface p-12 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Users className="h-6 w-6" />
              </div>
              <h2 className="font-display text-lg font-semibold text-foreground">
                No specialists match your filters
              </h2>
              <p className="mt-1.5 text-sm text-muted">
                Try adjusting your fee range, clearing the city filter, or
                searching a broader specialty.
              </p>
              <Button variant="outline" className="mt-5" onClick={clearFilters}>
                Clear all filters
              </Button>
            </div>
          ) : (
            <>
              <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {doctors.map((doc) => (
                  <DoctorCard
                    key={doc._id}
                    doctor={doc}
                    actionLabel="Instant booking"
                    isSaved={savedIds.has(doc._id)}
                    savingBusy={toggleSaveMutation.isPending}
                    onToggleSave={
                      user?.role === "user"
                        ? (id) => toggleSaveMutation.mutate(id)
                        : undefined
                    }
                  />
                ))}
              </div>

              {meta && meta.totalPages > 1 && (
                <nav
                  aria-label="Specialists pagination"
                  className="mt-10 flex items-center justify-center gap-2"
                >
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() =>
                      updateParams({ page: String(Math.max(1, page - 1)) }, false)
                    }
                  >
                    Previous
                  </Button>
                  {Array.from({ length: meta.totalPages }).map((_, i) => {
                    const pNum = i + 1;
                    return (
                      <Button
                        key={pNum}
                        size="sm"
                        variant={pNum === meta.page ? "default" : "outline"}
                        onClick={() =>
                          updateParams({ page: String(pNum) }, false)
                        }
                      >
                        {pNum}
                      </Button>
                    );
                  })}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= meta.totalPages}
                    onClick={() =>
                      updateParams(
                        { page: String(Math.min(meta.totalPages, page + 1)) },
                        false
                      )
                    }
                  >
                    Next
                  </Button>
                </nav>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
