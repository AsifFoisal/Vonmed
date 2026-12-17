"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { roleLabel } from "@/lib/roles";
import {
  formatCompact,
  formatMonthLabel,
  formatNumber,
  formatTaka,
  truncateText,
} from "@/lib/utils";

export interface MonthlyPerformanceDatum {
  month: string;
  appointments: number;
  revenue: number;
}

export interface RevenueDatum {
  month: string;
  revenue: number;
}

export interface DepartmentDatum {
  name: string;
  appointments: number;
  revenue: number;
}

export interface RoleBreakdownDatum {
  role: string;
  count: number;
}

const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 11 };
const GRID_STROKE = "var(--chart-grid)";
const TOOLTIP_CURSOR = { fill: "var(--muted)", opacity: 0.45 };

function safeNumber(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

interface TooltipEntry {
  name?: string | number;
  value?: number | string | ReadonlyArray<number | string>;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

const SERIES_LABELS: Record<string, string> = {
  appointments: "Consultations",
  revenue: "Revenue",
  count: "Accounts",
};

function DashboardTooltip({
  active,
  payload,
  label,
  valueKind = "mixed",
}: {
  active?: boolean;
  payload?: ReadonlyArray<TooltipEntry>;
  label?: string | number;
  valueKind?: "mixed" | "currency";
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-surface/95 px-3.5 py-2.5 text-xs shadow-lift backdrop-blur">
      {label !== undefined && label !== null && label !== "" ? (
        <p className="mb-1.5 font-semibold text-foreground">{label}</p>
      ) : null}
      <ul className="space-y-1">
        {payload.map((entry, index) => {
          const rawValue = Array.isArray(entry.value) ? entry.value[0] : entry.value;
          const numeric = safeNumber(rawValue);
          const key = String(entry.dataKey ?? entry.name ?? index);
          const isCurrency = key === "revenue" || valueKind === "currency";
          const labelText =
            SERIES_LABELS[key] ?? String(entry.name ?? key);
          return (
            <li
              key={`${key}-${index}`}
              className="flex items-center justify-between gap-6"
            >
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color ?? "var(--chart-1)" }}
                  aria-hidden="true"
                />
                {labelText}
              </span>
              <span className="font-semibold tabular-nums text-foreground">
                {isCurrency ? formatTaka(numeric) : formatNumber(numeric)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Monthly consultations + revenue (operator)                                  */
/* -------------------------------------------------------------------------- */

export function MonthlyPerformanceChart({
  data,
}: {
  data: MonthlyPerformanceDatum[];
}) {
  const rows = React.useMemo(
    () =>
      data.map((item) => ({
        label: formatMonthLabel(item.month),
        appointments: safeNumber(item.appointments),
        revenue: safeNumber(item.revenue),
      })),
    [data]
  );

  return (
    <div className="w-full">
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] font-medium text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-sm"
            style={{ backgroundColor: "var(--chart-1)" }}
            aria-hidden="true"
          />
          Consultations
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-0.5 w-4 rounded-full"
            style={{ backgroundColor: "var(--chart-3)" }}
            aria-hidden="true"
          />
          Revenue (৳)
        </span>
      </div>
      <div
        className="h-[290px] w-full"
        role="img"
        aria-label="Monthly consultations and revenue chart"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 8, right: 2, left: -16, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 3" />
            <XAxis
              dataKey="label"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              tickMargin={10}
              minTickGap={10}
            />
            <YAxis
              yAxisId="appointments"
              allowDecimals={false}
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={44}
              tickFormatter={(value: number) => formatCompact(value)}
            />
            <YAxis
              yAxisId="revenue"
              orientation="right"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={58}
              tickFormatter={(value: number) => `৳${formatCompact(value)}`}
            />
            <Tooltip cursor={TOOLTIP_CURSOR} content={<DashboardTooltip />} />
            <Bar
              yAxisId="appointments"
              dataKey="appointments"
              name="Consultations"
              fill="var(--chart-1)"
              radius={[6, 6, 0, 0]}
              maxBarSize={34}
            />
            <Line
              yAxisId="revenue"
              type="monotone"
              dataKey="revenue"
              name="Revenue"
              stroke="var(--chart-3)"
              strokeWidth={2.5}
              dot={{ r: 3, fill: "var(--chart-3)", strokeWidth: 0 }}
              activeDot={{ r: 5, strokeWidth: 0 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Revenue trend (admin)                                                       */
/* -------------------------------------------------------------------------- */

export function RevenueAreaChart({ data }: { data: RevenueDatum[] }) {
  const gradientId = `revenue-gradient-${React.useId().replace(/:/g, "")}`;
  const rows = React.useMemo(
    () =>
      data.map((item) => ({
        label: formatMonthLabel(item.month),
        revenue: safeNumber(item.revenue),
      })),
    [data]
  );

  return (
    <div
      className="h-[290px] w-full"
      role="img"
      aria-label="Platform revenue by month chart"
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 10, right: 8, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.36} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID_STROKE} strokeDasharray="3 3" />
          <XAxis
            dataKey="label"
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            minTickGap={10}
          />
          <YAxis
            allowDecimals={false}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(value: number) => `৳${formatCompact(value)}`}
          />
          <Tooltip
            cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
            content={<DashboardTooltip valueKind="currency" />}
          />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke="var(--chart-1)"
            strokeWidth={2.5}
            fill={`url(#${gradientId})`}
            dot={{ r: 3, fill: "var(--chart-1)", strokeWidth: 0 }}
            activeDot={{ r: 5, strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Top departments by consultations (admin)                                    */
/* -------------------------------------------------------------------------- */

export function DepartmentBarChart({ data }: { data: DepartmentDatum[] }) {
  const rows = React.useMemo(
    () =>
      data.map((item) => ({
        name: item.name || "Unassigned",
        appointments: safeNumber(item.appointments),
        revenue: safeNumber(item.revenue),
      })),
    [data]
  );

  return (
    <div
      className="w-full"
      style={{ height: Math.max(240, rows.length * 46 + 36) }}
      role="img"
      aria-label="Top departments by consultation count chart"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={rows}
          layout="vertical"
          margin={{ top: 4, right: 18, left: 4, bottom: 0 }}
        >
          <CartesianGrid horizontal={false} stroke={GRID_STROKE} strokeDasharray="3 3" />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => formatCompact(value)}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={112}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: string) => truncateText(value, 16)}
          />
          <Tooltip cursor={TOOLTIP_CURSOR} content={<DashboardTooltip />} />
          <Bar
            dataKey="appointments"
            name="Consultations"
            fill="var(--chart-1)"
            radius={[0, 6, 6, 0]}
            maxBarSize={26}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Role breakdown donut (admin)                                                */
/* -------------------------------------------------------------------------- */

const ROLE_COLORS = [
  "var(--chart-1)",
  "var(--chart-4)",
  "var(--chart-3)",
  "var(--chart-2)",
];

function formatRole(role: string): string {
  if (role === "user" || role === "operator" || role === "admin") {
    return roleLabel(role);
  }
  return role ? role.charAt(0).toUpperCase() + role.slice(1) : "Other";
}

export function RoleDonutChart({ data }: { data: RoleBreakdownDatum[] }) {
  const rows = React.useMemo(() => {
    const mapped = data.map((item) => ({
      role: formatRole(item.role),
      count: safeNumber(item.count),
    }));
    return mapped;
  }, [data]);

  const total = React.useMemo(
    () => rows.reduce((sum, item) => sum + item.count, 0),
    [rows]
  );

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
      <div
        className="relative h-[210px] w-full max-w-[230px] shrink-0"
        role="img"
        aria-label={`Account role breakdown — ${formatNumber(total)} accounts in total`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Tooltip content={<DashboardTooltip />} />
            <Pie
              data={rows}
              dataKey="count"
              nameKey="role"
              innerRadius="64%"
              outerRadius="88%"
              paddingAngle={3}
              strokeWidth={0}
            >
              {rows.map((entry, index) => (
                <Cell
                  key={entry.role}
                  fill={ROLE_COLORS[index % ROLE_COLORS.length]}
                />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-extrabold tabular-nums leading-none text-foreground">
            {formatNumber(total)}
          </span>
          <span className="mt-1 text-[11px] font-medium text-muted-foreground">
            accounts
          </span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-2.5">
        {rows.map((entry, index) => {
          const percentage =
            total > 0 ? Math.round((entry.count / total) * 100) : 0;
          return (
            <li
              key={entry.role}
              className="flex items-center justify-between gap-3 text-sm"
            >
              <span className="inline-flex min-w-0 items-center gap-2 text-muted-foreground">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: ROLE_COLORS[index % ROLE_COLORS.length],
                  }}
                  aria-hidden="true"
                />
                <span className="truncate">{entry.role}</span>
              </span>
              <span className="shrink-0 font-semibold tabular-nums text-foreground">
                {formatNumber(entry.count)}
                <span className="ml-1.5 text-[11px] font-medium text-muted-foreground">
                  {percentage}%
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
