export const APP_NAME = "Vonmed";

export const BD_CITIES = [
  "Dhaka",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
] as const;

export const SUPPORT = {
  hotline: "+880 9612 345678",
  hotlineHref: "tel:+8809612345678",
  email: "support@vonmed.com",
  emergency: "999",
  ambulance: "16263",
  address: "House 42 (5th Floor), Gulshan Avenue, Gulshan 2, Dhaka 1212, Bangladesh",
  hoursWeekday: "Saturday – Thursday · 9:00 AM – 9:00 PM",
  hoursFriday: "Friday · 2:00 PM – 9:00 PM (emergency line 999 is 24/7)",
} as const;

export const APPOINTMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  "in-progress": "In Progress",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  paid: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const VERIFICATION_STATUS_LABEL: Record<string, string> = {
  pending: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
};

export const SLOT_MODE_LABEL: Record<string, string> = {
  "in-person": "In-Person",
  online: "Online",
};

export const CONDITION_SUGGESTIONS = [
  "Hypertension",
  "Type 2 Diabetes",
  "Migraine",
  "Asthma",
  "Chest pain",
  "Fever",
  "Eczema",
  "Knee pain",
  "Thyroid disorders",
  "Allergic rhinitis",
] as const;

/** Fixed Lucide icon choices for admin department management. */
export const DEPARTMENT_ICON_OPTIONS = [
  { value: "HeartPulse", label: "Heart & Cardiology" },
  { value: "Brain", label: "Brain & Neurology" },
  { value: "Baby", label: "Child & Pediatrics" },
  { value: "Sparkles", label: "Skin & Dermatology" },
  { value: "Bone", label: "Bones & Orthopedics" },
  { value: "Stethoscope", label: "General Medicine" },
  { value: "Activity", label: "Internal Medicine" },
  { value: "Pill", label: "Pharmacy / Medicine" },
  { value: "Syringe", label: "Immunization" },
  { value: "Eye", label: "Eye Care" },
  { value: "Ear", label: "ENT" },
  { value: "Droplets", label: "Diabetes & Hormones" },
  { value: "Wind", label: "Respiratory" },
  { value: "Microscope", label: "Diagnostics" },
  { value: "Smile", label: "Dental & Oral" },
  { value: "Heart", label: "Women's Health" },
  { value: "Shield", label: "Preventive Care" },
] as const;

export const SUPPORTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const PAYMENTS_SANDBOX_NOTICE =
  "Payments are processed securely via SSLCommerz sandbox in this demo.";

export const AI_DISCLAIMER =
  "Vonmed AI provides general health information and triage guidance only — it is not a diagnosis or a substitute for a consultation with a registered physician. In an emergency, call 999 immediately.";

/** Seeded demo accounts from the Vonmed API seed script. */
export const DEMO_ACCOUNTS = [
  { role: "Patient", email: "patient@vonmed.com", password: "Patient@1234" },
  { role: "Doctor / Operator", email: "operator@vonmed.com", password: "Doctor@1234" },
  { role: "Admin", email: "admin@vonmed.com", password: "Admin@1234" },
] as const;
