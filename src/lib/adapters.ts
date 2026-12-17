import type { DoctorCard } from "@/types/api";

/**
 * The saved-doctors endpoint may return doctor cards directly, wrapped in
 * `{ doctor }`, or under a few common collection keys. Normalise defensively
 * so the UI works with every valid shape of the Vonmed API response.
 */
export function normalizeSavedDoctors(payload: unknown): DoctorCard[] {
  if (!payload) return [];
  const root = payload as Record<string, unknown> | unknown[];
  let list: unknown[] = [];
  if (Array.isArray(root)) {
    list = root;
  } else if (root && typeof root === "object") {
    const candidates = ["doctors", "savedDoctors", "saved", "items", "results"];
    for (const key of candidates) {
      const value = (root as Record<string, unknown>)[key];
      if (Array.isArray(value)) {
        list = value;
        break;
      }
    }
  }

  const seen = new Set<string>();
  const doctors: DoctorCard[] = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const candidate = (record.doctor ?? record.doctorId ?? entry) as Partial<DoctorCard>;
    if (
      candidate &&
      typeof candidate === "object" &&
      typeof candidate._id === "string" &&
      typeof candidate.name === "string" &&
      !seen.has(candidate._id)
    ) {
      seen.add(candidate._id);
      doctors.push(candidate as DoctorCard);
    }
  }
  return doctors;
}

/** Extract an appointment id from create-appointment responses of varying shapes. */
export function extractAppointmentId(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  const direct = record._id;
  if (typeof direct === "string" && direct) return direct;
  const nested = record.appointment;
  if (nested && typeof nested === "object") {
    const id = (nested as Record<string, unknown>)._id;
    if (typeof id === "string" && id) return id;
  }
  return null;
}

/** Extract a contact ticket reference from unknown ticket shapes. */
export function extractTicketReference(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  const candidates = [record.ticketId, record.reference, record._id];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
  }
  const ticket = record.ticket;
  if (ticket && typeof ticket === "object") {
    return extractTicketReference(ticket);
  }
  return null;
}
