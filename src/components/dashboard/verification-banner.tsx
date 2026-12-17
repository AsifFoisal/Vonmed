"use client";

import Link from "next/link";
import { BadgeCheck, Clock, ShieldAlert, XCircle } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { VerificationStatusBadge } from "@/components/common/status-badges";

/**
 * Doctor-facing verification notice. Mirrors `doctorProfile.verificationStatus`
 * from `/auth/me` so specialists always know whether they are publicly listed.
 */
export function OperatorVerificationBanner({
  className,
}: {
  className?: string;
}) {
  const { user } = useAuth();
  const status = user?.doctorProfile?.verificationStatus;

  if (status === "approved") return null;

  if (status === "pending") {
    return (
      <Alert variant="warning" className={className}>
        <Clock aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <AlertTitle className="flex flex-wrap items-center gap-2">
            Verification in progress
            <VerificationStatusBadge status="pending" />
          </AlertTitle>
          <AlertDescription>
            Your profile is under admin review; it will appear in public search
            after approval.
          </AlertDescription>
        </div>
      </Alert>
    );
  }

  if (status === "rejected") {
    const feedback = user?.doctorProfile?.verificationFeedback?.trim();
    return (
      <Alert variant="destructive" className={className}>
        <XCircle aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <AlertTitle className="flex flex-wrap items-center gap-2">
            Verification needs attention
            <VerificationStatusBadge status="rejected" />
          </AlertTitle>
          <AlertDescription>
            Your credentials weren&apos;t approved, so your profile isn&apos;t
            listed in public search.{" "}
            {feedback
              ? `Reviewer feedback: “${feedback}” `
              : "Check your BMDC licence details and document, then resubmit. "}
            <Link
              href="/profile"
              className="font-semibold underline underline-offset-4 hover:no-underline"
            >
              Update professional credentials
            </Link>
          </AlertDescription>
        </div>
      </Alert>
    );
  }

  return (
    <Alert variant="info" className={className}>
      <ShieldAlert aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <AlertTitle className="flex flex-wrap items-center gap-2">
          Complete your professional credentials
          {status ? <VerificationStatusBadge status={status} /> : null}
        </AlertTitle>
        <AlertDescription>
          Add your BMDC registration number, licence document and practice
          details so our team can verify you and list your profile in public
          search.{" "}
          <Link
            href="/profile"
            className="inline-flex items-center gap-1 font-semibold underline underline-offset-4 hover:no-underline"
          >
            <BadgeCheck className="size-3.5" aria-hidden="true" />
            Go to credentials
          </Link>
        </AlertDescription>
      </div>
    </Alert>
  );
}
