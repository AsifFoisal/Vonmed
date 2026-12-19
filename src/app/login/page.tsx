"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/providers/auth-provider";
import { ApiClientError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleSignInButton } from "@/components/auth/google-signin-button";
import {
  authDividerClass,
  authDividerLineClass,
  authErrorClass,
  authHeadingClass,
  authInputClass,
  authLabelClass,
  authLinkClass,
  authMutedTextClass,
  authPrimaryButtonClass,
  authRequiredMarkClass,
  authSubheadingClass,
} from "@/components/auth/auth-ui";
import { getRoleDashboardPath } from "@/lib/utils";
import type { AuthUser } from "@/types/vonmed";

const REMEMBERED_EMAIL_KEY = "vonmed:remembered-email";

const subscribeToStorage = () => () => {};

function getRememberedEmail(): string {
  return window.localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? "";
}

function getRememberedEmailOnServer(): string {
  return "";
}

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
  const [rememberOverride, setRememberOverride] = useState<boolean | null>(
    null
  );
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const rememberedEmail = React.useSyncExternalStore(
    subscribeToStorage,
    getRememberedEmail,
    getRememberedEmailOnServer
  );
  const remember = rememberOverride ?? Boolean(rememberedEmail);

  const callbackUrl = searchParams.get("callbackUrl");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  useEffect(() => {
    if (rememberedEmail) {
      setValue("email", rememberedEmail, { shouldValidate: false });
    }
  }, [rememberedEmail, setValue]);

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
      if (remember) {
        window.localStorage.setItem(REMEMBERED_EMAIL_KEY, vals.email.trim());
      } else {
        window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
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
    <AuthShell mode="login" contentClassName="max-w-[400px]">
      <div className="text-center">
        <h1 className={authHeadingClass}>Welcome back!</h1>
        <p className={authSubheadingClass}>Sign in to your Vonmed account.</p>
      </div>

      {serverError && (
        <div className={`mt-6 ${authErrorClass}`} role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-7 space-y-4">
        <div>
          <Label htmlFor="login-email" className={authLabelClass}>
            Email <span className={authRequiredMarkClass}>*</span>
          </Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="you@example.com"
            className={authInputClass}
            {...register("email")}
          />
          {errors.email && (
            <p className="mt-1.5 text-xs text-danger">{errors.email.message}</p>
          )}
        </div>

        <div>
          <Label htmlFor="login-password" className={authLabelClass}>
            Password <span className={authRequiredMarkClass}>*</span>
          </Label>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              className={`${authInputClass} pr-11`}
              {...register("password")}
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((p) => !p)}
              className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 cursor-pointer rounded p-1 text-[#8b93a0] transition-colors hover:text-[#343b45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/30 dark:text-[#7c8aa0] dark:hover:text-white"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1.5 text-xs text-danger">
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pt-0.5">
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#5d6673] dark:text-[#9aa8c2]">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRememberOverride(event.target.checked)}
              className="h-4 w-4 cursor-pointer rounded-[4px] border-[#c5ccd6] accent-[#2563eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/30 dark:border-white/20"
            />
            Remember me
          </label>
          <Link href="/contact" className={`text-[13px] ${authLinkClass}`}>
            Need help?
          </Link>
        </div>

        <Button
          type="submit"
          size="lg"
          className={authPrimaryButtonClass}
          disabled={submitting}
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </Button>
      </form>

      <div className={`my-5 ${authDividerClass}`}>
        <div className={authDividerLineClass} />
        <span>Or continue with</span>
        <div className={authDividerLineClass} />
      </div>

      <GoogleSignInButton
        onCredential={handleGoogleCredential}
        disabled={submitting}
      />

      <p className={`mt-5 text-center ${authMutedTextClass}`}>
        New to Vonmed?{" "}
        <Link href="/register" className={authLinkClass}>
          Create an account
        </Link>
      </p>

      <div className="mt-6 border-t border-black/[0.06] pt-4 text-center dark:border-white/[0.08]">
        <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#9aa1ac] dark:text-[#66768f]">
          Demo access
        </p>
        <div className="mt-2 flex items-center justify-center gap-3 text-[12px] text-[#6b7280] dark:text-[#9aa8c2]">
          <button
            type="button"
            onClick={() => fillDemo("patient@vonmed.com", "Patient@1234")}
            className="cursor-pointer underline-offset-4 transition-colors hover:text-[#2563eb] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/30 dark:hover:text-[#7db4ff]"
          >
            Patient
          </button>
          <span className="text-[#c3c9d2] dark:text-[#3b4a60]">•</span>
          <button
            type="button"
            onClick={() => fillDemo("operator@vonmed.com", "Doctor@1234")}
            className="cursor-pointer underline-offset-4 transition-colors hover:text-[#2563eb] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/30 dark:hover:text-[#7db4ff]"
          >
            Doctor
          </button>
          <span className="text-[#c3c9d2] dark:text-[#3b4a60]">•</span>
          <button
            type="button"
            onClick={() => fillDemo("admin@vonmed.com", "Admin@1234")}
            className="cursor-pointer underline-offset-4 transition-colors hover:text-[#2563eb] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/30 dark:hover:text-[#7db4ff]"
          >
            Admin
          </button>
        </div>
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <AuthShell mode="login" contentClassName="max-w-[400px]">
          <div className="h-[520px]" />
        </AuthShell>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
