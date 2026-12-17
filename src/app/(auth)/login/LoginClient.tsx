"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Eye, EyeOff, Loader2, LockKeyhole, Mail, Wand2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { FullPageLoader } from "@/components/common/full-page-loader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getErrorMessage } from "@/lib/errors";
import { DEMO_ACCOUNTS } from "@/lib/constants";
import { resolvePostAuthRedirect } from "@/lib/roles";
import { cn, firstName } from "@/lib/utils";
import { emailSchema } from "@/lib/validation";

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
});

type LoginValues = z.infer<typeof loginSchema>;

function FieldMessage({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs font-medium text-danger" role="alert">
      {message}
    </p>
  );
}

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const { user, loading, login, googleLogin } = useAuth();
  const [showPassword, setShowPassword] = React.useState(false);
  const [rootError, setRootError] = React.useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  React.useEffect(() => {
    if (!loading && user) {
      router.replace(resolvePostAuthRedirect(user.role, callbackUrl));
    }
  }, [loading, user, callbackUrl, router]);

  const registerHref = callbackUrl
    ? `/register?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : "/register";

  const applyServerErrors = React.useCallback(
    (error: unknown, fallback: string) => {
      const apiErrors =
        error && typeof error === "object" && "errors" in error
          ? ((error as { errors?: Array<{ path: string; message: string }> }).errors ?? [])
          : [];
      let mapped = false;
      for (const item of apiErrors) {
        const field = item.path.split(".")[0];
        if (field === "email" || field === "password") {
          setError(field, { type: "server", message: item.message });
          mapped = true;
        }
      }
      if (!mapped) setRootError(getErrorMessage(error, fallback));
    },
    [setError]
  );

  const onSubmit = async (values: LoginValues) => {
    setRootError(null);
    clearErrors();
    try {
      const authUser = await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      toast.success(`Welcome back, ${firstName(authUser.name)}!`);
      router.replace(resolvePostAuthRedirect(authUser.role, callbackUrl));
    } catch (error) {
      applyServerErrors(error, "We couldn't sign you in. Please check your details and try again.");
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    setRootError(null);
    setGoogleBusy(true);
    try {
      const authUser = await googleLogin({ credential });
      toast.success(`Welcome back, ${firstName(authUser.name)}!`);
      router.replace(resolvePostAuthRedirect(authUser.role, callbackUrl));
    } catch (error) {
      applyServerErrors(error, "Google sign-in failed. Please try again or use your email and password.");
    } finally {
      setGoogleBusy(false);
    }
  };

  const fillDemo = (email: string, password: string) => {
    setValue("email", email, { shouldValidate: true, shouldDirty: true });
    setValue("password", password, { shouldValidate: true, shouldDirty: true });
    clearErrors();
    setRootError(null);
    toast.info("Demo credentials filled in — press Sign in to continue.");
  };

  if (loading) {
    return <FullPageLoader label="Checking your session…" />;
  }
  if (user) {
    return <FullPageLoader label="Taking you to your dashboard…" />;
  }

  const busy = isSubmitting || googleBusy;

  return (
    <div className="animate-fade-up">
      <div className="mb-7">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
          Welcome back
        </span>
        <h1 className="mt-4 font-display text-[2rem] font-extrabold leading-tight tracking-[-0.03em] text-foreground">
          Sign in to Vonmed
        </h1>
        <p className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">
          Access your appointments, prescriptions, invoices and saved specialists.
        </p>
      </div>

      {rootError ? (
        <Alert variant="destructive" className="mb-5">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{rootError}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="login-email">Email address</Label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="login-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="h-11 pl-10"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              {...register("email")}
            />
          </div>
          <FieldMessage id="login-email-error" message={errors.email?.message} />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="login-password">Password</Label>
            <Link
              href="/contact"
              className="rounded-md text-xs font-medium text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
            >
              Trouble signing in?
            </Link>
          </div>
          <div className="relative">
            <LockKeyhole
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="h-11 pl-10 pr-11"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((previous) => !previous)}
              className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <FieldMessage id="login-password-error" message={errors.password?.message} />
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Signing you in…
            </>
          ) : (
            "Sign in"
          )}
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          or continue with
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <GoogleAuthButton
        mode="signin"
        onCredential={handleGoogleCredential}
        busy={googleBusy}
        disabled={busy}
      />

      <div className="mt-7 rounded-2xl border border-border bg-muted/40 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          <Wand2 className="size-3.5 text-primary" aria-hidden="true" />
          Demo accounts
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Seeded accounts for exploring each dashboard. Select one to fill the form.
        </p>
        <div className="mt-3 grid gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              disabled={busy}
              onClick={() => fillDemo(account.email, account.password)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3 py-2 text-left text-xs shadow-xs transition-colors",
                "hover:border-primary/40 hover:bg-primary/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-60"
              )}
            >
              <span className="min-w-0">
                <span className="block font-semibold text-foreground">{account.role}</span>
                <span className="block truncate text-muted-foreground">{account.email}</span>
              </span>
              <span className="shrink-0 rounded-full border border-primary/20 bg-primary/[0.07] px-2 py-0.5 text-[10px] font-semibold text-primary">
                Use
              </span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-7 text-center text-sm text-muted-foreground">
        New to Vonmed?{" "}
        <Link
          href={registerHref}
          className="font-semibold text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
