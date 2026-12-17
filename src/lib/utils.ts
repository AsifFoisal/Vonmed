import { clsx, type ClassValue } from "clsx";
import { format, isValid, parseISO } from "date-fns";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/* -------------------------------------------------------------------------- */
/* Numbers & currency                                                          */
/* -------------------------------------------------------------------------- */

export function formatTaka(amount: number | null | undefined): string {
  const value = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const hasDecimals = Math.abs(value % 1) > 0.001;
  return `৳ ${value.toLocaleString("en-US", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumber(value: number | null | undefined): string {
  const num = Number.isFinite(Number(value)) ? Number(value) : 0;
  return num.toLocaleString("en-US");
}

export function formatCompact(value: number | null | undefined): string {
  const num = Number.isFinite(Number(value)) ? Number(value) : 0;
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(num);
}

/* -------------------------------------------------------------------------- */
/* Dates & times (all calendar dates are handled in the user's local timezone) */
/* -------------------------------------------------------------------------- */

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parse both `YYYY-MM-DD` (local midnight) and ISO timestamps safely. */
export function parseDateSafe(value?: string | Date | null): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isValid(value) ? value : null;
  const trimmed = value.trim();
  const dateOnly = DATE_ONLY_RE.exec(trimmed);
  if (dateOnly) {
    const [, y, m, d] = dateOnly;
    const date = new Date(Number(y), Number(m) - 1, Number(d));
    return isValid(date) ? date : null;
  }
  const parsed = parseISO(trimmed);
  if (isValid(parsed)) return parsed;
  const fallback = new Date(trimmed);
  return isValid(fallback) ? fallback : null;
}

export function formatDateValue(
  value?: string | Date | null,
  pattern = "d MMM yyyy"
): string {
  const date = parseDateSafe(value);
  return date ? format(date, pattern) : "—";
}

export function formatDateTimeValue(
  value?: string | Date | null,
  pattern = "d MMM yyyy, h:mm a"
): string {
  return formatDateValue(value, pattern);
}

/** Return a local-timezone YYYY-MM-DD string (never UTC-shifted). */
export function toISODate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(base: Date | string, days: number): string {
  const date = base instanceof Date ? new Date(base) : (parseDateSafe(base) ?? new Date());
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function formatShortDay(dateISO: string): { weekday: string; day: string; month: string } {
  const date = parseDateSafe(dateISO) ?? new Date();
  return {
    weekday: format(date, "EEE"),
    day: format(date, "d"),
    month: format(date, "MMM"),
  };
}

export function formatRelativeDayLabel(dateISO?: string | null): string {
  if (!dateISO) return "";
  const today = todayISO();
  if (dateISO === today) return "Today";
  if (dateISO === addDaysISO(new Date(), 1)) return "Tomorrow";
  return formatDateValue(dateISO, "EEEE, d MMMM");
}

/** Convert `14:30` or `2:30 PM` style backend strings to `2:30 PM`. */
export function formatTime(value?: string | null): string {
  if (!value) return "—";
  const raw = value.trim();
  const ampm = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)$/i.exec(raw);
  if (ampm) {
    const [, h, m, suffix] = ampm;
    return `${Number(h)}:${m} ${suffix.toUpperCase()}`;
  }
  const twentyFour = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(raw);
  if (twentyFour) {
    const hours = Number(twentyFour[1]);
    const minutes = twentyFour[2];
    if (hours >= 0 && hours <= 23) {
      const suffix = hours >= 12 ? "PM" : "AM";
      const display = hours % 12 === 0 ? 12 : hours % 12;
      return `${display}:${minutes} ${suffix}`;
    }
  }
  return raw;
}

/** Convert backend times to minutes since midnight for comparisons. */
export function timeToMinutes(value?: string | null): number | null {
  if (!value) return null;
  const raw = value.trim();
  const ampm = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)$/i.exec(raw);
  if (ampm) {
    let hours = Number(ampm[1]);
    const minutes = Number(ampm[2]);
    const suffix = ampm[3].toLowerCase();
    if (hours < 1 || hours > 12 || minutes > 59) return null;
    if (suffix === "am" && hours === 12) hours = 0;
    if (suffix === "pm" && hours !== 12) hours += 12;
    return hours * 60 + minutes;
  }
  const twentyFour = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(raw);
  if (!twentyFour) return null;
  const hours = Number(twentyFour[1]);
  const minutes = Number(twentyFour[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/** Combine an appointment's calendar date + start time in local time. */
export function appointmentDateTime(dateISO: string, startTime: string): Date | null {
  const date = parseDateSafe(dateISO);
  if (!date) return null;
  const minutes = timeToMinutes(startTime);
  if (minutes === null) {
    // Fall back to date-only comparison when time is malformed.
    date.setHours(23, 59, 0, 0);
    return date;
  }
  date.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return date;
}

/** Backend month keys may be `2026-01` or readable labels — render nicely. */
export function formatMonthLabel(month: string): string {
  if (!month) return "—";
  const iso = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(month.trim());
  if (iso) {
    const date = new Date(Number(iso[1]), Number(iso[2]) - 1, 1);
    return format(date, "MMM yyyy");
  }
  const parsed = parseDateSafe(month);
  return parsed ? format(parsed, "MMM yyyy") : month;
}

export function formatMonthShort(month: string): string {
  if (!month) return "";
  const iso = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(month.trim());
  if (iso) {
    const date = new Date(Number(iso[1]), Number(iso[2]) - 1, 1);
    return format(date, "MMM");
  }
  return month.length > 8 ? month.slice(0, 6) : month;
}

/* -------------------------------------------------------------------------- */
/* Strings                                                                     */
/* -------------------------------------------------------------------------- */

export function getInitials(name?: string | null): string {
  if (!name) return "V";
  const parts = name
    .replace(/^dr\.?\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "V";
  const letters = parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "");
  return letters.join("") || "V";
}

export function firstName(name?: string | null): string {
  if (!name) return "there";
  const cleaned = name.trim().replace(/^dr\.?\s+/i, "");
  return cleaned.split(/\s+/)[0] || "there";
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function truncateText(value: string, max = 120): string {
  if (value.length <= max) return value;
  return `${value.slice(0, max - 1).trimEnd()}…`;
}

export function greetingForNow(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/** Convert an http(s) URL to a hostname label, or return empty. */
export function hostnameOf(url?: string | null): string {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Basic image URL validation used by live avatar previews. */
export function isPreviewableImageUrl(value?: string | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return /^(https?:\/\/|data:image\/)/i.test(trimmed);
}
