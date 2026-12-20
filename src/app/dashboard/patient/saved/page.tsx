"use client";

import React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DoctorCard } from "@/components/doctors/doctor-card";
import type { DoctorCard as DoctorCardType } from "@/types/vonmed";

export default function PatientSavedSpecialistsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["saved-doctors"],
    queryFn: () => apiFetch<{ doctors: DoctorCardType[] }>("/saved-doctors"),
  });

  const removeMutation = useMutation({
    mutationFn: (doctorId: string) =>
      apiFetch(`/saved-doctors/${doctorId}`, { method: "DELETE" }),
    onMutate: async (doctorId) => {
      await queryClient.cancelQueries({ queryKey: ["saved-doctors"] });
      const prev = queryClient.getQueryData<{ doctors: DoctorCardType[] }>([
        "saved-doctors",
      ]);
      if (prev) {
        queryClient.setQueryData(["saved-doctors"], {
          doctors: prev.doctors.filter((d) => d._id !== doctorId),
        });
      }
      return { prev };
    },
    onError: (err: Error, _id, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["saved-doctors"], ctx.prev);
      toast.error(err.message);
    },
    onSuccess: () => {
      toast.success("Removed from saved specialists.");
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["saved-doctors"] });
    },
  });

  const doctors = data?.doctors ?? [];

  if (isLoading) {
    return (
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-2xl" />
        <Skeleton className="h-80 rounded-2xl" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-8 text-center">
        <p className="text-sm text-muted">Unable to load saved specialists.</p>
        <Button className="mt-3" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  if (doctors.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-surface p-12 text-center">
        <Heart className="mx-auto h-8 w-8 text-muted" />
        <h2 className="mt-2 font-display text-lg font-semibold text-foreground">
          No saved specialists yet
        </h2>
        <p className="mt-1 text-sm text-muted">
          Save specialists while browsing so you can book repeat follow-ups in
          one click.
        </p>
        <Button className="mt-4" asChild>
          <Link href="/doctors">Browse Specialists</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid auto-rows-fr gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {doctors.map((doc) => (
        <DoctorCard
          key={doc._id}
          doctor={doc}
          isSaved
          savingBusy={removeMutation.isPending}
          onToggleSave={(id) => removeMutation.mutate(id)}
        />
      ))}
    </div>
  );
}
