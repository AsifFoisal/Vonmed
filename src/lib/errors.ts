import { toast } from "sonner";
import { ApiError } from "@/lib/api";
import type { ApiFieldError } from "@/types/api";

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (error instanceof ApiError) return error.message || fallback;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getFieldErrors(error: unknown): ApiFieldError[] {
  return error instanceof ApiError ? error.errors : [];
}

/**
 * Toast an API error unless the global layer already handled it (401 session
 * expiry / 403 forbidden notices are surfaced centrally by AuthProvider).
 */
export function toastApiError(
  error: unknown,
  fallback?: string
): void {
  if (error instanceof ApiError && error.handled) return;
  toast.error(getErrorMessage(error, fallback));
}

export function toastSuccess(message: string, description?: string): void {
  toast.success(message, description ? { description } : undefined);
}

export function toastInfo(message: string, description?: string): void {
  toast.info(message, description ? { description } : undefined);
}
