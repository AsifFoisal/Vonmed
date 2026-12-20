"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  Search,
  BadgeCheck,
  Loader2,
  Ban,
  RotateCcw,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateDisplay, getStatusBadgeClasses } from "@/lib/utils";
import type { AdminDoctor, PaginationMeta } from "@/types/vonmed";

function LicensePreview({ url, name }: { url: string; name: string }) {
  const [failed, setFailed] = useState(false);
  const isPdf = /\.pdf(?:$|[?#])/i.test(url);

  if (!url || failed || isPdf) {
    return (
      <div className="flex aspect-[14/9] w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-4 text-center">
        <FileText className="h-7 w-7 text-primary" />
        <p className="text-xs font-semibold text-foreground">
          {isPdf
            ? "PDF certificate attached"
            : "Certificate preview unavailable"}
        </p>
        <p className="text-[11px] text-muted">
          Use &ldquo;Open full&rdquo; to inspect the license document.
        </p>
      </div>
    );
  }

  return (
    <div className="flex aspect-[14/9] w-full items-center justify-center overflow-hidden rounded-lg border border-border bg-[#e9e2d2]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={`${name} license certificate`}
        onError={() => setFailed(true)}
        className="h-full w-full object-contain"
      />
    </div>
  );
}

export default function AdminDoctorsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">(
    "pending"
  );
  const [search, setSearch] = useState("");
  const [rejectTarget, setRejectTarget] = useState<AdminDoctor | null>(null);
  const [rejectFeedback, setRejectFeedback] = useState("");

  const { data: allPending } = useQuery({
    queryKey: ["admin", "doctors", "pending-count"],
    queryFn: () =>
      apiFetch<{ doctors: AdminDoctor[]; meta: PaginationMeta }>(
        "/admin/doctors?status=pending&limit=50"
      ),
  });
  const { data: allApproved } = useQuery({
    queryKey: ["admin", "doctors", "approved-count"],
    queryFn: () =>
      apiFetch<{ doctors: AdminDoctor[]; meta: PaginationMeta }>(
        "/admin/doctors?status=approved&limit=50"
      ),
  });
  const { data: allRejected } = useQuery({
    queryKey: ["admin", "doctors", "rejected-count"],
    queryFn: () =>
      apiFetch<{ doctors: AdminDoctor[]; meta: PaginationMeta }>(
        "/admin/doctors?status=rejected&limit=50"
      ),
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin", "doctors", tab, search],
    queryFn: () =>
      apiFetch<{ doctors: AdminDoctor[]; meta: PaginationMeta }>(
        `/admin/doctors?status=${tab}&search=${encodeURIComponent(
          search.trim()
        )}&limit=50`
      ),
  });

  const verifyMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      status: "approved" | "rejected";
      feedback?: string;
    }) =>
      apiFetch(`/admin/doctors/${payload.id}/verify`, {
        method: "PATCH",
        body: {
          status: payload.status,
          feedback: payload.feedback,
        },
      }),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.status === "approved"
          ? "Specialist approved and published!"
          : "Application rejected with feedback."
      );
      setRejectTarget(null);
      setRejectFeedback("");
      void queryClient.invalidateQueries({ queryKey: ["admin", "doctors"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const badgeMutation = useMutation({
    mutationFn: (payload: { id: string; verifiedBadge: boolean }) =>
      apiFetch(`/admin/doctors/${payload.id}/badge`, {
        method: "PATCH",
        body: { verifiedBadge: payload.verifiedBadge },
      }),
    onSuccess: () => {
      toast.success("Verified badge updated.");
      void queryClient.invalidateQueries({ queryKey: ["admin", "doctors"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const suspendMutation = useMutation({
    mutationFn: (payload: { id: string; isSuspended: boolean }) =>
      apiFetch(`/admin/users/${payload.id}/suspend`, {
        method: "PATCH",
        body: { isSuspended: payload.isSuspended },
      }),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.isSuspended
          ? "Specialist account suspended."
          : "Specialist account reactivated."
      );
      void queryClient.invalidateQueries({ queryKey: ["admin", "doctors"] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const doctors = data?.doctors ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          value={tab}
          onValueChange={(v) =>
            setTab(v as "pending" | "approved" | "rejected")
          }
        >
          <TabsList>
            <TabsTrigger value="pending">
              Pending ({allPending?.meta.total ?? 0})
            </TabsTrigger>
            <TabsTrigger value="approved">
              Approved ({allApproved?.meta.total ?? 0})
            </TabsTrigger>
            <TabsTrigger value="rejected">
              Rejected ({allRejected?.meta.total ?? 0})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or BMDC..."
            className="pl-9"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="text-sm text-muted">
            Unable to load verification queue.
          </p>
          <Button className="mt-3" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : doctors.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="font-display text-base font-semibold text-foreground">
            No {tab} specialist applications
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {doctors.map((doc) => (
            <article
              key={doc._id}
              className="rounded-2xl border border-border bg-surface p-6"
            >
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Identity & Clinical Metadata */}
                <div className="space-y-3 lg:col-span-8">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <Avatar className="h-14 w-14">
                        <AvatarImage src={doc.image} alt={doc.name} />
                        <AvatarFallback>
                          {doc.name.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="font-display text-lg font-bold text-foreground">
                            {doc.name}
                          </h2>
                          {doc.verifiedBadge && (
                            <BadgeCheck className="h-4 w-4 text-primary" />
                          )}
                        </div>
                        <p className="text-xs text-muted">
                          {doc.email} • {doc.phone || "No phone"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge
                        className={getStatusBadgeClasses(
                          doc.doctorProfile.verificationStatus
                        )}
                      >
                        {doc.doctorProfile.verificationStatus}
                      </Badge>
                      {doc.isSuspended && (
                        <Badge variant="danger">Suspended</Badge>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-2 rounded-xl border border-border bg-background p-4 text-xs sm:grid-cols-2">
                    <p>
                      <span className="text-muted">Department:</span>{" "}
                      <strong className="text-foreground">
                        {doc.department.name}
                      </strong>
                    </p>
                    <p>
                      <span className="text-muted">BMDC License:</span>{" "}
                      <strong className="font-mono text-foreground">
                        {doc.doctorProfile.licenseNumber}
                      </strong>
                    </p>
                    <p>
                      <span className="text-muted">Clinic:</span>{" "}
                      <strong className="text-foreground">
                        {doc.clinicName} ({doc.location})
                      </strong>
                    </p>
                    <p>
                      <span className="text-muted">Experience & Applied:</span>{" "}
                      <strong className="text-foreground">
                        {doc.experienceYears} yrs •{" "}
                        {doc.createdAt
                          ? formatDateDisplay(
                              doc.createdAt.slice(0, 10),
                              "dd MMM yyyy"
                            )
                          : "—"}
                      </strong>
                    </p>
                  </div>

                  {doc.doctorProfile.verificationFeedback && (
                    <p className="rounded-xl border border-danger/25 bg-danger/10 p-3 text-xs text-danger">
                      Feedback: {doc.doctorProfile.verificationFeedback}
                    </p>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {tab === "pending" && (
                      <>
                        <Button
                          size="sm"
                          className="bg-emerald-600 text-white hover:bg-emerald-700"
                          disabled={verifyMutation.isPending}
                          onClick={() =>
                            verifyMutation.mutate({
                              id: doc._id,
                              status: "approved",
                            })
                          }
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve Specialist
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-danger hover:bg-danger/5"
                          disabled={verifyMutation.isPending}
                          onClick={() => {
                            setRejectTarget(doc);
                            setRejectFeedback("");
                          }}
                        >
                          <XCircle className="h-4 w-4" />
                          Reject
                        </Button>
                      </>
                    )}

                    {tab === "approved" && (
                      <>
                        <div className="flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-1.5 text-xs">
                          <Label
                            htmlFor={`badge-${doc._id}`}
                            className="cursor-pointer"
                          >
                            Verified Badge
                          </Label>
                          <Switch
                            id={`badge-${doc._id}`}
                            checked={doc.verifiedBadge}
                            onCheckedChange={(checked) =>
                              badgeMutation.mutate({
                                id: doc._id,
                                verifiedBadge: checked,
                              })
                            }
                          />
                        </div>

                        <Button
                          size="sm"
                          variant="outline"
                          className={
                            doc.isSuspended ? "text-success" : "text-danger"
                          }
                          disabled={suspendMutation.isPending}
                          onClick={() =>
                            suspendMutation.mutate({
                              id: doc._id,
                              isSuspended: !doc.isSuspended,
                            })
                          }
                        >
                          {doc.isSuspended ? (
                            <>
                              <RotateCcw className="h-3.5 w-3.5" />
                              Reactivate
                            </>
                          ) : (
                            <>
                              <Ban className="h-3.5 w-3.5" />
                              Suspend
                            </>
                          )}
                        </Button>

                        <Button size="sm" variant="ghost" asChild>
                          <Link href={`/doctors/${doc._id}`}>
                            View Profile
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* License Document Preview */}
                <div className="flex flex-col justify-between rounded-xl border border-border bg-background p-3 lg:col-span-4">
                  <div className="flex items-center justify-between pb-2 text-xs">
                    <span className="font-semibold text-foreground">
                      License Certificate
                    </span>
                    <a
                      href={doc.doctorProfile.licenseDocumentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      Open full
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <LicensePreview
                    key={doc.doctorProfile.licenseDocumentUrl}
                    url={doc.doctorProfile.licenseDocumentUrl}
                    name={doc.name}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Rejection Feedback Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Specialist Application</DialogTitle>
            <DialogDescription>
              Provide clear feedback explaining why {rejectTarget?.name}&apos;s
              credentials could not be verified yet.
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="reject-reason">Feedback (Required)</Label>
            <Textarea
              id="reject-reason"
              value={rejectFeedback}
              onChange={(e) => setRejectFeedback(e.target.value)}
              placeholder="e.g. BMDC registration document image is blurry or number does not match..."
              className="mt-1.5"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={
                verifyMutation.isPending || rejectFeedback.trim().length < 3
              }
              onClick={() =>
                rejectTarget &&
                verifyMutation.mutate({
                  id: rejectTarget._id,
                  status: "rejected",
                  feedback: rejectFeedback.trim(),
                })
              }
            >
              {verifyMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
