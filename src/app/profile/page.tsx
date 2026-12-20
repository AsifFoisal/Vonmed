"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  User as UserIcon,
  Shield,
  Heart,
  Stethoscope,
  Upload,
  Loader2,
  X,
  Plus,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch, ApiClientError } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { RoleGuard } from "@/components/auth/role-guard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DoctorCard } from "@/components/doctors/doctor-card";
import { formatDateDisplay, getStatusBadgeClasses } from "@/lib/utils";
import type {
  AuthUser,
  Department,
  DoctorCard as DoctorCardType,
} from "@/types/vonmed";

const personalSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be 80 characters or fewer"),
  phone: z.string().trim().max(30, "Phone number must be 30 characters or fewer").optional(),
  location: z
    .string()
    .trim()
    .max(120, "Location must be 120 characters or fewer")
    .optional(),
  bio: z.string().trim().max(300, "Bio must be 300 characters or fewer").optional(),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .max(128, "Password is too long")
      .min(6, "At least 6 characters")
      .regex(/[A-Z]/, "Must include at least one uppercase letter")
      .regex(/[a-z]/, "Must include at least one lowercase letter"),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your new password")
      .max(128, "Password is too long"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

function ProfileWorkspace({ user }: { user: AuthUser }) {
  const { setUser, refreshUser } = useAuth();
  const queryClient = useQueryClient();

  const [avatarUrl, setAvatarUrl] = useState(user.image || "");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [deptId, setDeptId] = useState(
    user.doctorProfile?.department?._id || ""
  );
  const [licenseNumber, setLicenseNumber] = useState(
    user.doctorProfile?.licenseNumber || ""
  );
  const [licenseDocUrl, setLicenseDocUrl] = useState(
    user.doctorProfile?.licenseDocumentUrl || ""
  );
  const [clinicName, setClinicName] = useState(
    user.doctorProfile?.clinicName || ""
  );
  const [experienceYears, setExperienceYears] = useState(
    String(user.doctorProfile?.experienceYears ?? 0)
  );
  const [fee, setFee] = useState(String(user.doctorProfile?.fee ?? 1000));
  const [conditions, setConditions] = useState<string[]>(
    user.doctorProfile?.conditionsTreated ?? []
  );
  const [newCondition, setNewCondition] = useState("");
  const [uploadingLicense, setUploadingLicense] = useState(false);

  const personalForm = useForm<z.infer<typeof personalSchema>>({
    resolver: zodResolver(personalSchema),
    defaultValues: {
      name: user.name,
      phone: user.phone || "",
      location: user.location || "",
      bio: user.bio || "",
    },
  });

  const passwordForm = useForm<z.infer<typeof passwordSchema>>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const bioWatched = useWatch({ control: personalForm.control, name: "bio" });
  const bioLength = bioWatched?.length ?? 0;

  const { data: deptData } = useQuery({
    queryKey: ["departments"],
    queryFn: () => apiFetch<{ departments: Department[] }>("/departments"),
    enabled: user.role === "operator",
  });

  const {
    data: savedData,
    isLoading: savedLoading,
    isError: savedError,
    refetch: refetchSaved,
  } = useQuery({
    queryKey: ["saved-doctors"],
    queryFn: () => apiFetch<{ doctors: DoctorCardType[] }>("/saved-doctors"),
    enabled: user.role === "user",
  });

  const uploadImageFile = async (file: File): Promise<string> => {
    if (!file.type.startsWith("image/")) {
      throw new Error("Please select an image file (JPG, PNG, WebP).");
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Image must be 5 MB or smaller.");
    }
    const formData = new FormData();
    formData.append("image", file);
    const res = await apiFetch<{ url: string }>("/uploads", {
      method: "POST",
      body: formData,
    });
    return res.url;
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadImageFile(file);
      setAvatarUrl(url);
      const updated = await apiFetch<{ user: AuthUser }>("/users/me", {
        method: "PATCH",
        body: { image: url },
      });
      setUser(updated.user);
      toast.success("Profile photo uploaded and saved.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleLicenseUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLicense(true);
    try {
      const url = await uploadImageFile(file);
      setLicenseDocUrl(url);
      toast.success(
        "License document uploaded. Click Save Credentials to submit."
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingLicense(false);
    }
  };

  const personalMutation = useMutation({
    mutationFn: (vals: z.infer<typeof personalSchema>) =>
      apiFetch<{ user: AuthUser }>("/users/me", {
        method: "PATCH",
        body: { ...vals, image: avatarUrl || undefined },
      }),
    onSuccess: (res) => {
      setUser(res.user);
      toast.success("Personal information updated.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const credentialsMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ user: AuthUser }>("/users/me", {
        method: "PATCH",
        body: {
          doctorProfile: {
            department: deptId || undefined,
            licenseNumber: licenseNumber.trim() || undefined,
            licenseDocumentUrl: licenseDocUrl.trim() || undefined,
            clinicName: clinicName.trim() || undefined,
            experienceYears: Number(experienceYears) || 0,
            fee: Number(fee) || 1000,
            conditionsTreated: conditions,
          },
        },
      }),
    onSuccess: async (res) => {
      setUser(res.user);
      await refreshUser();
      toast.success("Profile updated — verification will be reviewed again.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const passwordMutation = useMutation({
    mutationFn: (vals: z.infer<typeof passwordSchema>) =>
      apiFetch<{ message: string }>("/users/me/password", {
        method: "PATCH",
        body: {
          currentPassword: vals.currentPassword,
          newPassword: vals.newPassword,
        },
      }),
    onSuccess: () => {
      toast.success("Password changed successfully.");
      passwordForm.reset();
    },
    onError: (err) => {
      if (err instanceof ApiClientError && err.errors) {
        for (const e of err.errors) {
          if (e.path === "currentPassword") {
            passwordForm.setError("currentPassword", { message: e.message });
          }
        }
      }
      toast.error(err instanceof Error ? err.message : "Password update failed.");
    },
  });

  const removeSavedMutation = useMutation({
    mutationFn: (doctorId: string) =>
      apiFetch(`/saved-doctors/${doctorId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Removed from saved specialists.");
      void queryClient.invalidateQueries({ queryKey: ["saved-doctors"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const addCondition = () => {
    const trimmed = newCondition.trim();
    if (!trimmed) return;
    if (conditions.length >= 30) {
      toast.error("You can list up to 30 conditions treated.");
      return;
    }
    if (trimmed.length > 80) {
      toast.error("Each condition must be 80 characters or fewer.");
      return;
    }
    if (!conditions.includes(trimmed)) {
      setConditions((prev) => [...prev, trimmed]);
    }
    setNewCondition("");
  };

  return (
    <>
      <section className="flex flex-col justify-between gap-6 rounded-2xl border border-border bg-surface p-6 sm:flex-row sm:items-center sm:p-8 shadow-xs">
        <div className="flex items-center gap-5">
          <div className="relative">
            <Avatar className="h-20 w-20 border-2 border-primary/20">
              <AvatarImage src={avatarUrl || user.image} alt={user.name} />
              <AvatarFallback className="text-lg">
                {user.name.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <label
              htmlFor="avatar-upload-input"
              title="Upload profile photo"
              className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-primary shadow-sm hover:bg-elevated"
            >
              {uploadingAvatar ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Camera className="h-3.5 w-3.5" />
              )}
              <input
                id="avatar-upload-input"
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleAvatarUpload}
              />
            </label>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-bold text-foreground">
                {user.name}
              </h1>
              <Badge variant="secondary" className="capitalize">
                {user.role === "operator"
                  ? "Specialist Doctor"
                  : user.role === "user"
                  ? "Patient"
                  : "Admin"}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted">{user.email}</p>
            <p className="mt-1 text-xs text-muted">
              Member since{" "}
              {formatDateDisplay(user.createdAt ? user.createdAt.slice(0, 10) : "", "MMM yyyy")}
            </p>
          </div>
        </div>

        {user.role === "operator" && user.doctorProfile && (
          <div className="flex flex-col items-start gap-1.5 sm:items-end">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
              Verification Status
            </span>
            <Badge
              className={getStatusBadgeClasses(
                user.doctorProfile.verificationStatus
              )}
            >
              {user.doctorProfile.verificationStatus === "approved" && (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              {user.doctorProfile.verificationStatus === "pending" && (
                <Clock className="h-3.5 w-3.5" />
              )}
              {user.doctorProfile.verificationStatus === "rejected" && (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              <span className="capitalize">
                {user.doctorProfile.verificationStatus}
              </span>
            </Badge>
          </div>
        )}
      </section>

      <Tabs defaultValue="personal" className="mt-8">
        <TabsList>
          <TabsTrigger value="personal">
            <UserIcon className="mr-1.5 h-4 w-4" />
            Personal Information
          </TabsTrigger>
          <TabsTrigger value="security">
            <Shield className="mr-1.5 h-4 w-4" />
            Security
          </TabsTrigger>
          {user.role === "user" && (
            <TabsTrigger value="saved">
              <Heart className="mr-1.5 h-4 w-4" />
              Saved Specialists
            </TabsTrigger>
          )}
          {user.role === "operator" && (
            <TabsTrigger value="credentials">
              <Stethoscope className="mr-1.5 h-4 w-4" />
              Professional Credentials
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="personal">
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Personal Information
            </h2>
            <form
              onSubmit={personalForm.handleSubmit((vals) =>
                personalMutation.mutate(vals)
              )}
              className="mt-5 space-y-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="prof-name">Full Name</Label>
                  <Input
                    id="prof-name"
                    autoComplete="name"
                    maxLength={80}
                    className="mt-1.5"
                    {...personalForm.register("name")}
                  />
                  {personalForm.formState.errors.name && (
                    <p className="mt-1 text-xs text-danger">
                      {personalForm.formState.errors.name.message}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="prof-email">Email (Read-Only)</Label>
                  <Input
                    id="prof-email"
                    value={user.email}
                    disabled
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="prof-phone">Phone Number</Label>
                  <Input
                    id="prof-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    maxLength={30}
                    placeholder="+880 1711-000000"
                    className="mt-1.5"
                    {...personalForm.register("phone")}
                  />
                </div>
                <div>
                  <Label htmlFor="prof-location">City / Location</Label>
                  <Input
                    id="prof-location"
                    autoComplete="address-level2"
                    maxLength={120}
                    placeholder="Dhaka"
                    className="mt-1.5"
                    {...personalForm.register("location")}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="prof-bio">
                  Short Bio (Max 300 characters)
                </Label>
                <Textarea
                  id="prof-bio"
                  rows={3}
                  maxLength={300}
                  placeholder="Tell patients or specialists a little about yourself..."
                  className="mt-1.5"
                  {...personalForm.register("bio")}
                />
                <p className="mt-1 text-right text-[11px] text-muted">
                  {bioLength}/300
                </p>
              </div>

              <Button type="submit" disabled={personalMutation.isPending}>
                {personalMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Save Personal Info
              </Button>
            </form>
          </div>
        </TabsContent>

        <TabsContent value="security">
          <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Change Password
            </h2>
            <p className="mt-1 text-sm text-muted">
              Must be at least 6 characters with both uppercase and lowercase
              letters.
            </p>
            <form
              onSubmit={passwordForm.handleSubmit((vals) =>
                passwordMutation.mutate(vals)
              )}
              className="mt-5 max-w-md space-y-4"
            >
              <div>
                <Label htmlFor="curr-pass">Current Password</Label>
                <Input
                  id="curr-pass"
                  type="password"
                  autoComplete="current-password"
                  className="mt-1.5"
                  {...passwordForm.register("currentPassword")}
                />
                {passwordForm.formState.errors.currentPassword && (
                  <p className="mt-1 text-xs text-danger">
                    {passwordForm.formState.errors.currentPassword.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="new-pass">New Password</Label>
                <Input
                  id="new-pass"
                  type="password"
                  autoComplete="new-password"
                  maxLength={128}
                  className="mt-1.5"
                  {...passwordForm.register("newPassword")}
                />
                {passwordForm.formState.errors.newPassword && (
                  <p className="mt-1 text-xs text-danger">
                    {passwordForm.formState.errors.newPassword.message}
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="conf-pass">Confirm New Password</Label>
                <Input
                  id="conf-pass"
                  type="password"
                  autoComplete="new-password"
                  maxLength={128}
                  className="mt-1.5"
                  {...passwordForm.register("confirmPassword")}
                />
                {passwordForm.formState.errors.confirmPassword && (
                  <p className="mt-1 text-xs text-danger">
                    {passwordForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
              <Button type="submit" disabled={passwordMutation.isPending}>
                {passwordMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Update Password
              </Button>
            </form>
          </div>
        </TabsContent>

        {user.role === "user" && (
          <TabsContent value="saved">
            <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
              <h2 className="font-display text-lg font-semibold text-foreground">
                Saved Specialists
              </h2>
              {savedLoading ? (
                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <Skeleton className="h-72 rounded-2xl" />
                  <Skeleton className="h-72 rounded-2xl" />
                </div>
              ) : savedError ? (
                <div className="mt-6 rounded-2xl border border-border p-8 text-center">
                  <p className="text-sm text-muted">
                    Unable to load saved specialists right now.
                  </p>
                  <Button
                    variant="outline"
                    className="mt-3"
                    onClick={() => refetchSaved()}
                  >
                    Retry
                  </Button>
                </div>
              ) : !savedData?.doctors || savedData.doctors.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-border p-10 text-center">
                  <Heart className="mx-auto h-8 w-8 text-muted" />
                  <p className="mt-2 font-medium text-foreground">
                    No saved specialists yet
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    Tap the heart icon on any specialist card to keep them
                    handy.
                  </p>
                  <Button className="mt-4" asChild>
                    <Link href="/doctors">Browse Specialists</Link>
                  </Button>
                </div>
              ) : (
                <div className="mt-6 grid auto-rows-fr gap-5 sm:grid-cols-2">
                  {savedData.doctors.map((doc) => (
                    <DoctorCard
                      key={doc._id}
                      doctor={doc}
                      isSaved
                      savingBusy={removeSavedMutation.isPending}
                      onToggleSave={(id) => removeSavedMutation.mutate(id)}
                    />
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        )}

        {user.role === "operator" && (
          <TabsContent value="credentials">
            <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    Medical Practice & BMDC Credentials
                  </h2>
                  <p className="text-xs text-muted">
                    Updating your department or BMDC license triggers an admin
                    verification review.
                  </p>
                </div>
                {user.doctorProfile?.verificationFeedback && (
                  <div className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                    Reviewer Note: {user.doctorProfile.verificationFeedback}
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Department / Specialty</Label>
                  <Select value={deptId} onValueChange={setDeptId}>
                    <SelectTrigger className="mt-1.5">
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {(deptData?.departments ?? []).map((d) => (
                        <SelectItem key={d._id} value={d._id}>
                          {d.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="cred-license">
                    BMDC Registration / License No.
                  </Label>
                  <Input
                    id="cred-license"
                    maxLength={60}
                    value={licenseNumber}
                    onChange={(e) => setLicenseNumber(e.target.value)}
                    placeholder="BMDC-A-48219"
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="cred-clinic">Primary Clinic / Hospital</Label>
                  <Input
                    id="cred-clinic"
                    maxLength={160}
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    placeholder="Square Hospital, Dhaka"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="cred-exp">Experience (Years)</Label>
                  <Input
                    id="cred-exp"
                    type="number"
                    min={0}
                    max={70}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="cred-fee">
                    Standard Consultation Fee (BDT ৳)
                  </Label>
                  <Input
                    id="cred-fee"
                    type="number"
                    min={100}
                    max={1000000}
                    value={fee}
                    onChange={(e) => setFee(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
              </div>

              <div>
                <Label>BMDC License Certificate Image</Label>
                <div className="mt-2 flex flex-wrap items-center gap-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-elevated/60">
                    {uploadingLicense ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4 text-primary" />
                    )}
                    Upload Certificate
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={handleLicenseUpload}
                    />
                  </label>
                  {licenseDocUrl && (
                    <a
                      href={licenseDocUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View Uploaded Document
                    </a>
                  )}
                </div>
                {licenseDocUrl && (
                  <div className="mt-3 max-w-xs overflow-hidden rounded-xl border border-border bg-background">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={licenseDocUrl}
                      alt="BMDC license preview"
                      className="h-36 w-full object-cover"
                    />
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="cond-input">
                  Conditions Treated ({conditions.length}/30)
                </Label>
                <div className="mt-1.5 flex gap-2">
                  <Input
                    id="cond-input"
                    maxLength={80}
                    value={newCondition}
                    onChange={(e) => setNewCondition(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCondition();
                      }
                    }}
                    placeholder="e.g. Hypertension, Arrhythmia..."
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={conditions.length >= 30}
                    onClick={addCondition}
                  >
                    <Plus className="h-4 w-4" />
                    Add
                  </Button>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {conditions.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium"
                    >
                      {c}
                      <button
                        type="button"
                        aria-label={`Remove ${c}`}
                        onClick={() =>
                          setConditions((prev) =>
                            prev.filter((item) => item !== c)
                          )
                        }
                        className="cursor-pointer text-muted hover:text-danger"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <Button
                type="button"
                disabled={credentialsMutation.isPending}
                onClick={() => credentialsMutation.mutate()}
              >
                {credentialsMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Save Professional Credentials
              </Button>
            </div>
          </TabsContent>
        )}
      </Tabs>
    </>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <RoleGuard allowedRoles={["user", "operator", "admin"]}>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
          {user && <ProfileWorkspace key={user._id} user={user} />}
        </main>
      </RoleGuard>
      <Footer />
    </div>
  );
}
