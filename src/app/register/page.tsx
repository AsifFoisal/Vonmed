"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  User as UserIcon,
  Stethoscope,
  CheckCircle2,
  Circle,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  CalendarCheck,
  Sparkles,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";
import { cn, getRoleDashboardPath } from "@/lib/utils";

const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name must be 80 characters or fewer"),
    email: z
      .string()
      .trim()
      .max(160, "Email is too long")
      .email("Please enter a valid email address"),
    password: z
      .string()
      .max(128, "Password is too long")
      .min(6, "At least 6 characters")
      .regex(/[A-Z]/, "Must include at least one uppercase letter")
      .regex(/[a-z]/, "Must include at least one lowercase letter"),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your password")
      .max(128, "Password is too long"),
    role: z.enum(["user", "operator"]),
    image: z
      .string()
      .trim()
      .optional()
      .refine(
        (v) => !v || v.startsWith("http://") || v.startsWith("https://") || v.startsWith("/"),
        "Enter a valid image URL starting with https:// or /"
      ),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser, googleLogin } = useAuth();
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "user",
      image: "",
    },
  });

  const role = useWatch({ control, name: "role" }) ?? "user";
  const passwordValue = useWatch({ control, name: "password" }) || "";
  const imageValue = useWatch({ control, name: "image" }) || "";
  const nameValue = useWatch({ control, name: "name" }) || "";

  const rules = [
    { label: "Minimum 6 characters", ok: passwordValue.length >= 6 },
    { label: "At least one uppercase letter (A–Z)", ok: /[A-Z]/.test(passwordValue) },
    { label: "At least one lowercase letter (a–z)", ok: /[a-z]/.test(passwordValue) },
  ];

  const onSubmit = async (vals: RegisterFormValues) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const createdUser = await registerUser({
        name: vals.name,
        email: vals.email,
        password: vals.password,
        role: vals.role,
        image: vals.image?.trim() || undefined,
      });
      toast.success(`Welcome to Vonmed, ${createdUser.name.split(" ")[0]}!`);
      router.replace(getRoleDashboardPath(createdUser.role));
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
        toast.error(err.message);
        if (err.errors) {
          for (const fieldErr of err.errors) {
            if (
              ["name", "email", "password", "role", "image"].includes(
                fieldErr.path
              )
            ) {
              setError(fieldErr.path as keyof RegisterFormValues, {
                message: fieldErr.message,
              });
            }
          }
        }
      } else {
        setServerError("Registration failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setServerError(null);
      setSubmitting(true);
      try {
        const u = await googleLogin(credential, role);
        toast.success(`Welcome to Vonmed, ${u.name.split(" ")[0]}!`);
        router.replace(getRoleDashboardPath(u.role));
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Google Sign-In failed.";
        setServerError(msg);
        toast.error(msg);
      } finally {
        setSubmitting(false);
      }
    },
    [googleLogin, role, router]
  );

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left Brand Panel */}
      <aside className="hidden flex-col justify-between bg-gradient-to-br from-primary-deep via-[#0B5563] to-[#083B45] p-12 text-white lg:col-span-5 lg:flex">
        <Link href="/" className="font-display text-2xl font-bold tracking-tight">
          Von<span className="text-elevated">med</span>
        </Link>

        <div className="space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-elevated">
            Join Vonmed Today
          </p>
          <h1 className="font-display text-4xl font-bold leading-tight">
            Built for both patients seeking clarity and specialists managing
            modern clinics.
          </h1>
          <ul className="space-y-4 pt-2 text-sm text-white/85">
            <li className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-elevated" />
              <span>Strict role protection and verified clinical onboarding</span>
            </li>
            <li className="flex items-start gap-3">
              <CalendarCheck className="mt-0.5 h-5 w-5 shrink-0 text-elevated" />
              <span>Real-time slot collision protection across all bookings</span>
            </li>
            <li className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-elevated" />
              <span>AI symptom guidance mapped directly to active doctors</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-white/65">
          © 2026 Vonmed Healthcare Platform
        </p>
      </aside>

      {/* Right Register Form */}
      <main className="flex flex-col justify-between bg-background px-4 py-8 sm:px-8 lg:col-span-7">
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <VonmedLogo href="/" />
          </div>
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-lg py-6">
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-sm">
            <h2 className="font-display text-2xl font-bold text-foreground">
              Create your Vonmed account
            </h2>
            <p className="mt-1 text-sm text-muted">
              Select your account role to tailor your clinical workspace.
            </p>

            {serverError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 p-3 text-xs text-danger">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              {/* Role Cards */}
              <div>
                <Label className="mb-2 block">Account Type</Label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setValue("role", "user")}
                    className={cn(
                      "flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition-all",
                      role === "user"
                        ? "border-primary bg-primary/10 ring-1 ring-primary"
                        : "border-border bg-background hover:border-primary/40"
                    )}
                  >
                    <UserIcon
                      className={cn(
                        "h-5 w-5",
                        role === "user" ? "text-primary" : "text-muted"
                      )}
                    />
                    <span className="font-display text-sm font-semibold text-foreground">
                      Patient
                    </span>
                    <span className="text-[11px] text-muted">
                      Book slots & download prescriptions
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setValue("role", "operator")}
                    className={cn(
                      "flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border p-3.5 text-left transition-all",
                      role === "operator"
                        ? "border-primary bg-primary/10 ring-1 ring-primary"
                        : "border-border bg-background hover:border-primary/40"
                    )}
                  >
                    <Stethoscope
                      className={cn(
                        "h-5 w-5",
                        role === "operator" ? "text-primary" : "text-muted"
                      )}
                    />
                    <span className="font-display text-sm font-semibold text-foreground">
                      Doctor‑Operator
                    </span>
                    <span className="text-[11px] text-muted">
                      Manage schedule, patients & Rx
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="reg-name">Full Name</Label>
                  <Input
                    id="reg-name"
                    autoComplete="name"
                    maxLength={80}
                    placeholder="e.g. Dr. Anika Rahman"
                    className="mt-1.5"
                    {...register("name")}
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-danger">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor="reg-email">Email Address</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={160}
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
              </div>

              {/* Optional Profile Image URL with live preview */}
              <div>
                <Label htmlFor="reg-image">
                  Profile Image URL (Optional)
                </Label>
                <div className="mt-1.5 flex items-center gap-3">
                  <Avatar className="h-11 w-11 shrink-0">
                    <AvatarImage src={imageValue || undefined} alt="Avatar preview" />
                    <AvatarFallback>
                      {nameValue ? nameValue.slice(0, 2).toUpperCase() : "VM"}
                    </AvatarFallback>
                  </Avatar>
                  <Input
                    id="reg-image"
                    placeholder="https://images.unsplash.com/..."
                    {...register("image")}
                  />
                </div>
                {errors.image && (
                  <p className="mt-1 text-xs text-danger">
                    {errors.image.message}
                  </p>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="reg-pass">Password</Label>
                  <div className="relative mt-1.5">
                    <Input
                      id="reg-pass"
                      type={showPass ? "text" : "password"}
                      autoComplete="new-password"
                      maxLength={128}
                      placeholder="Min 6 chars"
                      className="pr-10"
                      {...register("password")}
                    />
                    <button
                      type="button"
                      aria-label={showPass ? "Hide password" : "Show password"}
                      onClick={() => setShowPass((p) => !p)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-muted hover:text-foreground"
                    >
                      {showPass ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="reg-confirm">Confirm Password</Label>
                  <Input
                    id="reg-confirm"
                    type={showPass ? "text" : "password"}
                    autoComplete="new-password"
                    maxLength={128}
                    placeholder="Re-enter password"
                    className="mt-1.5"
                    {...register("confirmPassword")}
                  />
                  {errors.confirmPassword && (
                    <p className="mt-1 text-xs text-danger">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Live Password Rules Checklist */}
              <div className="rounded-xl border border-border bg-background/80 p-3 space-y-1.5">
                {rules.map((r) => (
                  <div
                    key={r.label}
                    className={cn(
                      "flex items-center gap-2 text-xs transition-colors",
                      r.ok ? "text-success font-medium" : "text-muted"
                    )}
                  >
                    {r.ok ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>{r.label}</span>
                  </div>
                ))}
              </div>

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitting}
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Create {role === "operator" ? "Specialist" : "Patient"} Account
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-muted">
              <div className="h-px flex-1 bg-border" />
              <span>OR</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <GoogleSignInButton
              role={role}
              onCredential={handleGoogleCredential}
              disabled={submitting}
            />

            <p className="mt-6 text-center text-sm text-muted">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-primary hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
