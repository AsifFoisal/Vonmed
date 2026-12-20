import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { DoctorProfileClient } from "@/components/doctors/doctor-profile-client";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Specialist Profile & Booking",
  description:
    "View specialist credentials, patient reviews, and open consultation slots to book immediately on Vonmed.",
});

export default async function DoctorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <DoctorProfileClient doctorId={id} />
      <Footer />
    </div>
  );
}
