"use client";

import React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Wallet,
  Users,
  CalendarCheck,
  Stethoscope,
  ShieldAlert,
  ArrowRight,
  Mail,
  CheckCircle2,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBdt } from "@/lib/utils";
import type { AdminAnalytics, ContactTicket } from "@/types/vonmed";

export default function AdminOverviewPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["analytics", "admin"],
    queryFn: () => apiFetch<AdminAnalytics>("/analytics/admin"),
  });

  const { data: ticketData } = useQuery({
    queryKey: ["admin", "contact-tickets"],
    queryFn: () =>
      apiFetch<{ tickets: ContactTicket[] }>("/admin/contact-tickets"),
  });

  const resolveTicketMutation = useMutation({
    mutationFn: (payload: { id: string; status: "new" | "resolved" }) =>
      apiFetch(`/admin/contact-tickets/${payload.id}`, {
        method: "PATCH",
        body: { status: payload.status },
      }),
    onSuccess: () => {
      toast.success("Support ticket status updated.");
      void queryClient.invalidateQueries({
        queryKey: ["admin", "contact-tickets"],
      });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="text-sm text-muted">
          Unable to load platform analytics right now.
        </p>
        <Button className="mt-3" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const tickets = ticketData?.tickets ?? [];

  return (
    <div className="space-y-6">
      {/* Pending Verifications Alert */}
      {data.summary.pendingVerifications > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4">
          <div className="flex items-center gap-3 text-sm">
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
            <span>
              <strong>{data.summary.pendingVerifications}</strong> specialist{" "}
              {data.summary.pendingVerifications === 1
                ? "application awaits"
                : "applications await"}{" "}
              BMDC license verification.
            </span>
          </div>
          <Button size="sm" asChild>
            <Link href="/dashboard/admin/doctors">
              Review Verification Queue
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Total Platform Revenue</span>
            <Wallet className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-primary">
            {formatBdt(data.summary.totalRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Total Registered Users</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-foreground">
            {data.summary.totalUsers}
          </p>
          <p className="mt-1 text-xs text-muted">
            {data.summary.totalPatients} patients
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Active Appointments</span>
            <CalendarCheck className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-foreground">
            {data.summary.activeAppointments}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Specialist Accounts</span>
            <Stethoscope className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold text-foreground">
            {data.summary.totalDoctors}
          </p>
          <p className="mt-1 text-xs text-muted">
            {data.summary.pendingVerifications} pending review
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-base font-semibold text-foreground">
            Platform Revenue by Month (BDT ৳)
          </h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.revenueByMonth}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue (BDT)"
                  stroke="#0F766E"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6">
          <h2 className="font-display text-base font-semibold text-foreground">
            Top Specialties by Bookings
          </h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topDepartments}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis allowDecimals={false} fontSize={12} />
                <Tooltip />
                <Bar
                  dataKey="appointments"
                  name="Appointments"
                  fill="#14B8A6"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Role Breakdown + Contact Support Tickets */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-border bg-surface p-6 lg:col-span-4">
          <h3 className="font-display text-base font-semibold text-foreground">
            Account Role Breakdown
          </h3>
          <div className="mt-4 space-y-3">
            {data.roleBreakdown.map((item) => (
              <div
                key={item.role}
                className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm"
              >
                <span className="font-medium text-foreground">{item.role}</span>
                <Badge variant="secondary">{item.count}</Badge>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 lg:col-span-8">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h3 className="font-display flex items-center gap-2 text-base font-semibold text-foreground">
              <Mail className="h-4 w-4 text-primary" />
              Recent Contact Support Tickets
            </h3>
          </div>
          {tickets.length === 0 ? (
            <p className="mt-4 text-sm text-muted">
              No contact inquiries submitted yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {tickets.slice(0, 5).map((t) => (
                <div
                  key={t._id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {t.subject}
                      </p>
                      <Badge
                        variant={t.status === "resolved" ? "success" : "warning"}
                      >
                        {t.status === "resolved" ? "Resolved" : "New"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted">
                      {t.name} ({t.email}) — {t.message}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={resolveTicketMutation.isPending}
                    onClick={() =>
                      resolveTicketMutation.mutate({
                        id: t._id,
                        status: t.status === "new" ? "resolved" : "new",
                      })
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t.status === "new" ? "Resolve" : "Reopen"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
