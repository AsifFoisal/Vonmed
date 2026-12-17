"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  BriefcaseMedical,
  Eye,
  EyeOff,
  HeartPulse,
  ImageIcon,
  Loader2,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { PasswordChecklist } from "@/components/auth/password-checklist";
import { FullPageLoader } from "@/components/common/full-page-loader";
import { UserAvatar } from "@/components/common/user-avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { getErrorMessage } from "@/lib/errors";
import { resolvePostAuthRedirect } from "@/lib/roles";
import { cn, firstName, isPreviewableImageUrl } from "@/lib/utils";
import {
  emailSchema,
  nameSchema,
  optionalImageUrlSchema,
  passwordSchema,
} from "@/lib/validation";

const registerSchema = z
  .object({
    role: z.enum(["user", "operator"]),
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Please re-enter your password."),
    image: optionalImageUrlSchema,
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

type RegisterValues = z.infer<typeof registerSchema>;

const ROLE_OPTIONS = [
  {
    value: "user" as const,
    title: "Patient",
    description: "Book consultations and manage your health records.",
    icon: HeartPulse,
  },
  {
    value: "operator" as const,
    title: "Doctor / Operator",
    description: "Publish slots, see patients and manage earnings.",
    icon: BriefcaseMedical,
  },
];

function FieldMessage({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs font-medium text-danger" role="alert">
      {message}
    </p>
  );
}

export function RegisterClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const initialRole = searchParams.get("role") === "operator" ? "operator" : "user";

  const { user, loading, register: registerAccount, googleLogin } = useAuth();
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [rootError, setRootError] = React.useState<string | null>(null);
  const [googleBusy, setGoogleBusy] = React.useState(false);

  const {
    register,
    handleSubmit,
    control,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: initialRole,
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      image: "",
    },
    mode: "onTouched",
  });

  const password = useWatch({ control, name: "password" }) ?? "";
  const confirmPassword = useWatch({ control, name: "confirmPassword" }) ?? "";
  const imageUrl = useWatch({ control, name: "image" }) ?? "";
  const nameValue = useWatch({ control, name: "name" }) ?? "";
  const roleValue = useWatch({ control, name: "role" }) ?? "user";

  React.useEffect(() => {
    if (!loading && user) {
      router.replace(resolvePostAuthRedirect(user.role, callbackUrl));
    }
  }, [loading, user, callbackUrl, router]);

  const loginHref = callbackUrl
    ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : "/login";

  const applyServerErrors = React.useCallback(
    (error: unknown, fallback: string) => {
      const apiErrors =
        error && typeof error === "object" && "errors" in error
          ? ((error as { errors?: Array<{ path: string; message: string }> }).errors ?? [])
          : [];
      const known = new Set([
        "role",
        "name",
        "email",
        "password",
        "confirmPassword",
        "image",
      ]);
      let mapped = false;
      for (const item of apiErrors) {
        const field = item.path.split(".")[0];
        if (known.has(field)) {
          setError(field as keyof RegisterValues, { type: "server", message: item.message });
          mapped = true;
        }
      }
      if (!mapped) setRootError(getErrorMessage(error, fallback));
    },
    [setError]
  );

  const onSubmit = async (values: RegisterValues) => {
    setRootError(null);
    clearErrors();
    try {
      const authUser = await registerAccount({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
        role: values.role,
        image: values.image.trim() || undefined,
      });
      toast.success(`Welcome to Vonmed, ${firstName(authUser.name)}!`, {
        description:
          authUser.role === "operator"
            ? "Your specialist profile is now pending admin verification."
            : "Your patient account is ready — find a specialist to get started.",
      });
      router.replace(resolvePostAuthRedirect(authUser.role, callbackUrl));
    } catch (error) {
      applyServerErrors(
        error,
        "We couldn't create your account. Please review your details and try again."
      );
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    setRootError(null);
    setGoogleBusy(true);
    try {
      const authUser = await googleLogin({ credential, role: roleValue });
      toast.success(`Welcome to Vonmed, ${firstName(authUser.name)}!`);
      router.replace(resolvePostAuthRedirect(authUser.role, callbackUrl));
    } catch (error) {
      applyServerErrors(
        error,
        "Google sign-up failed. Please try again or register with your email."
      );
    } finally {
      setGoogleBusy(false);
    }
  };

  if (loading) {
    return <FullPageLoader label="Checking your session…" />;
  }
  if (user) {
    return <FullPageLoader label="Taking you to your dashboard…" />;
  }

  const busy = isSubmitting || googleBusy;
  const previewImage = isPreviewableImageUrl(imageUrl) ? imageUrl.trim() : undefined;
  const confirmTouched = confirmPassword.length > 0;

  return (
    <div className="animate-fade-up">
      <div className="mb-7">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.07] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
          Join Vonmed
        </span>
        <h1 className="mt-4 font-display text-[2rem] font-extrabold leading-tight tracking-[-0.03em] text-foreground">
          Create your account
        </h1>
        <p className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">
          One account for appointments, prescriptions and secure payments across
          Bangladesh.
        </p>
      </div>

      {rootError ? (
        <Alert variant="destructive" className="mb-5">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{rootError}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        {/* Account type */}
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-foreground">
            I&apos;m joining as
          </legend>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <RadioGroup
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  clearErrors("role");
                }}
                className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2"
                aria-label="Account type"
              >
                {ROLE_OPTIONS.map((option) => {
                  const selected = field.value === option.value;
                  const Icon = option.icon;
                  return (
                    <label
                      key={option.value}
                      className={cn(
                        "relative flex cursor-pointer flex-col gap-1.5 rounded-2xl border p-3.5 transition-all duration-200 focus-within:ring-2 focus-within:ring-ring/50",
                        selected
                          ? "border-primary bg-primary/[0.06] shadow-xs"
                          : "border-border bg-surface hover:border-primary/35 hover:bg-accent/50"
                      )}
                    >
                      <RadioGroupItem
                        value={option.value}
                        className="sr-only"
                        aria-label={option.title}
                      />
                      <span className="flex items-center gap-2">
                        <span
                          className={cn(
                            "inline-flex size-8 items-center justify-center rounded-xl transition-colors",
                            selected
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted text-muted-foreground"
                          )}
                        >
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="font-display text-sm font-bold text-foreground">
                          {option.title}
                        </span>
                        <span
                          className={cn(
                            "ml-auto inline-flex size-4 items-center justify-center rounded-full border-2 transition-colors",
                            selected ? "border-primary" : "border-border"
                          )}
                          aria-hidden="true"
                        >
                          {selected ? (
                            <span className="size-2 rounded-full bg-primary" />
                          ) : null}
                        </span>
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground">
                        {option.description}
                      </span>
                    </label>
                  );
                })}
              </RadioGroup>
            )}
          />
          <FieldMessage id="register-role-error" message={errors.role?.message} />
          {roleValue === "operator" ? (
            <p className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3 py-2 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
              <BriefcaseMedical className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              Doctor profiles go live after the Vonmed admin team verifies your
              BMDC licence and documents.
            </p>
          ) : null}
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="register-name">Full name</Label>
          <div className="relative">
            <UserRound
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="register-name"
              autoComplete="name"
              placeholder={roleValue === "operator" ? "Dr. Ayesha Rahman" : "Your full name"}
              className="h-11 pl-10"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "register-name-error" : undefined}
              {...register("name")}
            />
          </div>
          <FieldMessage id="register-name-error" message={errors.name?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-email">Email address</Label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="register-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              className="h-11 pl-10"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "register-email-error" : undefined}
              {...register("email")}
            />
          </div>
          <FieldMessage id="register-email-error" message={errors.email?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-password">Password</Label>
          <div className="relative">
            <LockKeyhole
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a strong password"
              className="h-11 pl-10 pr-11"
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={
                errors.password ? "register-password-error password-rules" : "password-rules"
              }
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
          <FieldMessage id="register-password-error" message={errors.password?.message} />
          <PasswordChecklist value={password} className="pt-0.5" />
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-confirm">Confirm password</Label>
          <div className="relative">
            <LockKeyhole
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="register-confirm"
              type={showConfirm ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              className={cn(
                "h-11 pl-10 pr-11",
                confirmTouched &&
                  confirmPassword === password &&
                  confirmPassword.length > 0 &&
                  "border-emerald-500/50"
              )}
              aria-invalid={errors.confirmPassword ? true : undefined}
              aria-describedby={
                errors.confirmPassword ? "register-confirm-error" : undefined
              }
              {...register("confirmPassword")}
            />
            <button
              type="button"
              onClick={() => setShowConfirm((previous) => !previous)}
              className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
              aria-label={showConfirm ? "Hide confirmation password" : "Show confirmation password"}
              aria-pressed={showConfirm}
            >
              {showConfirm ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <FieldMessage id="register-confirm-error" message={errors.confirmPassword?.message} />
          {confirmTouched && confirmPassword !== password && !errors.confirmPassword ? (
            <p className="text-xs text-muted-foreground">Passwords don&apos;t match yet.</p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="register-image">
            Profile photo URL{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <div className="flex items-center gap-3">
            <UserAvatar
              src={previewImage}
              name={nameValue || "New member"}
              className="size-11 shrink-0"
            />
            <div className="relative min-w-0 flex-1">
              <ImageIcon
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="register-image"
                type="url"
                inputMode="url"
                autoComplete="photo"
                placeholder="https://i.ibb.co/…/photo.jpg"
                className="h-11 pl-10"
                aria-invalid={errors.image ? true : undefined}
                aria-describedby={
                  errors.image ? "register-image-error register-image-hint" : "register-image-hint"
                }
                {...register("image")}
              />
            </div>
          </div>
          <FieldMessage id="register-image-error" message={errors.image?.message} />
          <p id="register-image-hint" className="text-xs text-muted-foreground">
            Paste a public image link to preview it now — you can also upload a
            photo later from your profile.
          </p>
        </div>

        <Button type="submit" size="lg" className="w-full" disabled={busy} aria-busy={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Creating your account…
            </>
          ) : roleValue === "operator" ? (
            "Create specialist account"
          ) : (
            "Create patient account"
          )}
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          or sign up with
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <GoogleAuthButton
        mode="signup"
        onCredential={handleGoogleCredential}
        busy={googleBusy}
        disabled={busy}
      />

      <p className="mt-7 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={loginHref}
          className="font-semibold text-primary underline-offset-4 transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
