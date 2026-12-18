"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarCheck,
  CheckCircle2,
  Wallet,
  Star,
  AlertCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBdt, formatDateDisplay, getStatusBadgeClasses } from "@/lib/utils";
import type { OperatorAnalytics } from "@/types/vonmed";

export default function OperatorOverviewPage() {
  const { user } = useAuth();
  const verificationStatus = user?.doctorProfile?.verificationStatus;

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["analytics", "operator"],
    queryFn: () => apiFetch<OperatorAnalytics>("/analytics/operator"),
  });

  return (
    <div className="space-y-6">
      {verificationStatus && verificationStatus !== "approved" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm">
          <div className="flex items-start gap-2.5 text-foreground">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <span>
              Your profile is under admin review; it will appear in public
              search after approval.
            </span>
          </div>
          <Button size="sm" variant="outline" asChild>
            <Link href="/profile">Review Credentials</Link>
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Skeleton className="h-72 rounded-2xl" />
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        </div>
      ) : isError || !data ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-muted">
            Unable to load specialist analytics right now.
          </p>
          <Button className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Total Appointments</span>
                <CalendarCheck className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-foreground">
                {data.summary.totalAppointments}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Total Revenue</span>
                <Wallet className="h-4 w-4 text-primary" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-primary">
                {formatBdt(data.summary.totalRevenue)}
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Average Rating</span>
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-foreground">
                {data.summary.avgRating.toFixed(1)}{" "}
                <span className="text-sm font-normal text-muted">
                  ({data.summary.ratingCount})
                </span>
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Completed Consults</span>
                <CheckCircle2 className="h-4 w-4 text-success" />
              </div>
              <p className="mt-3 font-display text-3xl font-bold text-foreground">
                {data.summary.completedAppointments}
              </p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="font-display text-base font-semibold text-foreground">
                Monthly Appointment Volume
              </h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthly}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Bar
                      dataKey="appointments"
                      name="Appointments"
                      fill="#0F766E"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-border bg-surface p-6">
              <h2 className="font-display text-base font-semibold text-foreground">
                Monthly Revenue Trend (BDT ৳)
              </h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.monthly}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      name="Revenue (BDT)"
                      stroke="#14B8A6"
                      fill="#14B8A6"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Recent Payments */}
          <section className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="font-display text-base font-semibold text-foreground">
                Recent Patient Payments
              </h2>
              <Link
                href="/dashboard/operator/earnings"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Full Earnings View
              </Link>
            </div>
            {data.recentPayments.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                No completed payments recorded yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-muted">
                    <tr>
                      <th className="py-2 pr-4">Ref</th>
                      <th className="py-2 pr-4">Patient</th>
                      <th className="py-2 pr-4">Slot Date</th>
                      <th className="py-2 pr-4">Amount</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.recentPayments.map((p) => (
                      <tr key={p._id}>
                        <td className="py-3 pr-4 font-mono text-xs">
                          {p.bookingRef}
                        </td>
                        <td className="py-3 pr-4 font-medium">
                          {p.patient?.name || "Patient"}
                        </td>
                        <td className="py-3 pr-4 text-xs text-muted">
                          {formatDateDisplay(p.appointment?.date, "dd MMM yyyy")}
                        </td>
                        <td className="py-3 pr-4 font-semibold">
                          {formatBdt(p.amount)}
                        </td>
                        <td className="py-3">
                          <Badge className={getStatusBadgeClasses(p.status)}>
                            {p.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
