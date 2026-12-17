import { Suspense } from "react";
import type { Metadata } from "next";
import { FullPageLoader } from "@/components/common/full-page-loader";
import { ProfileClient } from "./ProfileClient";

export const metadata: Metadata = {
  title: "My Profile",
  description:
    "Manage your Vonmed personal information, password, saved specialists and professional credentials.",
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <Suspense fallback={<FullPageLoader label="Loading your profile…" />}>
      <ProfileClient />
    </Suspense>
  );
}
