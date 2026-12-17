"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  LogOut,
  Save,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { PasswordChecklist } from "@/components/auth/password-checklist";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiFetch } from "@/lib/api";
import { getErrorMessage, toastApiError } from "@/lib/errors";
import { cn } from "@/lib/utils";
import { passwordSchema } from "@/lib/validation";

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, "Re-enter your new password."),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ["newPassword"],
    message: "New password must be different from your current password.",
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

const EMPTY_VALUES: ChangePasswordValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

type PasswordFieldKey = "currentPassword" | "newPassword" | "confirmPassword";

function FieldMessage({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs font-medium text-danger" role="alert">
      {message}
    </p>
  );
}

export function SecurityTab() {
  const { logout } = useAuth();
  const [rootError, setRootError] = React.useState<string | null>(null);
  const [visible, setVisible] = React.useState<Record<PasswordFieldKey, boolean>>({
    currentPassword: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [signingOut, setSigningOut] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY_VALUES,
    mode: "onTouched",
  });

  const newPassword = useWatch({ control, name: "newPassword" }) ?? "";
  const confirmPassword = useWatch({ control, name: "confirmPassword" }) ?? "";
  const currentPassword = useWatch({ control, name: "currentPassword" }) ?? "";

  const toggleVisible = (key: PasswordFieldKey) => {
    setVisible((previous) => ({ ...previous, [key]: !previous[key] }));
  };

  const onSubmit = async (values: ChangePasswordValues) => {
    setRootError(null);
    clearErrors();
    try {
      await apiFetch<unknown>("/users/me/password", {
        method: "PATCH",
        body: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
      });
      reset(EMPTY_VALUES);
      toast.success("Password updated. Use your new password next time you sign in.");
    } catch (error) {
      if (error instanceof ApiError && error.handled) return;
      const apiErrors = error instanceof ApiError ? error.errors : [];
      let mapped = false;
      for (const item of apiErrors) {
        const field = item.path.split(".")[0];
        if (
          field === "currentPassword" ||
          field === "newPassword" ||
          field === "confirmPassword"
        ) {
          setError(field, { type: "server", message: item.message });
          mapped = true;
        }
      }
      if (!mapped) {
        setRootError(
          getErrorMessage(
            error,
            "We couldn't update your password. Please check your current password and try again."
          )
        );
      }
    }
  };

  const handleSignOut = () => {
    setSigningOut(true);
    try {
      logout();
    } catch (error) {
      setSigningOut(false);
      toastApiError(error, "We couldn't sign you out. Please try again.");
    }
  };

  const busy = isSubmitting;
  const confirmMismatch =
    confirmPassword.length > 0 &&
    confirmPassword !== newPassword &&
    !errors.confirmPassword;

  const fieldClass =
    "h-11 pl-10 pr-11 [&::-ms-reveal]:hidden [&::-ms-clear]:hidden";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      {/* Password form */}
      <section
        aria-labelledby="change-password-heading"
        className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-7"
      >
        <div className="mb-6">
          <h2
            id="change-password-heading"
            className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
          >
            <KeyRound className="size-5 text-primary" aria-hidden="true" />
            Change password
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            Choose a password that meets all three rules below. You&apos;ll stay signed
            in on this device after changing it.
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
            <Label htmlFor="security-current-password">Current password</Label>
            <div className="relative">
              <LockKeyhole
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="security-current-password"
                type={visible.currentPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your current password"
                className={fieldClass}
                aria-invalid={errors.currentPassword ? true : undefined}
                aria-describedby={
                  errors.currentPassword ? "security-current-password-error" : undefined
                }
                {...register("currentPassword")}
              />
              <button
                type="button"
                onClick={() => toggleVisible("currentPassword")}
                className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label={visible.currentPassword ? "Hide current password" : "Show current password"}
                aria-pressed={visible.currentPassword}
              >
                {visible.currentPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <FieldMessage
              id="security-current-password-error"
              message={errors.currentPassword?.message}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="security-new-password">New password</Label>
            <div className="relative">
              <LockKeyhole
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="security-new-password"
                type={visible.newPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Create a strong new password"
                className={fieldClass}
                aria-invalid={errors.newPassword ? true : undefined}
                aria-describedby={
                  errors.newPassword
                    ? "security-new-password-error password-rules"
                    : "password-rules"
                }
                {...register("newPassword")}
              />
              <button
                type="button"
                onClick={() => toggleVisible("newPassword")}
                className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label={visible.newPassword ? "Hide new password" : "Show new password"}
                aria-pressed={visible.newPassword}
              >
                {visible.newPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <FieldMessage
              id="security-new-password-error"
              message={errors.newPassword?.message}
            />
            <div id="password-rules" className="rounded-xl border border-border/80 bg-background/60 p-3.5">
              <PasswordChecklist value={newPassword} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="security-confirm-password">Confirm new password</Label>
            <div className="relative">
              <LockKeyhole
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="security-confirm-password"
                type={visible.confirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
                className={cn(
                  fieldClass,
                  confirmPassword.length > 0 &&
                    confirmPassword === newPassword &&
                    "border-emerald-500/60"
                )}
                aria-invalid={errors.confirmPassword ? true : undefined}
                aria-describedby={
                  errors.confirmPassword
                    ? "security-confirm-password-error"
                    : confirmMismatch
                      ? "security-confirm-mismatch"
                      : undefined
                }
                {...register("confirmPassword")}
              />
              <button
                type="button"
                onClick={() => toggleVisible("confirmPassword")}
                className="absolute right-2 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                aria-label={
                  visible.confirmPassword
                    ? "Hide confirmation password"
                    : "Show confirmation password"
                }
                aria-pressed={visible.confirmPassword}
              >
                {visible.confirmPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            <FieldMessage
              id="security-confirm-password-error"
              message={errors.confirmPassword?.message}
            />
            {confirmMismatch ? (
              <p id="security-confirm-mismatch" className="text-xs text-muted-foreground">
                Passwords don&apos;t match yet.
              </p>
            ) : null}
            {confirmPassword.length > 0 &&
            confirmPassword === newPassword &&
            newPassword.length > 0 &&
            newPassword !== currentPassword ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                Passwords match.
              </p>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-border/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Never reuse your Vonmed password on other sites.
            </p>
            <Button type="submit" size="lg" disabled={busy} aria-busy={busy}>
              {busy ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Updating password…
                </>
              ) : (
                <>
                  <Save className="size-4" aria-hidden="true" />
                  Update password
                </>
              )}
            </Button>
          </div>
        </form>
      </section>

      {/* Account safety */}
      <aside className="space-y-5">
        <section
          aria-labelledby="account-safety-heading"
          className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          <h2
            id="account-safety-heading"
            className="flex items-center gap-2 font-display text-base font-bold text-foreground"
          >
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Keeping your account safe
          </h2>
          <ul className="mt-3.5 space-y-3 text-sm leading-relaxed text-muted-foreground">
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              Vonmed staff will never ask for your password by phone, email or SMS.
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              Use a unique password that isn&apos;t used on email, banking or social
              accounts.
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
              Sessions expire automatically after a week, and you can sign out of this
              device at any time below.
            </li>
          </ul>
        </section>

        <section
          aria-labelledby="session-heading"
          className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
        >
          <h2
            id="session-heading"
            className="flex items-center gap-2 font-display text-base font-bold text-foreground"
          >
            <Smartphone className="size-4 text-primary" aria-hidden="true" />
            This device
          </h2>
          <p className="mt-2 flex items-start gap-2 rounded-xl border border-border/80 bg-background/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
            Sharing a computer? Sign out to remove your Vonmed session and cached
            account details from this browser.
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-4 w-full text-danger hover:border-danger/40 hover:bg-danger/[0.06] hover:text-danger"
            onClick={handleSignOut}
            disabled={signingOut}
          >
            {signingOut ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="size-4" aria-hidden="true" />
            )}
            Sign out of this device
          </Button>
        </section>
      </aside>
    </div>
  );
}
