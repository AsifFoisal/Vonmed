import type { Metadata } from "next";
import { DoctorDetailClient } from "./DoctorDetailClient";

interface DoctorPageProps {
  params: Promise<{ id: string }>;
}

interface PublicDoctorShape {
  name?: string;
  clinicName?: string;
  location?: string;
  fee?: number;
  experienceYears?: number;
  department?: { name?: string };
  bio?: string;
}

function apiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? "").trim().replace(/\/+$/, "");
}

async function fetchDoctorForMetadata(id: string): Promise<PublicDoctorShape | null> {
  const base = apiBase();
  if (!base || !/^[a-f0-9]{24}$/i.test(id)) return null;
  try {
    const response = await fetch(`${base}/doctors/${encodeURIComponent(id)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      data?: { doctor?: PublicDoctorShape };
      doctor?: PublicDoctorShape;
    };
    return payload?.data?.doctor ?? payload?.doctor ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: DoctorPageProps): Promise<Metadata> {
  const { id } = await params;
  const doctor = await fetchDoctorForMetadata(id);
  const fallbackTitle = "Specialist Profile";
  const fallbackDescription =
    "View verified specialist credentials, consultation fees, patient reviews and available slots, then book online with Vonmed.";

  if (!doctor?.name) {
    return {
      title: fallbackTitle,
      description: fallbackDescription,
      alternates: { canonical: `/doctors/${id}` },
    };
  }

  const specialty = doctor.department?.name ? `${doctor.department.name} Specialist` : "Specialist";
  const clinic = [doctor.clinicName, doctor.location].filter(Boolean).join(", ");
  const description = `Book ${doctor.name} (${specialty})${clinic ? ` at ${clinic}` : ""} on Vonmed. View consultation fees, patient reviews and available online or in-clinic slots.`;

  return {
    title: `${doctor.name} — ${specialty}`,
    description,
    alternates: { canonical: `/doctors/${id}` },
    openGraph: {
      title: `${doctor.name} — ${specialty} | Vonmed`,
      description,
      url: `/doctors/${id}`,
      siteName: "Vonmed",
      type: "profile",
    },
    twitter: {
      card: "summary",
      title: `${doctor.name} — ${specialty} | Vonmed`,
      description,
    },
  };
}

export default async function DoctorDetailPage({ params }: DoctorPageProps) {
  const { id } = await params;
  return <DoctorDetailClient doctorId={id} />;
}
