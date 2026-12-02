"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  FunctionComponent,
} from "react";
import {
  hasPermission as checkPermission,
  getRolePermissions,
  toValidAdminRole,
  AdminRole,
  Permission,
} from "./permissions";
import { authService } from "./api/auth";
import { clearAuthStorage, getAuthToken } from "./api/client";
import type { User as ApiUser } from "./api/types";
import axios from "axios";

interface User {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  permissions: string[];
}

interface AuthContextType {
  user: User | null;
  login: (
    email: string,
    password: string,
    rememberMe?: boolean
  ) => Promise<boolean>;
  adminLogin: (
    email: string,
    password: string,
    rememberMe?: boolean
  ) => Promise<boolean>;
  adminRegister: (
    email: string,
    password: string,
    inviteCode?: string
  ) => Promise<boolean>;
  logout: () => void;
  refreshSession: () => Promise<boolean>;
  isLoading: boolean;
  getUserRole: () => AdminRole | null;
  hasPermission: (permission: string) => boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

function getDisplayName(apiUser: ApiUser): string {
  const savedName =
    typeof apiUser.name === "string" ? apiUser.name.trim() : "";
  if (savedName) return savedName;
  if (apiUser.surrogateProfile?.firstName) {
    return `${apiUser.surrogateProfile.firstName} ${
      apiUser.surrogateProfile.lastName || ""
    }`.trim();
  }
  if (apiUser.intendedParentProfile?.fullName) {
    return apiUser.intendedParentProfile.fullName;
  }
  if (apiUser.agentProfile?.fullName) {
    return apiUser.agentProfile.fullName;
  }
  const email = apiUser.email || "unknown@surro.com";
  return email.split("@")[0];
}

/**
 * Map a platform API user to a dashboard admin identity.
 *
 * Server contract: platform `role: "ADMIN"` plus
 * `adminRole: "super_admin" | "general_admin" | ...` (null for non-admins).
 * Also accepts a legacy shape where `role` itself is already an admin
 * sub-role. Non-admin platform roles (SURROGATE, INTENDED_PARENT, AGENT,
 * CLINIC) and unknown roles are rejected with an error instead of
 * falling back to a default role.
 *
 * F0.1: unblocks RBAC — permissions come from `getRolePermissions(role)`.
 */
export function mapApiUserToUser(apiUser: ApiUser): User {
  const rawRole = (apiUser as { role?: unknown }).role;
  const rawAdminRole = (apiUser as { adminRole?: unknown }).adminRole;

  // Preferred: explicit admin sub-role from the server.
  let adminRole = toValidAdminRole(rawAdminRole);

  // Legacy compat: some responses put the sub-role directly in `role`.
  if (!adminRole) {
    adminRole = toValidAdminRole(rawRole);
  }

  // Server default: ADMIN platform users without a sub-role are general admins.
  if (!adminRole && rawRole === "ADMIN") {
    adminRole = "general_admin";
  }

  if (!adminRole) {
    throw new Error(
      `Non-admin or unknown role "${String(
        rawAdminRole ?? rawRole
      )}" cannot access the admin dashboard`
    );
  }

  const email = apiUser.email || "unknown@surro.com";
  return {
    id: apiUser.id,
    email,
    name: getDisplayName(apiUser),
    role: adminRole,
    permissions: getRolePermissions(adminRole),
  };
}

/**
 * Extract a human-readable message from an auth API failure.
 * The platform returns `{ message: string | string[] }` (NestJS style),
 * so handle both shapes plus plain Errors and network failures.
 */
export function getAuthErrorMessage(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { message?: string | string[]; error?: string }
      | undefined;
    const raw = data?.message;
    if (Array.isArray(raw) && raw.length > 0) return raw.join(", ");
    if (typeof raw === "string" && raw.trim()) return raw;
    if (typeof data?.error === "string" && data.error.trim())
      return data.error;
    if (err.code === "ECONNABORTED")
      return "Request timed out. Please check your connection and try again.";
    if (!err.response)
      return "Cannot reach the server. Please check your connection and try again.";
  }
  if (err instanceof Error && err.message.trim()) return err.message;
  if (typeof err === "string" && err.trim()) return err;
  return fallback;
}

function readStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  const raw =
    localStorage.getItem("userData") ?? sessionStorage.getItem("userData");
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as User;
    // Validate the cached role — never trust a tampered role.
    if (!parsed || !toValidAdminRole(parsed.role)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeAuthStorage(
  token: string,
  userData: User,
  rememberMe: boolean
) {
  if (typeof window === "undefined") return;
  // Clear both stores first so a persistence-mode switch cannot leave
  // a stale session behind.
  localStorage.removeItem("authToken");
  localStorage.removeItem("userData");
  sessionStorage.removeItem("authToken");
  sessionStorage.removeItem("userData");
  const store = rememberMe ? localStorage : sessionStorage;
  store.setItem("authToken", token);
  store.setItem("userData", JSON.stringify(userData));
}

function persistRefreshedUser(userData: User) {
  if (typeof window === "undefined") return;
  // Keep the original persistence mode (local vs session).
  const useLocal = localStorage.getItem("authToken") !== null;
  const store = useLocal ? localStorage : sessionStorage;
  store.setItem("userData", JSON.stringify(userData));
}

export const AuthProvider: FunctionComponent<{ children: ReactNode }> = ({
  children,
}): React.JSX.Element => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = async (): Promise<boolean> => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      return false;
    }
    try {
      const apiUser = await authService.getMe();
      const userData = mapApiUserToUser(apiUser);
      persistRefreshedUser(userData);
      setUser(userData);
      return true;
    } catch {
      clearAuthStorage();
      setUser(null);
      return false;
    }
  };

  useEffect(() => {
    let cancelled = false;
    const hydrate = async () => {
      const token = getAuthToken();
      if (!token) {
        clearAuthStorage();
        if (!cancelled) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }
      // Optimistic cached render, then server validation reconciles
      // role changes and drops stale/deleted sessions.
      const cached = readStoredUser();
      if (cached && !cancelled) setUser(cached);
      try {
        const apiUser = await authService.getMe();
        if (cancelled) return;
        const userData = mapApiUserToUser(apiUser);
        persistRefreshedUser(userData);
        setUser(userData);
      } catch {
        if (cancelled) return;
        clearAuthStorage();
        setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistLogin = async (
    fn: () => Promise<{ accessToken: string; user: ApiUser }>,
    rememberMe: boolean
  ): Promise<boolean> => {
    try {
      const response = await fn();
      // Throws for non-admin platform roles — never store those sessions.
      const userData = mapApiUserToUser(response.user);
      writeAuthStorage(response.accessToken, userData, rememberMe);
      setUser(userData);
      return true;
    } catch (err) {
      // Surface the server's reason (e.g. email taken, invalid credentials)
      // instead of silently returning false so callers can show feedback.
      throw new Error(getAuthErrorMessage(err, "Authentication failed"));
    }
  };

  const login = async (
    email: string,
    password: string,
    rememberMe = true
  ): Promise<boolean> => {
    // Dashboard is admin-only: use the admin login flow so the server
    // enforces `role === "ADMIN"` (F01). Non-admins are rejected.
    return persistLogin(
      () => authService.adminLogin({ email, password }),
      rememberMe
    );
  };

  const adminLogin = async (
    email: string,
    password: string,
    rememberMe = true
  ): Promise<boolean> => {
    return persistLogin(
      () => authService.adminLogin({ email, password }),
      rememberMe
    );
  };

  const adminRegister = async (
    email: string,
    password: string,
    inviteCode?: string
  ): Promise<boolean> => {
    return persistLogin(
      () =>
        authService.adminRegister(
          inviteCode ? { email, password, inviteCode } : { email, password }
        ),
      true
    );
  };

  const getUserRole = (): AdminRole | null => {
    return user?.role || null;
  };

  const hasPermission = (permission: string) => {
    if (!user) return false;
    return checkPermission(user.role, permission as Permission);
  };

  const logout = () => {
    // Backend has no POST /auth/logout — clear local session only.
    clearAuthStorage();
    setUser(null);
  };

  return React.createElement(
    AuthContext.Provider,
    {
      value: {
        user,
        login,
        adminLogin,
        adminRegister,
        logout,
        refreshSession,
        isLoading,
        getUserRole,
        hasPermission,
      },
    },
    children
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
