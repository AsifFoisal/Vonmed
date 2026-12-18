import { toast } from "sonner";
import type {
  ApiErrorEnvelope,
  ApiFieldError,
  ApiSuccessEnvelope,
} from "@/types/vonmed";

export const TOKEN_STORAGE_KEY = "vonmed_token";
export const USER_STORAGE_KEY = "vonmed_user";
export const TOKEN_COOKIE_NAME = "vonmed_token";

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, "");
  }
  return "/api";
}

export class ApiClientError extends Error {
  status: number;
  errors?: ApiFieldError[];

  constructor(message: string, status: number, errors?: ApiFieldError[]) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.errors = errors;
  }
}

type UnauthorizedHandler = (reason: "expired" | "suspended", message: string) => void;
let onUnauthorizedCallback: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorizedCallback = handler;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  const fromLs = window.localStorage.getItem(TOKEN_STORAGE_KEY);
  if (fromLs) return fromLs;
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${TOKEN_COOKIE_NAME}=([^;]*)`)
  );
  return match ? decodeURIComponent(match[1]) : null;
}

export function persistSessionTokens(token: string, userJson?: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  if (userJson) {
    window.localStorage.setItem(USER_STORAGE_KEY, userJson);
  }
  const isHttps = window.location.protocol === "https:";
  const secureFlag = isHttps ? "; Secure" : "";
  document.cookie = `${TOKEN_COOKIE_NAME}=${encodeURIComponent(
    token
  )}; path=/; SameSite=Lax; max-age=${7 * 24 * 60 * 60}${secureFlag}`;
}

export function clearSessionTokens() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  window.localStorage.removeItem(USER_STORAGE_KEY);
  document.cookie = `${TOKEN_COOKIE_NAME}=; path=/; SameSite=Lax; max-age=0`;
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuthRedirect?: boolean;
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${normalizedPath}`;

  const token = getStoredToken();
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers = new Headers(options.headers);
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (!isFormData && options.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      headers,
      cache: "no-store",
      body: isFormData
        ? (options.body as FormData)
        : options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
    });
  } catch {
    throw new ApiClientError(
      "Network connection issue. Please check your connection and try again.",
      0
    );
  }

  const json = (await res.json().catch(() => null)) as
    | ApiSuccessEnvelope<T>
    | ApiErrorEnvelope
    | null;

  if (!res.ok || !json || json.success === false) {
    const errMsg =
      (json && "message" in json && json.message) ||
      `Request failed (${res.status})`;
    const fieldErrors =
      json && "errors" in json ? json.errors : undefined;

    if (res.status === 401 && !options.skipAuthRedirect && token) {
      clearSessionTokens();
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback(
          "expired",
          "Your session expired. Please sign in again."
        );
      } else {
        toast.error("Your session expired. Please sign in again.");
      }
    }

    if (res.status === 403) {
      toast.error(errMsg);
      if (errMsg.toLowerCase().includes("suspended") && onUnauthorizedCallback) {
        onUnauthorizedCallback("suspended", errMsg);
      }
    }

    throw new ApiClientError(errMsg, res.status, fieldErrors);
  }

  return json.data;
}

export async function downloadPdfBlob(endpoint: string, filename: string) {
  const baseUrl = getApiBaseUrl();
  const normalizedPath = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const token = getStoredToken();

  const res = await fetch(`${baseUrl}${normalizedPath}`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store",
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.message || "Failed to download PDF document.");
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}
