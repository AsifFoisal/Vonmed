"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

export type {
  DepartmentDatum,
  MonthlyPerformanceDatum,
  RevenueDatum,
  RoleBreakdownDatum,
} from "./chart-impl";

function ChartLoading({ height = 290 }: { height?: number }) {
  const bars = [42, 68, 54, 82, 60, 92, 72];
  return (
    <div
      className="flex w-full items-end gap-2.5 px-2"
      style={{ height }}
      aria-hidden="true"
    >
      {bars.map((barHeight, index) => (
        <Skeleton
          key={index}
          className="flex-1 rounded-lg"
          style={{ height: `${barHeight}%` }}
        />
      ))}
    </div>
  );
}

/**
 * Recharts is browser-only and relatively heavy, so every chart is loaded with
 * `next/dynamic` (`ssr: false`) and gets a chart-shaped skeleton while its
 * chunk streams in.
 */
export const MonthlyPerformanceChart = dynamic(
  () =>
    import("./chart-impl").then((mod) => mod.MonthlyPerformanceChart),
  { ssr: false, loading: () => <ChartLoading height={326} /> }
);

export const RevenueAreaChart = dynamic(
  () => import("./chart-impl").then((mod) => mod.RevenueAreaChart),
  { ssr: false, loading: () => <ChartLoading height={290} /> }
);

export const DepartmentBarChart = dynamic(
  () => import("./chart-impl").then((mod) => mod.DepartmentBarChart),
  { ssr: false, loading: () => <ChartLoading height={290} /> }
);

export const RoleDonutChart = dynamic(
  () => import("./chart-impl").then((mod) => mod.RoleDonutChart),
  { ssr: false, loading: () => <ChartLoading height={210} /> }
);
