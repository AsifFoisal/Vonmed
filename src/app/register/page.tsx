"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  User as UserIcon,
  Stethoscope,
  Check,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/providers/auth-provider";
import { apiFetch, ApiClientError } from "@/lib/api";
import { getPostAuthPath } from "@/lib/auth-redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/types/vonmed";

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
      .max(2048, "Image URL is too long")
      .optional()
      .refine(
        (v) => !v || /^https?:\/\/[^\s]+$/i.test(v),
        "Enter a valid image URL starting with http:// or https://"
      ),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

const ROLE_OPTIONS = [
  {
    value: "user" as const,
    label: "Patient",
    description: "Book consultations, view records & manage visits.",
    icon: UserIcon,
  },
  {
    value: "operator" as const,
    label: "Doctor-Operator",
    description: "Run your schedule, patient queue & prescriptions.",
    icon: Stethoscope,
  },
];

function RegisterFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const { register: registerUser, googleLogin } = useAuth();
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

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
  const nameValue = useWatch({ control, name: "name" }) || "";
  const imageUrlValue = useWatch({ control, name: "image" }) || "";
  const imageField = register("image");

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const handleAvatarSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarError("Only JPG, PNG or WebP images are allowed.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError("Image must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }

    setAvatarError(null);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setValue("image", "", { shouldValidate: true });
  };

  const handleImageUrlChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    imageField.onChange(event);
    if (event.target.value.trim()) {
      setAvatarFile(null);
      setAvatarPreview("");
      setAvatarError(null);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarFile(null);
    setAvatarPreview("");
    setAvatarError(null);
    if (avatarInputRef.current) avatarInputRef.current.value = "";
  };

  const rules = [
    { label: "6+ characters", ok: passwordValue.length >= 6 },
    { label: "One uppercase", ok: /[A-Z]/.test(passwordValue) },
    { label: "One lowercase", ok: /[a-z]/.test(passwordValue) },
  ];

  const completeRedirect = useCallback(
    (signedInUser: AuthUser) => {
      const firstName = signedInUser.name.split(" ")[0];
      toast.success(`Welcome to Vonmed, ${firstName}!`);
      router.replace(getPostAuthPath(callbackUrl, signedInUser));
    },
    [callbackUrl, router]
  );

  const onSubmit = async (vals: RegisterFormValues) => {
    setServerError(null);
    setAvatarError(null);
    setSubmitting(true);
    try {
      let uploadedImageUrl: string | undefined;
      if (avatarFile) {
        const formData = new FormData();
        formData.append("image", avatarFile);
        try {
          const uploaded = await apiFetch<{ url: string }>(
            "/uploads/signup-avatar",
            {
              method: "POST",
              body: formData,
              skipAuthRedirect: true,
            }
          );
          uploadedImageUrl = uploaded.url;
        } catch (uploadErr) {
          const message =
            uploadErr instanceof Error
              ? uploadErr.message
              : "Profile photo upload failed. Please try another image.";
          setAvatarError(message);
          setServerError(message);
          toast.error(message);
          return;
        }
      }

      const createdUser = await registerUser({
        name: vals.name,
        email: vals.email,
        password: vals.password,
        role: vals.role,
        image: uploadedImageUrl ?? (vals.image?.trim() || undefined),
      });
      completeRedirect(createdUser);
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
    [completeRedirect, googleLogin, role]
  );

  const loginHref = callbackUrl
    ? `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
    : "/login";

  return (
    <AuthShell mode="register" contentClassName="max-w-[440px]">
      <div className="text-center">
        <h1 className={authHeadingClass}>Create your account</h1>
        <p className={authSubheadingClass}>
          Start booking verified specialists in minutes.
        </p>
      </div>

      {serverError && (
        <div className={`mt-6 ${authErrorClass}`} role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-3.5">
        <div>
          <span id="reg-role-label" className={authLabelClass}>
            I am a
          </span>
          <div
            role="radiogroup"
            aria-labelledby="reg-role-label"
            className="mt-2 grid grid-cols-2 gap-2.5"
          >
            {ROLE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const active = role === option.value;
              return (
                <label key={option.value} className="relative block cursor-pointer">
                  <input
                    type="radio"
                    name="role"
                    value={option.value}
                    checked={active}
                    onChange={() =>
                      setValue("role", option.value, { shouldValidate: true })
                    }
                    className="peer sr-only"
                  />
                  <span
                    className={cn(
                      "flex h-full flex-col gap-1 rounded-[12px] border p-3 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-[#2563eb]/30",
                      active
                        ? "border-[#2563eb] bg-[#2563eb]/[0.06] shadow-[0_4px_14px_-6px_rgba(37,99,235,0.45)] dark:border-[#6ea8ff] dark:bg-[#2563eb]/15"
                        : "border-[#d7dce4] bg-white/60 hover:border-[#b9c2ce] dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-white/20"
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "flex items-center gap-2 text-[13px] font-semibold",
                          active
                            ? "text-[#12151a] dark:text-white"
                            : "text-[#343b45] dark:text-[#c6d0df]"
                        )}
                      >
                        <Icon
                          className={cn(
                            "h-4 w-4",
                            active
                              ? "text-[#2563eb] dark:text-[#7db4ff]"
                              : "text-[#7a8492] dark:text-[#8b99ae]"
                          )}
                        />
                        {option.label}
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                          active
                            ? "border-[#2563eb] bg-[#2563eb] text-white dark:border-[#6ea8ff] dark:bg-[#6ea8ff] dark:text-[#04142e]"
                            : "border-[#c5ccd6] bg-transparent dark:border-[#3b4a60]"
                        )}
                      >
                        {active && (
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        )}
                      </span>
                    </span>
                    <span className="text-[11.5px] leading-snug text-[#6b7280] dark:text-[#8b99ae]">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.role && (
            <p className="mt-1.5 text-xs text-danger">{errors.role.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="reg-name" className={authLabelClass}>
              Full name <span className={authRequiredMarkClass}>*</span>
            </Label>
            <Input
              id="reg-name"
              autoComplete="name"
              maxLength={80}
              placeholder="e.g. Anika Rahman"
              className={authInputClass}
              {...register("name")}
            />
            {errors.name && (
              <p className="mt-1.5 text-xs text-danger">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="reg-email" className={authLabelClass}>
              Email <span className={authRequiredMarkClass}>*</span>
            </Label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={160}
              placeholder="you@example.com"
              className={authInputClass}
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1.5 text-xs text-danger">
                {errors.email.message}
              </p>
            )}
          </div>
        </div>

        <div>
          <Label htmlFor="reg-avatar" className={authLabelClass}>
            Profile photo <span className={authRequiredMarkClass}>(optional)</span>
          </Label>
          <div className="mt-2 flex items-center gap-3">
            <div className="relative">
              <Avatar className="h-12 w-12 shrink-0 border border-black/[0.06] dark:border-white/10">
                <AvatarImage
                  src={avatarPreview || imageUrlValue || undefined}
                  alt="Profile photo preview"
                />
                <AvatarFallback className="text-[12px] font-semibold text-[#6b7280] dark:text-[#9aa8c2]">
                  {nameValue ? nameValue.slice(0, 2).toUpperCase() : "VM"}
                </AvatarFallback>
              </Avatar>
              {submitting && avatarFile && (
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </span>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <label
                htmlFor="reg-avatar"
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-[10px] border border-[#d7dce4] bg-white/80 px-3.5 text-[13px] font-medium text-[#14181f] transition-colors hover:bg-white focus-within:ring-2 focus-within:ring-[#2563eb]/30 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:hover:bg-white/[0.08]"
              >
                <Upload className="h-4 w-4" />
                {avatarFile ? "Change photo" : "Choose photo"}
              </label>
              {avatarFile && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  disabled={submitting}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] font-medium text-[#6b7280] transition-colors hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/30 disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#9aa8c2]"
                >
                  <X className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </div>
            <input
              ref={avatarInputRef}
              id="reg-avatar"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handleAvatarSelect}
              disabled={submitting}
            />
          </div>

          <Input
            id="reg-image-url"
            {...imageField}
            onChange={handleImageUrlChange}
            autoComplete="off"
            spellCheck={false}
            maxLength={2048}
            placeholder="Or paste an image URL (https://...)"
            aria-label="Profile photo URL"
            className={authInputClass}
            disabled={submitting}
          />
          {errors.image && (
            <p className="mt-1.5 text-xs text-danger">
              {errors.image.message}
            </p>
          )}

          <p
            className={cn(
              "mt-1.5 text-xs",
              avatarError ? "text-danger" : "text-[#6b7280] dark:text-[#9aa8c2]"
            )}
          >
            {avatarError ??
              "Upload a JPG, PNG or WebP (max 5 MB) or paste a direct image URL."}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="reg-pass" className={authLabelClass}>
              Password <span className={authRequiredMarkClass}>*</span>
            </Label>
            <div className="relative">
              <Input
                id="reg-pass"
                type={showPass ? "text" : "password"}
                autoComplete="new-password"
                maxLength={128}
                placeholder="Create a password"
                className={`${authInputClass} pr-11`}
                {...register("password")}
              />
              <button
                type="button"
                aria-label={showPass ? "Hide password" : "Show password"}
                onClick={() => setShowPass((p) => !p)}
                className="absolute right-3 top-1/2 mt-1 -translate-y-1/2 cursor-pointer rounded p-1 text-[#8b93a0] transition-colors hover:text-[#343b45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]/30 dark:text-[#7c8aa0] dark:hover:text-white"
              >
                {showPass ? (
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

          <div>
            <Label htmlFor="reg-confirm" className={authLabelClass}>
              Confirm password <span className={authRequiredMarkClass}>*</span>
            </Label>
            <Input
              id="reg-confirm"
              type={showPass ? "text" : "password"}
              autoComplete="new-password"
              maxLength={128}
              placeholder="Re-enter password"
              className={authInputClass}
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="mt-1.5 text-xs text-danger">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {rules.map((r) => (
            <span
              key={r.label}
              className={cn(
                "inline-flex items-center gap-1.5 text-[11.5px] transition-colors",
                r.ok
                  ? "text-[#15803d] dark:text-[#4ade80]"
                  : "text-[#98a0ac] dark:text-[#66768f]"
              )}
            >
              <span
                className={cn(
                  "flex h-3.5 w-3.5 items-center justify-center rounded-full border",
                  r.ok
                    ? "border-[#15803d] bg-[#15803d] text-white dark:border-[#4ade80] dark:bg-[#4ade80] dark:text-[#052e16]"
                    : "border-[#c5ccd6] dark:border-[#3b4a60]"
                )}
              >
                {r.ok && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
              </span>
              {r.label}
            </span>
          ))}
        </div>

        <Button
          type="submit"
          size="lg"
          className={`${authPrimaryButtonClass} mt-5!`}
          disabled={submitting}
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Create account
        </Button>
      </form>

      <div className={`my-5 ${authDividerClass}`}>
        <div className={authDividerLineClass} />
        <span>Or continue with</span>
        <div className={authDividerLineClass} />
      </div>

      <GoogleSignInButton
        role={role}
        onCredential={handleGoogleCredential}
        disabled={submitting}
      />

      <p className={`mt-5 text-center ${authMutedTextClass}`}>
        Already have an account?{" "}
        <Link href={loginHref} className={authLinkClass}>
          Sign in
        </Link>
      </p>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-[#9aa1ac] dark:text-[#66768f]">
        By creating an account you agree to Vonmed&apos;s terms of service and
        privacy policy.
      </p>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <AuthShell mode="register" contentClassName="max-w-[440px]">
          <div className="h-[680px]" />
        </AuthShell>
      }
    >
      <RegisterFormInner />
    </Suspense>
  );
}
