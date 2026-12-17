import type { Attendance, PaymentStatus, Role, VerificationStatus } from "@/types/api";
import type { AppointmentStatus } from "@/types/api";
import {
  APPOINTMENT_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
  VERIFICATION_STATUS_LABEL,
} from "@/lib/constants";
import { roleLabel } from "@/lib/roles";
import { cn } from "@/lib/utils";

const base =
  "inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-5";

const appointmentStyles: Record<AppointmentStatus, string> = {
  pending:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-400/25 dark:text-amber-300",
  confirmed:
    "border-blue-500/25 bg-blue-500/10 text-blue-700 dark:border-blue-400/25 dark:text-blue-300",
  "in-progress":
    "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:border-violet-400/25 dark:text-violet-300",
  completed:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-300",
  cancelled:
    "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:border-rose-400/25 dark:text-rose-300",
};

const appointmentDot: Record<AppointmentStatus, string> = {
  pending: "bg-amber-500",
  confirmed: "bg-blue-500",
  "in-progress": "bg-violet-500",
  completed: "bg-emerald-500",
  cancelled: "bg-rose-500",
};

export function AppointmentStatusBadge({
  status,
  className,
}: {
  status: AppointmentStatus;
  className?: string;
}) {
  const key = (status in appointmentStyles ? status : "pending") as AppointmentStatus;
  return (
    <span className={cn(base, appointmentStyles[key], className)}>
      <span className={cn("size-1.5 rounded-full", appointmentDot[key])} aria-hidden="true" />
      {APPOINTMENT_STATUS_LABEL[key] ?? status}
    </span>
  );
}

const paymentStyles: Record<PaymentStatus, string> = {
  pending:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-400/25 dark:text-amber-300",
  paid:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-300",
  failed:
    "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:border-rose-400/25 dark:text-rose-300",
  cancelled: "border-border bg-muted text-muted-foreground",
  refunded:
    "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:border-sky-400/25 dark:text-sky-300",
};

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const key = (status in paymentStyles ? status : "pending") as PaymentStatus;
  return <span className={cn(base, paymentStyles[key], className)}>{PAYMENT_STATUS_LABEL[key] ?? status}</span>;
}

const verificationStyles: Record<VerificationStatus, string> = {
  pending:
    "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:border-amber-400/25 dark:text-amber-300",
  approved:
    "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-300",
  rejected:
    "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:border-rose-400/25 dark:text-rose-300",
};

export function VerificationStatusBadge({
  status,
  className,
}: {
  status: VerificationStatus;
  className?: string;
}) {
  const key = (status in verificationStyles ? status : "pending") as VerificationStatus;
  return (
    <span className={cn(base, verificationStyles[key], className)}>
      {VERIFICATION_STATUS_LABEL[key] ?? status}
    </span>
  );
}

const roleStyles: Record<Role, string> = {
  user: "border-primary/25 bg-primary/10 text-primary",
  operator:
    "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:border-sky-400/25 dark:text-sky-300",
  admin:
    "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:border-violet-400/25 dark:text-violet-300",
};

export function RoleBadge({ role, className }: { role: Role; className?: string }) {
  const key = (role in roleStyles ? role : "user") as Role;
  return <span className={cn(base, roleStyles[key], className)}>{roleLabel(key)}</span>;
}

export function AttendanceBadge({
  attendance,
  className,
}: {
  attendance: Attendance;
  className?: string;
}) {
  const styles: Record<Attendance, string> = {
    unmarked: "border-border bg-muted text-muted-foreground",
    present:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/25 dark:text-emerald-300",
    absent:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:border-rose-400/25 dark:text-rose-300",
  };
  const labels: Record<Attendance, string> = {
    unmarked: "Unmarked",
    present: "Present",
    absent: "Absent",
  };
  return <span className={cn(base, styles[attendance] ?? styles.unmarked, className)}>{labels[attendance] ?? attendance}</span>;
}

export function ModeBadge({ mode, className }: { mode: "in-person" | "online"; className?: string }) {
  return (
    <span
      className={cn(
        base,
        mode === "online"
          ? "border-teal-500/25 bg-teal-500/10 text-teal-700 dark:border-teal-400/25 dark:text-teal-300"
          : "border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:border-indigo-400/25 dark:text-indigo-300",
        className
      )}
    >
      {mode === "online" ? "Online" : "In-Person"}
    </span>
  );
}
