import type { AdminDoctorQuery, PaymentQuery } from "./query-types";

/**
 * Central TanStack Query key factory. Keeping keys structured makes targeted
 * invalidation predictable (e.g. every `["slots", ...]` after a booking).
 */
export const queryKeys = {
  auth: {
    me: ["auth", "me"] as const,
  },
  departments: () => ["departments"] as const,
  featuredDoctors: (limit = 6) => ["doctors", "featured", limit] as const,
  doctors: (filters: Record<string, unknown>) => ["doctors", "list", filters] as const,
  doctor: (id: string) => ["doctor", id] as const,
  slots: (doctorId: string, date?: string) =>
    ["slots", "doctor", doctorId, date ?? "all"] as const,
  publicStats: () => ["stats", "public"] as const,
  testimonials: () => ["testimonials"] as const,
  savedDoctors: () => ["saved-doctors"] as const,
  appointments: (
    role: "user" | "operator" | "admin",
    scopeOrStatus: string,
    page: number,
    extra?: string
  ) => ["appointments", role, scopeOrStatus, page, extra ?? ""] as const,
  appointmentDetail: (role: "user" | "operator" | "admin", id: string) =>
    ["appointment", role, id] as const,
  payments: (role: "user" | "operator" | "admin", scope: string, filters?: unknown) =>
    ["payments", role, scope, filters ?? {}] as const,
  analytics: (role: "operator" | "admin") => ["analytics", role] as const,
  operatorSlots: (from: string, to: string) => ["slots", "operator", from, to] as const,
  operatorAppointments: (query: AdminDoctorQuery) => ["appointments", "operator", query] as const,
  adminDoctors: (query: AdminDoctorQuery) => ["admin", "doctors", query] as const,
  adminDoctorCount: (status: string) => ["admin", "doctors-count", status] as const,
  adminUsers: (query: AdminDoctorQuery) => ["admin", "users", query] as const,
  adminTransactions: (query: PaymentQuery) => ["payments", "admin", "transactions", query] as const,
  adminAppointments: (query: AdminDoctorQuery) => ["appointments", "admin", query] as const,
};
