"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Wallet, Star, TrendingUp } from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBdt, formatDateDisplay, getStatusBadgeClasses } from "@/lib/utils";
import type { OperatorAnalytics } from "@/types/vonmed";

export default function OperatorEarningsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["analytics", "operator"],
    queryFn: () => apiFetch<OperatorAnalytics>("/analytics/operator"),
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Net Verified Earnings</span>
            <Wallet className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-primary">
            {formatBdt(data.summary.totalRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Completion Rate</span>
            <TrendingUp className="h-4 w-4 text-success" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-foreground">
            {data.summary.totalAppointments > 0
              ? `${Math.round(
                  (data.summary.completedAppointments /
                    data.summary.totalAppointments) *
                    100
                )}%`
              : "0%"}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Patient Satisfaction</span>
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-foreground">
            {data.summary.avgRating.toFixed(1)}{" "}
            <span className="text-sm font-normal text-muted">
              / 5 ({data.summary.ratingCount} reviews)
            </span>
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6">
        <h2 className="font-display text-base font-semibold text-foreground">
          Monthly Revenue Breakdown (BDT ৳)
        </h2>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.monthly}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Bar
                dataKey="revenue"
                name="Revenue (BDT)"
                fill="#0066FF"
                radius={[8, 8, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-6">
          <h3 className="font-display text-base font-semibold text-foreground">
            Monthly Ledger
          </h3>
          <table className="mt-4 w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted">
              <tr>
                <th className="py-2">Month</th>
                <th className="py-2">Consultations</th>
                <th className="py-2 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.monthly.map((m) => (
                <tr key={m.month}>
                  <td className="py-2.5 font-medium">{m.month}</td>
                  <td className="py-2.5 text-muted">{m.appointments}</td>
                  <td className="py-2.5 text-right font-semibold">
                    {formatBdt(m.revenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6">
          <h3 className="font-display text-base font-semibold text-foreground">
            Recent Settlements
          </h3>
          <div className="mt-4 space-y-3">
            {data.recentPayments.length === 0 ? (
              <p className="text-xs text-muted">No settlements yet.</p>
            ) : (
              data.recentPayments.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between rounded-xl border border-border bg-background p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-foreground">
                      {p.patient?.name || "Patient"} • {p.bookingRef}
                    </p>
                    <p className="text-muted">
                      {formatDateDisplay(p.appointment?.date, "dd MMM yyyy")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-foreground">
                      {formatBdt(p.amount)}
                    </p>
                    <Badge className={getStatusBadgeClasses(p.status)}>
                      {p.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
