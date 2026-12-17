"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Layers } from "lucide-react";
import { DepartmentIcon } from "@/components/common/department-icon";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { Reveal } from "@/components/common/motion";
import { SectionHeading } from "@/components/common/section-heading";
import { apiFetch } from "@/lib/api";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import type { Department, DepartmentsResponse } from "@/types/api";

const PREFERRED_ORDER = [
  "cardiology",
  "neurology",
  "pediatrics",
  "dermatology",
  "orthopedics",
  "general-medicine",
];

function sortDepartments(departments: Department[]): Department[] {
  return [...departments].sort((a, b) => {
    const aIndex = PREFERRED_ORDER.indexOf(a.slug);
    const bIndex = PREFERRED_ORDER.indexOf(b.slug);
    if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
    if (aIndex !== -1) return -1;
    if (bIndex !== -1) return 1;
    return a.name.localeCompare(b.name);
  });
}

export function DepartmentsSection() {
  const departmentsQuery = useQuery({
    queryKey: queryKeys.departments(),
    queryFn: () => apiFetch<DepartmentsResponse>("/departments"),
    staleTime: 5 * 60_000,
  });

  const departments = sortDepartments(
    (departmentsQuery.data?.departments ?? []).filter((dept) => dept.isActive !== false)
  );

  return (
    <section
      id="departments"
      className="section-pad scroll-mt-20 border-y border-border bg-surface"
      aria-labelledby="departments-heading"
    >
      <div className="container-page">
        <SectionHeading
          eyebrow="Clinics & departments"
          title={<span id="departments-heading">Browse care by specialty</span>}
          description="From heart health to skin concerns, start with the department that matches your symptoms and see every verified specialist available."
          align="center"
        />

        {departmentsQuery.isPending ? (
          <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading departments">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex h-full flex-col rounded-card border border-border bg-card p-6 shadow-card">
                <div className="skeleton size-12 rounded-2xl" />
                <div className="skeleton mt-5 h-5 w-1/2" />
                <div className="mt-3 space-y-2">
                  <div className="skeleton h-3.5 w-full" />
                  <div className="skeleton h-3.5 w-4/5" />
                </div>
                <div className="mt-auto flex justify-between pt-6">
                  <div className="skeleton h-4 w-28" />
                  <div className="skeleton size-9 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : departmentsQuery.isError ? (
          <ErrorState
            title="Departments couldn't load"
            message="We couldn't fetch the specialty list right now. Please try again."
            onRetry={() => void departmentsQuery.refetch()}
            retrying={departmentsQuery.isFetching}
          />
        ) : departments.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No departments published yet"
            description="Departments will appear here as soon as they are added by the Vonmed care team."
          />
        ) : (
          <div className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((dept, index) => (
              <Reveal key={dept._id} delay={Math.min(index, 5) * 0.05} className="h-full">
                <Link
                  href={`/doctors?department=${encodeURIComponent(dept.slug)}`}
                  className="group flex h-full flex-col rounded-card border border-border bg-card p-6 text-card-foreground shadow-card outline-none transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lift focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground">
                      <DepartmentIcon
                        icon={dept.icon}
                        slug={dept.slug}
                        className="size-[22px]"
                      />
                    </span>
                    <span className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-all duration-300 group-hover:border-primary/40 group-hover:bg-primary/[0.08] group-hover:text-primary">
                      <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-foreground">
                    {dept.name}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                    {dept.description || `Consult verified ${dept.name.toLowerCase()} specialists online or in person.`}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/80 pt-4 text-sm">
                    <span className="font-medium text-muted-foreground">
                      {typeof dept.doctorCount === "number" ? (
                        <>
                          <span className={cn("font-semibold text-foreground")}>{dept.doctorCount}</span>{" "}
                          {dept.doctorCount === 1 ? "specialist" : "specialists"}
                        </>
                      ) : (
                        "Specialists available"
                      )}
                    </span>
                    <span className="text-xs font-semibold text-primary opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      View doctors
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
