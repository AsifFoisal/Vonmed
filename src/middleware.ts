import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify, type JWTPayload } from "jose";

/**
 * Vonmed JWT + role middleware (HS256, shared JWT_SECRET).
 *
 * - Verifies the `vonmed_token` cookie with jose before any protected page loads.
 * - Missing / invalid token on private routes -> /login?callbackUrl=<encoded path>
 * - Role mismatch (e.g. patient opening /dashboard/admin) -> that user's dashboard
 * - Authenticated visitors to /login or /register -> their role dashboard
 *
 * Next.js 16+ still executes this file (with a deprecation notice) — the
 * filename is kept because the Vonmed security contract requires middleware.ts.
 */

const TOKEN_COOKIE = "vonmed_token";
const ROLES = new Set(["user", "operator", "admin"]);

type VonmedRole = "user" | "operator" | "admin";

interface VonmedJwtPayload extends JWTPayload {
  role?: unknown;
  user?: { role?: unknown };
}

function extractRole(payload: VonmedJwtPayload): VonmedRole | null {
  const candidate = payload.role ?? payload.user?.role;
  return typeof candidate === "string" && ROLES.has(candidate)
    ? (candidate as VonmedRole)
    : null;
}

function dashboardFor(role: VonmedRole): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "operator") return "/dashboard/operator";
  return "/dashboard/patient";
}

function requiredRoleFor(pathname: string): VonmedRole | null {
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
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) {
    return "user";
  }
  return null;
}

function isProtectedRoute(pathname: string): boolean {
  return (
    pathname === "/profile" ||
    pathname === "/checkout" ||
    pathname.startsWith("/checkout/") ||
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/")
  );
}

function redirectToLogin(request: NextRequest, clearCookie: boolean): NextResponse {
  const { pathname, search } = request.nextUrl;
  const callbackUrl = encodeURIComponent(`${pathname}${search}`);
  const response = NextResponse.redirect(
    new URL(`/login?callbackUrl=${callbackUrl}`, request.url)
  );
  if (clearCookie) response.cookies.delete(TOKEN_COOKIE);
  return response;
}

function clearInvalidCookieAndContinue(): NextResponse {
  const response = NextResponse.next();
  response.cookies.delete(TOKEN_COOKIE);
  return response;
}

function withRefreshedCookie(request: NextRequest, response: NextResponse, token: string) {
  response.cookies.set({
    name: TOKEN_COOKIE,
    value: token,
    path: "/",
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    maxAge: 7 * 24 * 60 * 60,
  });
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const protectedRoute = isProtectedRoute(pathname);
  const token = request.cookies.get(TOKEN_COOKIE)?.value;

  if (!token) {
    if (protectedRoute) return redirectToLogin(request, false);
    return NextResponse.next();
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("Vonmed middleware: JWT_SECRET is not configured.");
    if (protectedRoute) return redirectToLogin(request, true);
    return NextResponse.next();
  }

  let role: VonmedRole | null = null;
  try {
    const { payload } = await jwtVerify<VonmedJwtPayload>(
      token,
      new TextEncoder().encode(secret),
      { algorithms: ["HS256"] }
    );
    role = extractRole(payload);
  } catch {
    role = null;
  }

  if (!role) {
    if (protectedRoute) return redirectToLogin(request, true);
    if (isAuthPage) return clearInvalidCookieAndContinue();
    return NextResponse.next();
  }

  // Signed-in users never see the auth screens.
  if (isAuthPage) {
    return withRefreshedCookie(
      request,
      NextResponse.redirect(new URL(dashboardFor(role), request.url)),
      token
    );
  }

  const required = requiredRoleFor(pathname);
  if (required && required !== role) {
    return NextResponse.redirect(new URL(dashboardFor(role), request.url));
  }

  return withRefreshedCookie(request, NextResponse.next(), token);
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile",
    "/checkout/:path*",
    "/login",
    "/register",
  ],
};
