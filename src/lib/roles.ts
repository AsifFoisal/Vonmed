import type { Role } from "@/types/api";

export function dashboardPathForRole(role: Role): string {
  switch (role) {
    case "admin":
      return "/dashboard/admin";
    case "operator":
      return "/dashboard/operator";
    default:
      return "/dashboard/patient";
  }
}

export function roleLabel(role: Role): string {
  switch (role) {
    case "admin":
      return "Admin";
    case "operator":
      return "Doctor";
    default:
      return "Patient";
  }
}

/**
 * Which role (if any) owns a given /dashboard/* path.
 * `/dashboard` itself is shared and returns null.
 */
export function dashboardRoleForPath(pathname: string): Role | null {
  if (pathname === "/dashboard/admin" || pathname.startsWith("/dashboard/admin/")) {
    return "admin";
  }
  if (
    pathname === "/dashboard/operator" ||
    pathname.startsWith("/dashboard/operator/")
  ) {
    return "operator";
  }
  if (
    pathname === "/dashboard/patient" ||
    pathname.startsWith("/dashboard/patient/")
  ) {
    return "user";
  }
  return null;
}

/**
 * Whether a role may open a protected app path. Used by both middleware
 * (route protection) and the auth pages (callbackUrl compatibility).
 */
export function isRoleCompatiblePath(role: Role, pathname: string): boolean {
  const dashboardRole = dashboardRoleForPath(pathname);
  if (dashboardRole) return dashboardRole === role;
  if (pathname === "/dashboard") return true;
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) {
    return role === "user";
  }
  // /profile is available to every authenticated role, and public pages are fine.
  return true;
}

/**
 * Only allow same-origin, absolute-path redirects. Rejects protocol-relative
 * URLs ("//evil.com"), absolute URLs, and auth screens.
 */
export function sanitizeCallbackUrl(callbackUrl?: string | null): string | null {
  if (!callbackUrl) return null;
  const value = callbackUrl.trim();
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.includes("\\")) return null;
  try {
    const parsed = new URL(value, "https://vonmed.local");
    if (parsed.origin !== "https://vonmed.local") return null;
    if (
      parsed.pathname === "/login" ||
      parsed.pathname === "/register" ||
      parsed.pathname.startsWith("/login/") ||
      parsed.pathname.startsWith("/register/")
    ) {
      return null;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

export function resolvePostAuthRedirect(
  role: Role,
  callbackUrl?: string | null
): string {
  const safe = sanitizeCallbackUrl(callbackUrl);
  if (!safe) return dashboardPathForRole(role);
  const parsed = new URL(safe, "https://vonmed.local");
  if (parsed.pathname === "/dashboard") return dashboardPathForRole(role);
  if (!isRoleCompatiblePath(role, parsed.pathname)) {
    return dashboardPathForRole(role);
  }
  return safe;
}
