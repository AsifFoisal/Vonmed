"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  BriefcaseMedical,
  CalendarDays,
  Camera,
  ImageIcon,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { useAuth } from "@/components/auth-provider";
import { RoleBadge } from "@/components/common/status-badges";
import { UserAvatar } from "@/components/common/user-avatar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, uploadImage } from "@/lib/api";
import {
  BD_CITIES,
  MAX_UPLOAD_BYTES,
  SUPPORTED_IMAGE_TYPES,
} from "@/lib/constants";
import { getErrorMessage, toastApiError } from "@/lib/errors";
import { dashboardPathForRole } from "@/lib/roles";
import { formatDateValue, isPreviewableImageUrl } from "@/lib/utils";
import {
  BANGLADESH_PHONE_PATTERN,
  nameSchema,
  optionalImageUrlSchema,
} from "@/lib/validation";
import type { AuthUser } from "@/types/api";

const personalSchema = z.object({
  name: nameSchema,
  phone: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || BANGLADESH_PHONE_PATTERN.test(value),
      "Enter a valid Bangladeshi mobile number (e.g. 01712345678) or leave it blank."
    ),
  location: z
    .string()
    .trim()
    .max(80, "Location must be 80 characters or fewer."),
  bio: z.string().trim().max(500, "Bio must be 500 characters or fewer."),
  image: optionalImageUrlSchema,
});

type PersonalValues = z.infer<typeof personalSchema>;

const PERSONAL_FIELDS = ["name", "phone", "location", "bio", "image"] as const;

function FieldMessage({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-xs font-medium text-danger" role="alert">
      {message}
    </p>
  );
}

function initialValues(user: AuthUser): PersonalValues {
  return {
    name: user.name ?? "",
    phone: user.phone ?? "",
    location: user.location ?? "",
    bio: user.bio ?? "",
    image: user.image ?? "",
  };
}

/**
 * Personal info tab. The tab only mounts once the auth user is available, so
 * react-hook-form reads the profile once on mount and updates explicitly after
 * each save.
 */
export function PersonalInfoTab({ user }: { user: AuthUser }) {
  const { refreshUser } = useAuth();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [uploadingPhoto, setUploadingPhoto] = React.useState(false);
  const [rootError, setRootError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    clearErrors,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PersonalValues>({
    resolver: zodResolver(personalSchema),
    defaultValues: initialValues(user),
    mode: "onTouched",
  });

  const imageValue = useWatch({ control, name: "image" }) ?? "";
  const nameValue = useWatch({ control, name: "name" }) ?? "";
  const bioValue = useWatch({ control, name: "bio" }) ?? "";
  const previewImage = isPreviewableImageUrl(imageValue) ? imageValue.trim() : undefined;

  const applyServerErrors = React.useCallback(
    (error: unknown) => {
      const apiErrors =
        error && typeof error === "object" && "errors" in error
          ? ((error as { errors?: Array<{ path: string; message: string }> }).errors ?? [])
          : [];
      let mapped = false;
      for (const item of apiErrors) {
        const field = item.path.split(".")[0];
        if ((PERSONAL_FIELDS as readonly string[]).includes(field)) {
          setError(field as keyof PersonalValues, {
            type: "server",
            message: item.message,
          });
          mapped = true;
        }
      }
      if (!mapped) {
        setRootError(
          getErrorMessage(
            error,
            "We couldn't update your profile just now. Please try again."
          )
        );
      }
    },
    [setError]
  );

  const handlePhotoFile = async (file: File) => {
    if (!(SUPPORTED_IMAGE_TYPES as readonly string[]).includes(file.type)) {
      toast.error("Choose a JPG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }
    setUploadingPhoto(true);
    try {
      const url = await uploadImage(file);
      await apiFetch<unknown>("/users/me", {
        method: "PATCH",
        body: { image: url },
      });
      clearErrors("image");
      setValue("image", url, { shouldDirty: false });
      const updated = await refreshUser();
      if (!updated) {
        setValue("image", url, { shouldDirty: false });
      }
      toast.success("Profile photo updated.");
    } catch (error) {
      toastApiError(error, "We couldn't update your profile photo. Please try again.");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const onSubmit = async (values: PersonalValues) => {
    setRootError(null);
    clearErrors();
    const payload = {
      name: values.name.trim(),
      phone: values.phone.trim(),
      location: values.location.trim(),
      bio: values.bio.trim(),
      image: values.image.trim(),
    };
    try {
      await apiFetch<unknown>("/users/me", { method: "PATCH", body: payload });
      const updated = await refreshUser();
      reset({
        name: updated?.name ?? payload.name,
        phone: updated?.phone ?? payload.phone,
        location: updated?.location ?? payload.location,
        bio: updated?.bio ?? payload.bio,
        image: updated?.image ?? payload.image,
      });
      toast.success("Profile updated.");
    } catch (error) {
      applyServerErrors(error);
    }
  };

  const busy = isSubmitting || uploadingPhoto;

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-start">
      {/* Photo & account card */}
      <aside className="space-y-5">
        <section
          aria-labelledby="profile-photo-heading"
          className="rounded-card border border-border bg-surface p-5 text-center shadow-card sm:p-6"
        >
          <h2 id="profile-photo-heading" className="sr-only">
            Profile photo
          </h2>
          <div className="relative mx-auto w-fit">
            <UserAvatar
              src={previewImage}
              name={nameValue || user.name}
              className="size-24 text-2xl ring-4 ring-primary/10"
              sizes="96px"
            />
            <span
              className="absolute -bottom-1 -right-1 inline-flex size-8 items-center justify-center rounded-full border-2 border-surface bg-primary text-primary-foreground shadow-sm"
              aria-hidden="true"
            >
              <Camera className="size-4" />
            </span>
          </div>
          <p className="mt-4 font-display text-lg font-bold tracking-tight text-foreground">
            {nameValue || user.name}
          </p>
          <p className="mt-0.5 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <Mail className="size-3.5" aria-hidden="true" />
            <span className="max-w-full truncate">{user.email}</span>
          </p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <RoleBadge role={user.role} />
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
              <CalendarDays className="size-3" aria-hidden="true" />
              Joined {formatDateValue(user.createdAt, "MMM yyyy")}
            </span>
          </div>

          <div className="mt-5 space-y-2.5 border-t border-border/80 pt-5">
            <input
              ref={fileInputRef}
              type="file"
              accept={SUPPORTED_IMAGE_TYPES.join(",")}
              className="sr-only"
              aria-label="Upload profile photo"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handlePhotoFile(file);
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
            >
              {uploadingPhoto ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Uploading photo…
                </>
              ) : (
                <>
                  <Upload className="size-4" aria-hidden="true" />
                  Upload new photo
                </>
              )}
            </Button>
            {imageValue ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full text-muted-foreground hover:text-danger"
                onClick={() => {
                  clearErrors("image");
                  setValue("image", "", { shouldDirty: true, shouldValidate: true });
                  toast.info("Photo removed from the form — save changes to apply.");
                }}
                disabled={busy}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Remove photo
              </Button>
            ) : null}
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              JPG, PNG, WebP or GIF up to 5 MB. Uploads are saved to your profile
              immediately.
            </p>
          </div>
        </section>

        <section className="rounded-card border border-border bg-surface p-5 shadow-card">
          <h2 className="flex items-center gap-2 font-display text-base font-bold text-foreground">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Account
          </h2>
          <dl className="mt-3.5 space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Account type</dt>
              <dd className="font-semibold text-foreground">
                <RoleBadge role={user.role} />
              </dd>
            </div>
            {user.role === "operator" ? (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Profile status</dt>
                <dd className="font-semibold capitalize text-foreground">
                  {user.doctorProfile?.verificationStatus ?? "pending"}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Member since</dt>
              <dd className="font-semibold text-foreground">
                {formatDateValue(user.createdAt, "d MMM yyyy")}
              </dd>
            </div>
          </dl>
          <Button asChild variant="outline" size="sm" className="mt-4 w-full">
            <Link href={dashboardPathForRole(user.role)}>
              Go to my dashboard
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </section>
      </aside>

      {/* Details form */}
      <section
        aria-labelledby="personal-info-heading"
        className="rounded-card border border-border bg-surface p-5 shadow-card sm:p-7"
      >
        <div className="mb-6">
          <h2
            id="personal-info-heading"
            className="flex items-center gap-2 font-display text-xl font-bold tracking-tight text-foreground"
          >
            <UserRound className="size-5 text-primary" aria-hidden="true" />
            Personal information
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
            These details appear on your Vonmed account and help specialists and our
            support team reach you.
          </p>
        </div>

        {rootError ? (
          <Alert variant="destructive" className="mb-5">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{rootError}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-name">Full name</Label>
              <div className="relative">
                <UserRound
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="profile-name"
                  autoComplete="name"
                  placeholder="Your full name"
                  className="h-11 pl-10"
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? "profile-name-error" : undefined}
                  {...register("name")}
                />
              </div>
              <FieldMessage id="profile-name-error" message={errors.name?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-email">Email address</Label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="profile-email"
                  type="email"
                  value={user.email}
                  readOnly
                  disabled
                  aria-describedby="profile-email-hint"
                  className="h-11 pl-10"
                />
              </div>
              <p id="profile-email-hint" className="text-xs text-muted-foreground">
                Email is used to sign in. Contact support to change it.
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-phone">
                Mobile number{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <div className="relative">
                <Phone
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="profile-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="01712345678"
                  className="h-11 pl-10"
                  aria-invalid={errors.phone ? true : undefined}
                  aria-describedby={errors.phone ? "profile-phone-error" : undefined}
                  {...register("phone")}
                />
              </div>
              <FieldMessage id="profile-phone-error" message={errors.phone?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-location">
                City / location{" "}
                <span className="font-normal text-muted-foreground">(optional)</span>
              </Label>
              <div className="relative">
                <MapPin
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="profile-location"
                  list="profile-city-options"
                  autoComplete="address-level2"
                  placeholder="e.g. Dhaka"
                  className="h-11 pl-10"
                  aria-invalid={errors.location ? true : undefined}
                  aria-describedby={errors.location ? "profile-location-error" : undefined}
                  {...register("location")}
                />
                <datalist id="profile-city-options">
                  {BD_CITIES.map((city) => (
                    <option key={city} value={city} />
                  ))}
                </datalist>
              </div>
              <FieldMessage
                id="profile-location-error"
                message={errors.location?.message}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-bio">
              About you{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="profile-bio"
              rows={4}
              maxLength={500}
              placeholder="Share anything that helps specialists prepare for your consultation — e.g. ongoing conditions, allergies or accessibility needs."
              className="resize-y"
              aria-invalid={errors.bio ? true : undefined}
              aria-describedby={errors.bio ? "profile-bio-error profile-bio-count" : "profile-bio-count"}
              {...register("bio")}
            />
            <div className="flex items-start justify-between gap-3">
              <FieldMessage id="profile-bio-error" message={errors.bio?.message} />
              <p
                id="profile-bio-count"
                className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground"
              >
                {bioValue.length}/500
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-image">
              Profile photo URL{" "}
              <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <div className="relative">
              <ImageIcon
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="profile-image"
                type="url"
                inputMode="url"
                placeholder="https://i.ibb.co/…/photo.jpg"
                className="h-11 pl-10"
                aria-invalid={errors.image ? true : undefined}
                aria-describedby={errors.image ? "profile-image-error" : "profile-image-hint"}
                {...register("image")}
              />
            </div>
            <FieldMessage id="profile-image-error" message={errors.image?.message} />
            <p id="profile-image-hint" className="text-xs text-muted-foreground">
              Uploading a photo fills this link automatically. You can also paste a
              hosted image URL and save.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-border/80 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              {isDirty
                ? "You have unsaved changes."
                : "Your profile is up to date."}
            </p>
            <Button type="submit" size="lg" disabled={busy} aria-busy={busy}>
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Saving changes…
                </>
              ) : (
                <>
                  <Save className="size-4" aria-hidden="true" />
                  Save changes
                </>
              )}
            </Button>
          </div>
        </form>

        {user.role === "operator" ? (
          <p className="mt-5 flex items-start gap-2 rounded-xl border border-border/80 bg-background/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <BriefcaseMedical
              className="mt-0.5 size-3.5 shrink-0 text-primary"
              aria-hidden="true"
            />
            Update your BMDC licence, chamber and fees in the Professional Credentials
            tab.
          </p>
        ) : null}
      </section>
    </div>
  );
}
