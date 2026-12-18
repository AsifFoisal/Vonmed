"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  apiFetch,
  clearSessionTokens,
  getStoredToken,
  persistSessionTokens,
  registerUnauthorizedHandler,
} from "@/lib/api";
import { VonmedLogo } from "@/components/brand/vonmed-logo";
import { Skeleton } from "@/components/ui/skeleton";
import type { AuthUser, Role } from "@/types/vonmed";

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: "user" | "operator";
  image?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (data: RegisterInput) => Promise<AuthUser>;
  googleLogin: (credential: string, role?: Role) => Promise<AuthUser>;
  logout: (options?: { silent?: boolean }) => void;
  refreshUser: () => Promise<AuthUser | null>;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PROTECTED_PREFIXES = ["/dashboard", "/profile", "/checkout"];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const isProtectedPath = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  const handleForcedLogout = useCallback(
    (reason: "expired" | "suspended") => {
      clearSessionTokens();
      setToken(null);
      setUser(null);
      queryClient.clear();
      if (reason === "expired") {
        toast.error("Your session expired. Please sign in again.");
      }
      const callbackUrl = encodeURIComponent(pathname || "/");
      router.replace(`/login?callbackUrl=${callbackUrl}`);
    },
    [pathname, queryClient, router]
  );

  useEffect(() => {
    registerUnauthorizedHandler(handleForcedLogout);
    return () => registerUnauthorizedHandler(null);
  }, [handleForcedLogout]);

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    const storedToken = getStoredToken();
    if (!storedToken) {
      await Promise.resolve();
      setToken(null);
      setUser(null);
      setLoading(false);
      return null;
    }

    try {
      const data = await apiFetch<{ user: AuthUser }>("/auth/me", {
        skipAuthRedirect: true,
      });
      if (data.user.isSuspended) {
        clearSessionTokens();
        setToken(null);
        setUser(null);
        toast.error("Your account has been suspended. Please contact Vonmed support.");
        return null;
      }
      setToken(storedToken);
      setUser(data.user);
      persistSessionTokens(storedToken, JSON.stringify(data.user));
      return data.user;
    } catch {
      clearSessionTokens();
      setToken(null);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) {
        void refreshUser();
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [refreshUser]);

  const applyAuthSession = useCallback(
    (newToken: string, newUser: AuthUser) => {
      persistSessionTokens(newToken, JSON.stringify(newUser));
      setToken(newToken);
      setUser(newUser);
    },
    []
  );

  const login = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const data = await apiFetch<{ token: string; user: AuthUser }>(
        "/auth/login",
        {
          method: "POST",
          body: { email, password },
          skipAuthRedirect: true,
        }
      );
      applyAuthSession(data.token, data.user);
      return data.user;
    },
    [applyAuthSession]
  );

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthUser> => {
      const data = await apiFetch<{ token: string; user: AuthUser }>(
        "/auth/register",
        {
          method: "POST",
          body: input,
          skipAuthRedirect: true,
        }
      );
      applyAuthSession(data.token, data.user);
      return data.user;
    },
    [applyAuthSession]
  );

  const googleLogin = useCallback(
    async (credential: string, role?: Role): Promise<AuthUser> => {
      const data = await apiFetch<{ token: string; user: AuthUser }>(
        "/auth/google",
        {
          method: "POST",
          body: { credential, ...(role === "operator" || role === "user" ? { role } : {}) },
          skipAuthRedirect: true,
        }
      );
      applyAuthSession(data.token, data.user);
      return data.user;
    },
    [applyAuthSession]
  );

  const logout = useCallback(
    (options?: { silent?: boolean }) => {
      clearSessionTokens();
      setToken(null);
      setUser(null);
      queryClient.clear();
      if (!options?.silent) {
        toast.success("You have been signed out.");
      }
      router.push("/");
    },
    [queryClient, router]
  );

  const value = useMemo<AuthContextValue>(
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
    [user, token, loading, login, register, googleLogin, logout, refreshUser]
  );

  if (loading && isProtectedPath) {
    return (
      <AuthContext.Provider value={value}>
        <div className="min-h-screen bg-background px-6 py-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <VonmedLogo href="" />
              <Skeleton className="h-9 w-36 rounded-full" />
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              <Skeleton className="h-32 rounded-2xl" />
              <Skeleton className="h-32 rounded-2xl" />
              <Skeleton className="h-32 rounded-2xl" />
            </div>
            <Skeleton className="h-72 rounded-2xl" />
          </div>
        </div>
      </AuthContext.Provider>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
