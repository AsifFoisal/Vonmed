import { MAX_UPLOAD_BYTES } from "@/lib/constants";
import { getStoredToken } from "@/lib/session";
import type { ApiFieldError } from "@/types/api";

export const AUTH_EVENTS = {
  unauthorized: "vonmed:unauthorized",
  forbidden: "vonmed:forbidden",
} as const;

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** Auth endpoints and the initial /auth/me probe handle their own errors. */
  skipAuthHandling?: boolean;
}

export class ApiError extends Error {
  status: number;
  errors: ApiFieldError[];
  /** True when the global auth/session layer already surfaced this error. */
  handled: boolean;

  constructor(message: string, status = 0, errors: ApiFieldError[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.handled = false;
  }
}

function apiBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (!base) {
    throw new ApiError(
      "Vonmed API URL is not configured. Set NEXT_PUBLIC_API_URL and restart the app.",
      0
    );
  }
  return base;
}

function statusFallbackMessage(status: number): string {
  if (status === 400) return "Please check the submitted details and try again.";
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You do not have permission to perform this action.";
  if (status === 404) return "We couldn't find what you were looking for.";
  if (status === 409) return "That action conflicts with an existing record.";
  if (status === 429) return "Too many requests. Please wait a moment and try again.";
  if (status >= 500) {
    return "Vonmed's service is temporarily unavailable. Please try again shortly.";
  }
  return "Something went wrong. Please try again.";
}

function normaliseFieldErrors(raw: unknown): ApiFieldError[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is { path?: unknown; message?: unknown } =>
        Boolean(item) && typeof item === "object"
    )
    .map((item) => ({
      path: typeof item.path === "string" ? item.path : "",
      message:
        typeof item.message === "string" ? item.message : "Invalid value",
    }))
    .filter((item) => item.path || item.message);
}

function dispatchErrorSideEffects(error: ApiError): void {
  if (typeof window === "undefined") return;
  if (error.status === 401) {
    error.handled = true;
    window.dispatchEvent(
      new CustomEvent(AUTH_EVENTS.unauthorized, {
        detail: { message: error.message },
      })
    );
  } else if (error.status === 403) {
    error.handled = true;
    window.dispatchEvent(
      new CustomEvent(AUTH_EVENTS.forbidden, {
        detail: { message: error.message, status: error.status },
      })
    );
  }
}

async function readErrorPayload(response: Response): Promise<{
  message?: string;
  errors?: ApiFieldError[];
}> {
  try {
    const text = await response.text();
    if (!text) return {};
    const parsed = JSON.parse(text) as {
      message?: unknown;
      errors?: unknown;
    };
    return {
      message: typeof parsed.message === "string" ? parsed.message : undefined,
      errors: normaliseFieldErrors(parsed.errors),
    };
  } catch {
    return {};
  }
}

function buildHeaders(options: ApiFetchOptions): Headers {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;
  const isBlob =
    typeof Blob !== "undefined" && options.body instanceof Blob;

  if (options.body !== undefined && !isFormData && !isBlob) {
    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }

  const token = getStoredToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  return headers;
}

function buildBody(options: ApiFetchOptions): BodyInit | undefined {
  if (options.body === undefined || options.body === null) return undefined;
  if (typeof FormData !== "undefined" && options.body instanceof FormData) {
    return options.body;
  }
  if (typeof Blob !== "undefined" && options.body instanceof Blob) {
    return options.body;
  }
  if (typeof options.body === "string") return options.body;
  return JSON.stringify(options.body);
}

async function rawRequest(
  path: string,
  options: ApiFetchOptions = {}
): Promise<Response> {
  const base = apiBaseUrl();
  const url = `${base}${path.startsWith("/") ? path : `/${path}`}`;
  const { body: _body, skipAuthHandling, headers: _headers, ...rest } = options;
  void _body;
  void _headers;

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      method: options.method ?? (options.body !== undefined ? "POST" : "GET"),
      headers: buildHeaders(options),
      body: buildBody(options),
      cache: "no-store",
      credentials: "omit",
    });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") {
      throw new ApiError("The request was cancelled.", 0);
    }
    throw new ApiError(
      "We couldn't reach the Vonmed service. Check your connection and try again.",
      0
    );
  }

  if (!response.ok) {
    const payload = await readErrorPayload(response);
    const error = new ApiError(
      payload.message || statusFallbackMessage(response.status),
      response.status,
      payload.errors ?? []
    );
    if (!skipAuthHandling) dispatchErrorSideEffects(error);
    throw error;
  }

  return response;
}

function unwrapEnvelope<T>(payload: unknown): T {
  if (payload && typeof payload === "object" && "success" in payload) {
    const envelope = payload as { success?: boolean; data?: unknown; message?: unknown };
    if (envelope.success === false) {
      throw new ApiError(
        typeof envelope.message === "string"
          ? envelope.message
          : "The request could not be completed.",
        400
      );
    }
    return envelope.data as T;
  }
  return payload as T;
}

/** Typed JSON request against Vonmed API v1.0. */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const response = await rawRequest(path, options);
  if (response.status === 204) return undefined as T;

  const text = await response.text();
  if (!text) return undefined as T;

  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new ApiError(
      "Vonmed returned an unexpected response. Please try again.",
      response.status
    );
  }

  return unwrapEnvelope<T>(payload);
}

/** Authenticated binary download (invoice / prescription PDFs). */
export async function apiFetchBlob(
  path: string,
  options: ApiFetchOptions = {}
): Promise<Blob> {
  const response = await rawRequest(path, {
    ...options,
    method: options.method ?? "GET",
    headers: {
      Accept: "application/pdf,application/octet-stream,*/*",
      ...(options.headers ?? {}),
    },
  });
  return response.blob();
}

export async function downloadFileFromApi(
  path: string,
  filename: string
): Promise<void> {
  const blob = await apiFetchBlob(path);
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename.replace(/[\\/:*?"<>|]+/g, "-");
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Give the browser a moment to start the download before releasing memory.
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4_000);
}

/** Upload a single image (multipart field `image`) and return its hosted URL. */
export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new ApiError(
      "Please choose an image file (JPG, PNG, WebP or GIF).",
      400
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError("Image must be 5 MB or smaller.", 400);
  }
  const formData = new FormData();
  formData.append("image", file);
  const data = await apiFetch<{ url: string }>("/uploads", {
    method: "POST",
    body: formData,
  });
  if (!data?.url) {
    throw new ApiError("Upload succeeded but no image URL was returned.", 500);
  }
  return data.url;
}
