import { getRoleDashboardPath } from "@/lib/utils";
import type { AuthUser } from "@/types/vonmed";

/**
 * Returns true only for same-origin relative paths that the signed-in user is
 * allowed to open immediately after authentication. Protocol-relative URLs
 * (`//host`), auth pages and role-restricted areas are rejected so users fall
 * back to their own role dashboard.
 */
export function isCompatibleCallback(
  callbackUrl: string | null | undefined,
  user: Pick<AuthUser, "role">
): callbackUrl is string {
  if (
    !callbackUrl ||
    !callbackUrl.startsWith("/") ||
    callbackUrl.startsWith("//") ||
    callbackUrl.startsWith("/\\")
  ) {
    return false;
  }

  const path = callbackUrl.split(/[?#]/, 1)[0];
  if (path === "/login" || path === "/register") return false;
  if (path.startsWith("/dashboard/admin") && user.role !== "admin") {
    return false;
  }
  if (path.startsWith("/dashboard/operator") && user.role !== "operator") {
    return false;
  }
  if (path.startsWith("/dashboard/patient") && user.role !== "user") {
    return false;
  }
  if (path.startsWith("/checkout") && user.role !== "user") return false;
  return true;
}

/** Role-compatible callback URL when safe, otherwise the role dashboard. */
export function getPostAuthPath(
  callbackUrl: string | null | undefined,
  user: Pick<AuthUser, "role">
): string {
  return isCompatibleCallback(callbackUrl, user)
    ? callbackUrl
    : getRoleDashboardPath(user.role);
}
