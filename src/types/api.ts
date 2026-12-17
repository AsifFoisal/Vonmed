/**
 * Vonmed API v1.0 — shared contract types.
 * These mirror the Express + MongoDB backend response shapes exactly.
 */

export type Role = "user" | "operator" | "admin";
export type VerificationStatus = "pending" | "approved" | "rejected";
export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "in-progress"
  | "completed"
  | "cancelled";
export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded";
export type SlotMode = "in-person" | "online";
export type SlotStatus = "open" | "booked" | "closed";
export type Attendance = "unmarked" | "present" | "absent";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiFieldError {
  path: string;
  message: string;
}

export interface Department {
  _id: string;
  name: string;
  slug: string;
  icon: string;
  description: string;
  doctorCount?: number;
  isActive: boolean;
}

export interface DoctorCard {
  _id: string;
  name: string;
  image: string;
  email?: string;
  department: { _id: string; name: string; slug: string };
  clinicName: string;
  location: string;
  fee: number;
  experienceYears: number;
  verifiedBadge: boolean;
  ratingAvg: number;
  ratingCount: number;
  conditionsTreated: string[];
  licenseNumber: string;
}

export interface DoctorDetail extends DoctorCard {
  bio: string;
  doctorProfile: {
    verificationStatus: VerificationStatus;
    ratingAvg: number;
    ratingCount: number;
  };
  verificationStatus: VerificationStatus;
}

export interface Slot {
  _id: string;
  doctorId: string;
  date: string;
  startTime: string;
  endTime: string;
  fee: number;
  mode: SlotMode;
  status: SlotStatus;
}

export interface Review {
  _id: string;
  rating: number;
  comment: string;
  patient: { name: string; image: string };
  createdAt: string;
}

export interface Testimonial {
  _id: string;
  patientName: string;
  location: string;
  quote: string;
  rating: number;
  image?: string;
}

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface Prescription {
  medications: Medication[];
  advice?: string;
  notes?: string;
}

export interface AppointmentDoctor {
  _id: string;
  name: string;
  image: string;
  department: { name: string };
  clinicName: string;
  licenseNumber: string;
}

export interface AppointmentPatient {
  _id: string;
  name: string;
  image: string;
  phone?: string;
  email?: string;
}

export interface AppointmentPayment {
  transactionId: string;
  bookingRef: string;
  amount: number;
  status: PaymentStatus;
  paidAt?: string;
}

export interface Appointment {
  _id: string;
  slotId: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: SlotMode;
  fee: number;
  status: AppointmentStatus;
  paymentStatus: "unpaid" | "paid" | "refunded";
  symptoms?: string;
  attendance: Attendance;
  prescription?: Prescription;
  cancelReason?: string;
  createdAt: string;
  doctor: AppointmentDoctor;
  patient: AppointmentPatient;
  payment?: AppointmentPayment;
}

export interface Payment {
  _id: string;
  transactionId: string;
  bookingRef: string;
  amount: number;
  currency: "BDT";
  status: PaymentStatus;
  paidAt?: string;
  createdAt: string;
  appointment: Pick<Appointment, "_id" | "date" | "startTime" | "mode"> & {
    doctor: { name: string };
  };
}

export interface AdminDoctor extends DoctorCard {
  email: string;
  phone?: string;
  createdAt: string;
  doctorProfile: {
    verificationStatus: VerificationStatus;
    licenseDocumentUrl: string;
    licenseNumber: string;
    verificationFeedback?: string;
  };
  isSuspended: boolean;
}

export interface AdminUser {
  _id: string;
  name: string;
  email: string;
  role: Role;
  image: string;
  isSuspended: boolean;
  createdAt: string;
  doctorProfile?: { verificationStatus: VerificationStatus };
}

export interface AuthUserDoctorProfile {
  verificationStatus: VerificationStatus;
  department?: Department;
  licenseNumber?: string;
  licenseDocumentUrl?: string;
  clinicName?: string;
  experienceYears?: number;
  fee?: number;
  conditionsTreated?: string[];
  verifiedBadge?: boolean;
  ratingAvg?: number;
  ratingCount?: number;
  verificationFeedback?: string;
}

export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  role: Role;
  image: string;
  phone?: string;
  bio?: string;
  location?: string;
  isSuspended: boolean;
  createdAt: string;
  doctorProfile?: AuthUserDoctorProfile;
}

/* --------------------------------------------------------------------------
 * Response envelopes
 * ------------------------------------------------------------------------ */

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface MeResponse {
  user: AuthUser;
}

export interface DepartmentsResponse {
  departments: Department[];
}

export interface DoctorsResponse {
  doctors: DoctorCard[];
  meta: PaginationMeta;
}

export interface FeaturedDoctorsResponse {
  doctors: DoctorCard[];
}

export interface DoctorDetailResponse {
  doctor: DoctorDetail;
  reviews: Review[];
}

export interface SlotsResponse {
  slots: Slot[];
}

export interface PublicStats {
  totalDoctors: number;
  totalPatients: number;
  consultationsCompleted: number;
  satisfactionRate: number;
  cities: number | string[];
  departmentsCount: number;
}

export interface StatsResponse {
  stats: PublicStats;
}

export interface TestimonialsResponse {
  testimonials: Testimonial[];
}

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AiChatResponse {
  reply: string;
  departments: Array<{ name: string; slug: string }>;
  doctors: DoctorCard[];
  urgency: "low" | "medium" | "high";
  disclaimer: string;
}

export interface ContactTicket {
  _id?: string;
  ticketId?: string;
  reference?: string;
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  status?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface ContactResponse {
  ticket: ContactTicket;
}

export interface UpdateProfilePayload {
  name?: string;
  phone?: string;
  bio?: string;
  location?: string;
  image?: string;
  doctorProfile?: {
    department?: string;
    licenseNumber?: string;
    licenseDocumentUrl?: string;
    clinicName?: string;
    experienceYears?: number;
    fee?: number;
    conditionsTreated?: string[];
  };
}

export interface AppointmentsResponse {
  appointments: Appointment[];
  meta: PaginationMeta;
}

export interface AppointmentDetailResponse {
  appointment: Appointment;
  patientHistory?: Appointment[];
}

export interface PaymentsResponse {
  payments: Payment[];
}

export interface PrescriptionResponse {
  appointment: Appointment;
}

export interface SlotResponse {
  slot: Slot;
}

export interface SlotPayload {
  date: string;
  startTime: string;
  endTime: string;
  fee: number;
  mode: SlotMode;
}

export interface OperatorAnalytics {
  summary: {
    totalAppointments: number;
    completedAppointments: number;
    cancelledAppointments: number;
    totalRevenue: number;
    avgRating: number;
    ratingCount: number;
  };
  monthly: Array<{ month: string; appointments: number; revenue: number }>;
  recentPayments: Payment[];
}

export interface AdminAnalytics {
  summary: {
    totalRevenue: number;
    totalUsers: number;
    totalPatients: number;
    totalDoctors: number;
    pendingVerifications: number;
    activeAppointments: number;
  };
  revenueByMonth: Array<{ month: string; revenue: number }>;
  topDepartments: Array<{ name: string; appointments: number; revenue: number }>;
  roleBreakdown: Array<{ role: Role; count: number }>;
}

export interface AdminDoctorsResponse {
  doctors: AdminDoctor[];
  meta: PaginationMeta;
}

export interface AdminUsersResponse {
  users: AdminUser[];
  meta: PaginationMeta;
}

export interface AdminTransactionsResponse {
  payments: Payment[];
  meta: PaginationMeta;
  summary: {
    totalAmount: number;
    paidAmount: number;
  };
}

export interface DepartmentPayload {
  name: string;
  slug: string;
  icon: string;
  description: string;
  isActive: boolean;
}
