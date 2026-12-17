import { appointmentDateTime, parseDateSafe } from "@/lib/utils";
import type { Appointment, AppointmentStatus } from "@/types/api";

/** Statuses that still represent an upcoming / ongoing consultation. */
export const ACTIVE_APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  "pending",
  "confirmed",
  "in-progress",
];

export function isActiveAppointmentStatus(status: AppointmentStatus): boolean {
  return ACTIVE_APPOINTMENT_STATUSES.includes(status);
}

export function isAppointmentPaid(
  appointment: Pick<Appointment, "paymentStatus" | "payment"> | null | undefined
): boolean {
  if (!appointment) return false;
  return appointment.paymentStatus === "paid" || appointment.payment?.status === "paid";
}

/** Sort key in milliseconds (calendar date + start time, local timezone). */
export function appointmentSortTime(
  appointment: Pick<Appointment, "date" | "startTime"> & { createdAt?: string }
): number {
  const scheduled = appointmentDateTime(appointment.date, appointment.startTime);
  if (scheduled) return scheduled.getTime();
  const created = parseDateSafe(appointment.createdAt);
  return created ? created.getTime() : 0;
}

export function sortAppointmentsAsc<
  T extends Pick<Appointment, "date" | "startTime"> & { createdAt?: string },
>(appointments: readonly T[]): T[] {
  return [...appointments].sort(
    (first, second) => appointmentSortTime(first) - appointmentSortTime(second)
  );
}

export function sortAppointmentsDesc<
  T extends Pick<Appointment, "date" | "startTime"> & { createdAt?: string },
>(appointments: readonly T[]): T[] {
  return [...appointments].sort(
    (first, second) => appointmentSortTime(second) - appointmentSortTime(first)
  );
}

export function invoicePath(appointmentId: string): string {
  return `/appointments/${encodeURIComponent(appointmentId)}/invoice`;
}

export function prescriptionPdfPath(appointmentId: string): string {
  return `/appointments/${encodeURIComponent(appointmentId)}/prescription.pdf`;
}

function sanitizeFileSegment(value: string | undefined | null, fallback: string): string {
  const cleaned = (value ?? "").trim().replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

export function invoiceFilename(
  appointment: Pick<Appointment, "_id"> & {
    payment?: { bookingRef?: string | null } | null;
  }
): string {
  const reference = appointment.payment?.bookingRef || appointment._id;
  return `vonmed-invoice-${sanitizeFileSegment(reference, "appointment")}.pdf`;
}

export function prescriptionFilename(appointment: Appointment): string {
  return `vonmed-prescription-${sanitizeFileSegment(appointment._id, "appointment")}.pdf`;
}

/* -------------------------------------------------------------------------- */
/* Post-visit review tracking (optional API flags + local fallback)            */
/* -------------------------------------------------------------------------- */

const REVIEWED_STORAGE_KEY = "vonmed_reviewed_appointments";
export const REVIEWS_UPDATED_EVENT = "vonmed:reviews-updated";

/** Parse the localStorage JSON blob into a set of reviewed appointment ids. */
export function parseLocallyReviewedAppointments(snapshot: string): Set<string> {
  if (!snapshot) return new Set();
  try {
    const parsed: unknown = JSON.parse(snapshot);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return new Set();
  }
}

/** Snapshot string for `useSyncExternalStore` (stable primitive). */
export function getReviewStorageSnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(REVIEWED_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

/** Server snapshot during SSR / hydration. */
export function getReviewServerSnapshot(): string {
  return "";
}

export function subscribeReviewStorage(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === REVIEWED_STORAGE_KEY) onStoreChange();
  };
  window.addEventListener(REVIEWS_UPDATED_EVENT, onStoreChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(REVIEWS_UPDATED_EVENT, onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function readLocallyReviewedAppointments(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    return parseLocallyReviewedAppointments(
      window.localStorage.getItem(REVIEWED_STORAGE_KEY) ?? ""
    );
  } catch {
    return new Set();
  }
}

export function markLocallyReviewedAppointment(appointmentId: string): void {
  if (typeof window === "undefined") return;
  try {
    const current = readLocallyReviewedAppointments();
    current.add(appointmentId);
    const next = JSON.stringify(Array.from(current).slice(-200));
    window.localStorage.setItem(REVIEWED_STORAGE_KEY, next);
  } catch {
    // Storage may be unavailable (private mode); the server still guards reviews.
  }
  window.dispatchEvent(new Event(REVIEWS_UPDATED_EVENT));
}

/** Some API builds expose optional review flags on the appointment object. */
export function hasAppointmentReviewFlag(appointment: Appointment): boolean {
  const record = appointment as unknown as Record<string, unknown>;
  if (record.isReviewed === true || record.reviewed === true || record.hasReview === true) {
    return true;
  }
  return Boolean(record.review && typeof record.review === "object");
}

export function isAppointmentReviewed(
  appointment: Appointment,
  locallyReviewed: ReadonlySet<string>
): boolean {
  return hasAppointmentReviewFlag(appointment) || locallyReviewed.has(appointment._id);
}
