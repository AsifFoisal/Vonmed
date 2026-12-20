import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO, isValid } from "date-fns";
import type { AppointmentStatus, Role } from "@/types/vonmed";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBdt(amount: number | undefined | null): string {
  const val = Number(amount ?? 0);
  return `৳${val.toLocaleString("en-BD")}`;
}

export function formatMode(mode?: string | null): string {
  if (mode === "in-person") return "In-Person";
  if (mode === "online") return "Online";
  return mode || "—";
}

export function getRoleDashboardPath(role?: Role | string): string {
  switch (role) {
    case "admin":
      return "/dashboard/admin";
    case "operator":
      return "/dashboard/operator";
    case "user":
    default:
      return "/dashboard/patient";
  }
}

export function getRoleAppointmentsPath(role?: Role | string): {
  label: string;
  href: string;
} {
  switch (role) {
    case "admin":
      return { label: "Verification Queue", href: "/dashboard/admin/doctors" };
    case "operator":
      return { label: "Schedule Queue", href: "/dashboard/operator/schedule" };
    case "user":
    default:
      return { label: "My Appointments", href: "/dashboard/patient/appointments" };
  }
}

export function formatDateDisplay(
  dateInput: string | undefined | null,
  pattern = "EEE, dd MMM yyyy"
): string {
  if (!dateInput) return "—";
  try {
    const parsed = parseISO(dateInput);
    if (!isValid(parsed)) return dateInput;
    return format(parsed, pattern);
  } catch {
    return dateInput;
  }
}

export function getStatusBadgeClasses(status: AppointmentStatus | string): string {
  switch (status) {
    case "pending":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
    case "confirmed":
      return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30";
    case "in-progress":
      return "bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30";
    case "completed":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
    case "cancelled":
    case "rejected":
    case "failed":
      return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30";
    default:
      return "bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-500/30";
  }
}
