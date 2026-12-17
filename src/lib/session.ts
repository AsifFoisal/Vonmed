import type { AuthUser } from "@/types/api";

export const TOKEN_STORAGE_KEY = "vonmed_token";
export const USER_STORAGE_KEY = "vonmed_user";
export const TOKEN_COOKIE_NAME = "vonmed_token";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getStoredToken(): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getCookieToken(): string | null {
  if (!isBrowser()) return null;
  const prefix = `${TOKEN_COOKIE_NAME}=`;
  const entry = document.cookie
    .split("; ")
    .find((row) => row.startsWith(prefix));
  if (!entry) return null;
  try {
    return decodeURIComponent(entry.slice(prefix.length));
  } catch {
    return null;
  }
}

export function writeTokenCookie(
  token: string,
  maxAgeSeconds: number = SESSION_MAX_AGE_SECONDS
): void {
  if (!isBrowser()) return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${TOKEN_COOKIE_NAME}=${encodeURIComponent(
    token
  )}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax${secure}`;
}

export function clearTokenCookie(): void {
  if (!isBrowser()) return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${TOKEN_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

export function getCachedUser(): AuthUser | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    return parsed && typeof parsed === "object" && parsed.role ? parsed : null;
  } catch {
    return null;
  }
}

export function persistSession(token: string, user: AuthUser): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Storage can be unavailable in private mode; the cookie still carries the JWT.
  }
  writeTokenCookie(token);
}

export function updateCachedUser(user: AuthUser): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota / privacy mode failures.
  }
}

export function clearStoredSession(): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(USER_STORAGE_KEY);
  } catch {
    // ignore
  }
  clearTokenCookie();
}

/** Build a login URL that returns the user to where they were. */
export function buildLoginUrl(callbackUrl?: string | null): string {
  if (!callbackUrl) return "/login";
  return `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`;
}

export function currentLocationCallback(): string | null {
  if (!isBrowser()) return null;
  const { pathname, search } = window.location;
  if (
    pathname === "/login" ||
    pathname === "/register" ||
    pathname.startsWith("/login/") ||
    pathname.startsWith("/register/")
  ) {
    return null;
  }
  return `${pathname}${search}`;
}
