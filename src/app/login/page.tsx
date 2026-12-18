"use client";

import React, { Suspense, useCallback, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  CalendarCheck,
  FileText,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/providers/auth-provider";
import { ApiClientError } from "@/lib/api";
import { VonmedLogo } from "@/components/brand/vonmed-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";
import { getRoleDashboardPath } from "@/lib/utils";
import type { AuthUser } from "@/types/vonmed";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function isCompatibleCallback(callbackUrl: string | null, user: AuthUser): boolean {
  if (!callbackUrl || !callbackUrl.startsWith("/")) return false;
  if (callbackUrl.startsWith("/dashboard/admin") && user.role !== "admin")
    return false;
  if (callbackUrl.startsWith("/dashboard/operator") && user.role !== "operator")
    return false;
  if (callbackUrl.startsWith("/dashboard/patient") && user.role !== "user")
    return false;
  if (callbackUrl.startsWith("/checkout") && user.role !== "user") return false;
  return true;
}

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, googleLogin } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const callbackUrl = searchParams.get("callbackUrl");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const completeRedirect = useCallback(
    (signedInUser: AuthUser) => {
      const firstName = signedInUser.name.split(" ")[0];
      toast.success(`Welcome back, ${firstName}`);
      if (isCompatibleCallback(callbackUrl, signedInUser)) {
        router.replace(callbackUrl!);
      } else {
        router.replace(getRoleDashboardPath(signedInUser.role));
      }
    },
    [callbackUrl, router]
  );

  const onSubmit = async (vals: LoginFormValues) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const u = await login(vals.email, vals.password);
      completeRedirect(u);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Unable to sign in. Please verify your credentials.";
      setServerError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setServerError(null);
      setSubmitting(true);
      try {
        const u = await googleLogin(credential);
        completeRedirect(u);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Google Sign-In failed.";
        setServerError(msg);
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [googleLogin, completeRedirect]
  );

  const fillDemo = (email: string, password: string) => {
    setValue("email", email, { shouldValidate: true });
    setValue("password", password, { shouldValidate: true });
    setServerError(null);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left Brand Panel */}
      <aside className="hidden flex-col justify-between bg-gradient-to-br from-primary-deep via-[#0B5563] to-[#083B45] p-12 text-white lg:col-span-5 lg:flex">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-display text-2xl font-bold tracking-tight">
            Von<span className="text-elevated">med</span>
          </Link>
        </div>

        <div className="space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-elevated">
            Bangladesh Specialist Network
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight">
            Your medical appointments, prescriptions, and specialist care in one
            place.
          </h1>
          <ul className="space-y-4 pt-2 text-sm text-white/85">
            <li className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-elevated" />
              <span>BMDC-verified consultants across 6+ specialties</span>
            </li>
            <li className="flex items-start gap-3">
              <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-elevated" />
              <span>Instant online & clinic slot confirmations</span>
            </li>
            <li className="flex items-start gap-3">
              <FileText className="mt-0.5 h-5 w-5 shrink-0 text-elevated" />
              <span>Downloadable PDF receipts and digital prescriptions</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-white/65">
          © 2026 Vonmed Healthcare Platform • Emergency: 999
        </p>
      </aside>

      {/* Right Login Card */}
      <main className="flex flex-col justify-between bg-background px-4 py-8 sm:px-8 lg:col-span-7">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <VonmedLogo href="/" />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-8">
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-sm">
            <h2 className="font-display text-2xl font-bold text-foreground">
              Sign in to Vonmed
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              Access your patient bookings, doctor queue, or admin console.
            </p>

            {serverError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div>
                <Label htmlFor="login-email">Email Address</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@domain.com"
                  className="mt-1.5"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-danger">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="login-password">Password</Label>
                <div className="relative mt-1.5">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="pr-10"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-danger">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign In
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-muted">
              <div className="h-px flex-1 bg-border" />
              <span>OR</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <GoogleSignInButton
              onCredential={handleGoogleCredential}
              disabled={submitting}
            />

            {/* Quick Demo Fill Helpers */}
            <div className="mt-5 rounded-xl border border-border bg-background/80 p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                Quick Demo Credentials
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => fillDemo("patient@vonmed.com", "Patient@1234")}
                  className="cursor-pointer rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium hover:border-primary hover:text-primary"
                >
                  Patient
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("operator@vonmed.com", "Doctor@1234")}
                  className="cursor-pointer rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium hover:border-primary hover:text-primary"
                >
                  Doctor-Operator
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("admin@vonmed.com", "Admin@1234")}
                  className="cursor-pointer rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium hover:border-primary hover:text-primary"
                >
                  Admin
                </button>
              </div>
            </div>

            <p className="mt-6 text-center text-sm text-muted">
              New to Vonmed?{" "}
              <Link
                href="/register"
                className="font-semibold text-primary hover:underline"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <LoginFormInner />
    </Suspense>
  );
}
