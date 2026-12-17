"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bookmark,
  BriefcaseMedical,
  CalendarDays,
  KeyRound,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { FullPageLoader } from "@/components/common/full-page-loader";
import { RoleBadge } from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
import { PersonalInfoTab } from "@/components/profile/personal-info-tab";
import { ProfessionalCredentialsTab, CredentialsUnavailable } from "@/components/profile/professional-credentials-tab";
import { SavedSpecialistsTab } from "@/components/profile/saved-specialists-tab";
import { SecurityTab } from "@/components/profile/security-tab";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { dashboardPathForRole } from "@/lib/roles";
import { buildLoginUrl } from "@/lib/session";
import { formatDateValue } from "@/lib/utils";

const PROFILE_TABS = ["personal", "security", "saved", "credentials"] as const;
type ProfileTab = (typeof PROFILE_TABS)[number];

function parseProfileTab(value: string | null): ProfileTab {
  return value && (PROFILE_TABS as readonly string[]).includes(value)
    ? (value as ProfileTab)
    : "personal";
}

export function ProfileClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = parseProfileTab(searchParams.get("tab"));
  const { user, loading } = useAuth();

  React.useEffect(() => {
    if (!loading && !user) {
      router.replace(buildLoginUrl("/profile"));
    }
  }, [loading, user, router]);

  if (loading) {
    return <FullPageLoader label="Loading your profile…" />;
  }

  if (!user) {
    return <FullPageLoader label="Redirecting you to sign in…" />;
  }

  return (
    <div className="bg-background">
      {/* Profile header */}
      <section className="hero-mesh relative overflow-hidden border-b border-border">
        <div className="hero-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="container-page relative py-8 sm:py-10">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex items-center gap-2 text-xs text-muted-foreground"
          >
            <Link
              href="/"
              className="rounded-md transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-foreground">My Profile</span>
          </nav>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 min-[420px]:flex-row min-[420px]:items-center">
              <UserAvatar
                src={user.image}
                name={user.name}
                className="size-20 text-2xl ring-4 ring-primary/10"
                sizes="80px"
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                    {user.name}
                  </h1>
                  <RoleBadge role={user.role} />
                </div>
                <p className="mt-1 truncate text-sm text-muted-foreground">{user.email}</p>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  Member since {formatDateValue(user.createdAt, "d MMMM yyyy")}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button asChild>
                <Link href={dashboardPathForRole(user.role)}>
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  Go to dashboard
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/doctors">Find a specialist</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Settings tabs */}
      <section className="section-pad bg-background" aria-label="Profile settings">
        <div className="container-page">
          <Tabs defaultValue={initialTab} className="w-full">
            <TabsList className="h-auto min-h-11 w-full justify-start p-1 sm:w-fit">
              <TabsTrigger value="personal">
                <UserRound aria-hidden="true" />
                Personal
              </TabsTrigger>
              <TabsTrigger value="security">
                <KeyRound aria-hidden="true" />
                Security
              </TabsTrigger>
              <TabsTrigger value="saved">
                <Bookmark aria-hidden="true" />
                Saved Specialists
              </TabsTrigger>
              <TabsTrigger value="credentials">
                <BriefcaseMedical aria-hidden="true" />
                Professional Credentials
              </TabsTrigger>
            </TabsList>

            <TabsContent value="personal">
              <PersonalInfoTab user={user} />
            </TabsContent>

            <TabsContent value="security">
              <SecurityTab />
            </TabsContent>

            <TabsContent value="saved">
              <SavedSpecialistsTab />
            </TabsContent>

            <TabsContent value="credentials">
              {user.role === "operator" ? (
                <ProfessionalCredentialsTab user={user} />
              ) : (
                <CredentialsUnavailable role={user.role} />
              )}
            </TabsContent>
          </Tabs>

          <p className="mt-8 flex items-center justify-center gap-2 text-center text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            Your profile details are private to your Vonmed account. Need help?{" "}
            <Link
              href="/contact"
              className="font-semibold text-primary underline-offset-2 hover:underline"
            >
              Contact support
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}
