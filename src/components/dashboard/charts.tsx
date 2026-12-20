"use client";

import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import type { AdminAnalytics, OperatorAnalytics } from "@/types/vonmed";

export function OperatorMonthlyVolumeChart({
  data,
}: {
  data: OperatorAnalytics["monthly"];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
        <XAxis dataKey="month" fontSize={12} />
        <YAxis allowDecimals={false} fontSize={12} />
        <Tooltip />
        <Bar
          dataKey="appointments"
          name="Appointments"
          fill="#0066FF"
          radius={[8, 8, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function OperatorMonthlyRevenueAreaChart({
  data,
}: {
  data: OperatorAnalytics["monthly"];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
        <XAxis dataKey="month" fontSize={12} />
        <YAxis fontSize={12} />
        <Tooltip />
        <Area
          type="monotone"
          dataKey="revenue"
          name="Revenue (BDT)"
          stroke="#0066FF"
          fill="#0066FF"
          fillOpacity={0.2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function OperatorMonthlyRevenueBarChart({
  data,
}: {
  data: OperatorAnalytics["monthly"];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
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
  );
}

export function AdminRevenueLineChart({
  data,
}: {
  data: AdminAnalytics["revenueByMonth"];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
        <XAxis dataKey="month" fontSize={12} />
        <YAxis fontSize={12} />
        <Tooltip />
        <Line
          type="monotone"
          dataKey="revenue"
          name="Revenue (BDT)"
          stroke="#0066FF"
          strokeWidth={2.5}
          dot={{ r: 4 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function AdminTopDepartmentsChart({
  data,
}: {
  data: AdminAnalytics["topDepartments"];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
        <XAxis dataKey="name" fontSize={11} />
        <YAxis allowDecimals={false} fontSize={12} />
        <Tooltip />
        <Bar
          dataKey="appointments"
          name="Appointments"
          fill="#6EA6FF"
          radius={[8, 8, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
