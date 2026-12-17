"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError, apiFetch, AUTH_EVENTS } from "@/lib/api";
import {
  buildLoginUrl,
  clearStoredSession,
  currentLocationCallback,
  getCachedUser,
  getCookieToken,
  getStoredToken,
  persistSession,
  updateCachedUser,
  writeTokenCookie,
} from "@/lib/session";
import type { AuthResponse, AuthUser, MeResponse, Role } from "@/types/api";

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: Extract<Role, "user" | "operator">;
  image?: string;
}

export interface GoogleLoginInput {
  credential: string;
  role?: Extract<Role, "user" | "operator">;
}

type SetUserInput =
  | AuthUser
  | null
  | ((previous: AuthUser | null) => AuthUser | null);

export interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (input: LoginInput) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  googleLogin: (input: GoogleLoginInput) => Promise<AuthUser>;
  logout: (options?: { silent?: boolean }) => void;
  refreshUser: () => Promise<AuthUser | null>;
  setUser: (next: SetUserInput) => void;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

function isProtectedPath(pathname: string): boolean {
  return (
    pathname === "/profile" ||
    pathname.startsWith("/checkout") ||
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/")
  );
}

function isSuspendedError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403 && /suspend/i.test(error.message);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUserState] = React.useState<AuthUser | null>(null);
  const [token, setTokenState] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const tokenRef = React.useRef<string | null>(null);
  const authLockRef = React.useRef(false);

  const clearSessionState = React.useCallback(() => {
    clearStoredSession();
    tokenRef.current = null;
    setTokenState(null);
    setUserState(null);
    queryClient.clear();
  }, [queryClient]);

  const redirectToLogin = React.useCallback(
    (callbackUrl?: string | null) => {
      const callback = callbackUrl ?? currentLocationCallback();
      router.replace(buildLoginUrl(callback));
    },
    [router]
  );

  const expireUnauthorized = React.useCallback(
    (options?: { redirect?: boolean; callbackUrl?: string | null; message?: string }) => {
      if (authLockRef.current) return;
      authLockRef.current = true;
      clearSessionState();
      toast.error("Your session expired. Please sign in again.");
      if (options?.redirect !== false) {
        redirectToLogin(options?.callbackUrl);
      }
      window.setTimeout(() => {
        authLockRef.current = false;
      }, 1200);
    },
    [clearSessionState, redirectToLogin]
  );

  const expireSuspended = React.useCallback(
    (options?: { redirect?: boolean; callbackUrl?: string | null }) => {
      if (authLockRef.current) return;
      authLockRef.current = true;
      clearSessionState();
      toast.error("Your account has been suspended. You have been signed out.");
      if (options?.redirect !== false) {
        redirectToLogin(options?.callbackUrl ?? "/login");
      }
      window.setTimeout(() => {
        authLockRef.current = false;
      }, 1200);
    },
    [clearSessionState, redirectToLogin]
  );

  /* Global 401 / 403 handling for every API call made through apiFetch. */
  React.useEffect(() => {
    const onUnauthorized = () => {
      expireUnauthorized({ redirect: true });
    };
    const onForbidden = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string; status?: number }>).detail;
      const message = detail?.message || "You do not have permission to perform this action.";
      if (/suspend/i.test(message)) {
        expireSuspended({ redirect: true, callbackUrl: "/login" });
      } else {
        toast.error(message);
      }
    };
    window.addEventListener(AUTH_EVENTS.unauthorized, onUnauthorized);
    window.addEventListener(AUTH_EVENTS.forbidden, onForbidden);
    return () => {
      window.removeEventListener(AUTH_EVENTS.unauthorized, onUnauthorized);
      window.removeEventListener(AUTH_EVENTS.forbidden, onForbidden);
    };
  }, [expireSuspended, expireUnauthorized]);

  /* Restore the session on every hard refresh before guards decide anything. */
  React.useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const storedToken = getStoredToken() ?? getCookieToken();
      if (!storedToken) {
        if (!cancelled) setLoading(false);
        return;
      }

      // Keep localStorage and the JS-readable cookie in sync (e.g. cookie cleared manually).
      try {
        window.localStorage.setItem("vonmed_token", storedToken);
      } catch {
        // ignore storage failures
      }
      writeTokenCookie(storedToken);
      tokenRef.current = storedToken;

      try {
        const data = await apiFetch<MeResponse>("/auth/me", { skipAuthHandling: true });
        if (cancelled) return;
        if (data.user.isSuspended) {
          const onProtected = isProtectedPath(window.location.pathname);
          expireSuspended({
            redirect: onProtected,
            callbackUrl: currentLocationCallback(),
          });
          return;
        }
        persistSession(storedToken, data.user);
        setTokenState(storedToken);
        setUserState(data.user);
      } catch (error) {
        if (cancelled) return;
        const onProtected = isProtectedPath(window.location.pathname);
        if (error instanceof ApiError && error.status === 401) {
          expireUnauthorized({
            redirect: onProtected,
            callbackUrl: currentLocationCallback(),
          });
          return;
        }
        if (isSuspendedError(error) || (error instanceof ApiError && error.status === 403)) {
          expireSuspended({
            redirect: onProtected,
            callbackUrl: currentLocationCallback(),
          });
          return;
        }
        // Network / 5xx: keep a previously cached user so a flaky connection
        // doesn't log the person out. Guards still rely on /auth/me once online.
        const cached = getCachedUser();
        if (cached && cached.role) {
          setTokenState(storedToken);
          setUserState(cached);
        } else {
          clearStoredSession();
          tokenRef.current = null;
          setTokenState(null);
          setUserState(null);
        }
        toast.error("We couldn't verify your session right now. Please check your connection.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [expireSuspended, expireUnauthorized]);

  const applySession = React.useCallback((data: AuthResponse): AuthUser => {
    if (!data?.token || !data?.user) {
      throw new ApiError("Vonmed returned an incomplete sign-in response. Please try again.", 500);
    }
    if (data.user.isSuspended) {
      throw new ApiError(
        "Your account has been suspended. Please contact support@vonmed.com for help.",
        403
      );
    }
    authLockRef.current = false;
    tokenRef.current = data.token;
    persistSession(data.token, data.user);
    setTokenState(data.token);
    setUserState(data.user);
    setLoading(false);
    return data.user;
  }, []);

  const login = React.useCallback(
    async (input: LoginInput) => {
      const data = await apiFetch<AuthResponse>("/auth/login", {
        method: "POST",
        body: input,
        skipAuthHandling: true,
      });
      return applySession(data);
    },
    [applySession]
  );

  const register = React.useCallback(
    async (input: RegisterInput) => {
      const data = await apiFetch<AuthResponse>("/auth/register", {
        method: "POST",
        body: input,
        skipAuthHandling: true,
      });
      return applySession(data);
    },
    [applySession]
  );

  const googleLogin = React.useCallback(
    async (input: GoogleLoginInput) => {
      const data = await apiFetch<AuthResponse>("/auth/google", {
        method: "POST",
        body: input,
        skipAuthHandling: true,
      });
      return applySession(data);
    },
    [applySession]
  );

  const logout = React.useCallback(
    (options?: { silent?: boolean }) => {
      authLockRef.current = false;
      clearSessionState();
      if (!options?.silent) {
        toast.success("You have been signed out.");
      }
      router.push("/");
    },
    [clearSessionState, router]
  );

  const refreshUser = React.useCallback(async (): Promise<AuthUser | null> => {
    const activeToken = tokenRef.current ?? getStoredToken() ?? getCookieToken();
    if (!activeToken) {
      setUserState(null);
      setTokenState(null);
      return null;
    }
    try {
      const data = await apiFetch<MeResponse>("/auth/me", { skipAuthHandling: true });
      if (data.user.isSuspended) {
        expireSuspended({ redirect: true, callbackUrl: currentLocationCallback() });
        return null;
      }
      persistSession(activeToken, data.user);
      tokenRef.current = activeToken;
      setTokenState(activeToken);
      setUserState(data.user);
      return data.user;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        expireUnauthorized({ redirect: true, callbackUrl: currentLocationCallback() });
        return null;
      }
      if (error instanceof ApiError && error.status === 403) {
        if (/suspend/i.test(error.message)) {
          expireSuspended({ redirect: true, callbackUrl: currentLocationCallback() });
        } else {
          toast.error(error.message);
        }
        return null;
      }
      if (!(error instanceof ApiError && error.handled)) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Couldn't refresh your profile. Please try again."
        );
      }
      return null;
    }
  }, [expireSuspended, expireUnauthorized]);

  const setUser = React.useCallback((next: SetUserInput) => {
    setUserState((previous) => {
      const resolved = typeof next === "function" ? next(previous) : next;
      if (resolved && tokenRef.current) {
        updateCachedUser(resolved);
      }
      return resolved;
    });
  }, []);

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      login,
      register,
      googleLogin,
      logout,
      refreshUser,
      setUser,
    }),
    [user, token, loading, login, register, googleLogin, logout, refreshUser, setUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>.");
  }
  return context;
}
