"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { normalizeSavedDoctors } from "@/lib/adapters";
import { apiFetch } from "@/lib/api";
import { toastApiError } from "@/lib/errors";
import { queryKeys } from "@/lib/query-keys";
import type { DoctorCard } from "@/types/api";

interface ToggleInput {
  doctor: DoctorCard;
  save: boolean;
}

/**
 * Patient's saved specialists with optimistic add/remove.
 * Only runs for signed-in patient accounts (other roles get an empty list).
 */
export function useSavedDoctors() {
  const { user, token, loading } = useAuth();
  const queryClient = useQueryClient();
  const isPatient = user?.role === "user";
  const queryKey = queryKeys.savedDoctors();

  const savedQuery = useQuery({
    queryKey,
    queryFn: async () => normalizeSavedDoctors(await apiFetch<unknown>("/saved-doctors")),
    enabled: !loading && Boolean(token) && isPatient,
    staleTime: 60_000,
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ doctor, save }: ToggleInput) => {
      if (save) {
        await apiFetch<unknown>("/saved-doctors", {
          method: "POST",
          body: { doctorId: doctor._id },
        });
      } else {
        await apiFetch<unknown>(`/saved-doctors/${encodeURIComponent(doctor._id)}`, {
          method: "DELETE",
        });
      }
    },
    onMutate: async ({ doctor, save }) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<DoctorCard[]>(queryKey);
      queryClient.setQueryData<DoctorCard[]>(queryKey, (old = []) => {
        if (save) {
          return old.some((item) => item._id === doctor._id) ? old : [doctor, ...old];
        }
        return old.filter((item) => item._id !== doctor._id);
      });
      return { previous };
    },
    onError: (error, variables, context) => {
      if (context?.previous !== undefined) {
        queryClient.setQueryData(queryKey, context.previous);
      }
      toastApiError(
        error,
        variables.save
          ? "We couldn't save this specialist. Please try again."
          : "We couldn't remove this specialist. Please try again."
      );
    },
    onSuccess: (_data, variables) => {
      toast.success(
        variables.save
          ? "Specialist saved to your list."
          : "Specialist removed from your saved list."
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const savedDoctors = React.useMemo(() => savedQuery.data ?? [], [savedQuery.data]);
  const isSaved = React.useCallback(
    (doctorId: string) => savedDoctors.some((doctor) => doctor._id === doctorId),
    [savedDoctors]
  );

  const toggleSaved = React.useCallback(
    (doctor: DoctorCard) => {
      const save = !savedDoctors.some((item) => item._id === doctor._id);
      toggleMutation.mutate({ doctor, save });
    },
    [savedDoctors, toggleMutation]
  );

  return {
    savedDoctors,
    isSaved,
    toggleSaved,
    isToggling: toggleMutation.isPending,
    togglingId: toggleMutation.isPending ? toggleMutation.variables?.doctor._id : undefined,
    isLoading: savedQuery.isPending && savedQuery.fetchStatus !== "idle" && isPatient,
    isError: savedQuery.isError,
    refetch: savedQuery.refetch,
    enabled: isPatient,
  };
}
