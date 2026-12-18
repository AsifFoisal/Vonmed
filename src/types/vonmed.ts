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
  nextAvailableSlot?: {
    _id: string;
    date: string;
    startTime: string;
    mode: "in-person" | "online";
  } | null;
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
  mode: "in-person" | "online";
  status: "open" | "booked" | "closed";
}

export interface Review {
  _id: string;
  appointmentId?: string;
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

export interface PrescriptionMedication {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface Prescription {
  medications: PrescriptionMedication[];
  advice?: string;
  notes?: string;
}

export interface Appointment {
  _id: string;
  slotId: string;
  date: string;
  startTime: string;
  endTime: string;
  mode: "in-person" | "online";
  fee: number;
  status: AppointmentStatus;
  paymentStatus: "unpaid" | "paid" | "refunded";
  symptoms?: string;
  attendance: "unmarked" | "present" | "absent";
  prescription?: Prescription;
  cancelReason?: string;
  createdAt: string;
  doctor: {
    _id: string;
    name: string;
    image: string;
    department: { name: string };
    clinicName: string;
    licenseNumber: string;
  };
  patient: {
    _id: string;
    name: string;
    image: string;
    phone?: string;
    email?: string;
  };
  payment?: {
    transactionId: string;
    bookingRef: string;
    amount: number;
    status: PaymentStatus;
    paidAt?: string;
  };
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
  patient?: { _id: string; name: string; email?: string };
  doctor?: { _id: string; name: string; email?: string };
  appointment?: Pick<Appointment, "_id" | "date" | "startTime" | "mode"> & {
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
  doctorProfile?: {
    verificationStatus: VerificationStatus;
    verificationFeedback?: string;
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
  };
}

export interface PublicStats {
  totalDoctors: number;
  totalPatients: number;
  consultationsCompleted: number;
  satisfactionRate: number;
  cities: number;
  departmentsCount: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AiChatResponse {
  reply: string;
  departments: { name: string; slug: string }[];
  doctors: DoctorCard[];
  urgency: "low" | "medium" | "high";
  disclaimer: string;
}

export interface ContactTicket {
  _id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "resolved";
  createdAt: string;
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
  monthly: { month: string; appointments: number; revenue: number }[];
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
  revenueByMonth: { month: string; revenue: number }[];
  topDepartments: { name: string; appointments: number; revenue: number }[];
  roleBreakdown: { role: string; count: number }[];
}

export interface ApiFieldError {
  path: string;
  message: string;
}

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
}

export interface ApiErrorEnvelope {
  success: false;
  message: string;
  errors?: ApiFieldError[];
}
