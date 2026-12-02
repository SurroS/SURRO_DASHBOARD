"use client";

import { useState, useEffect } from "react";
import { adminService, analyticsService, userService } from "@/lib/api";
import type { User } from "@/lib/api/types";

interface UseAdminUsersOptions {
  page?: number;
  limit?: number;
  role?: string;
  isApproved?: boolean;
  isVerified?: boolean;
  search?: string;
}

interface UseAdminUsersReturn {
  users: User[];
  total: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
  refetch: () => void;
  setPage: (page: number) => void;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "response" in err) {
    const message = (err as { response?: { data?: { message?: unknown } } })
      .response?.data?.message;
    if (typeof message === "string") return message;
    if (Array.isArray(message)) return message.join(", ");
  }
  return fallback;
}

export function useAdminUsers(options: UseAdminUsersOptions = {}): UseAdminUsersReturn {
  const { page = 1, limit = 20, role, isApproved, isVerified, search } = options;
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(page);
  const [refreshKey, setRefreshKey] = useState(0);

  // Keep internal page in sync when the caller controls `page`
  // (e.g. tab switches reset to 1), and reset on filter changes.
  useEffect(() => {
    setCurrentPage(page);
  }, [page, role, isApproved, isVerified, limit, search]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        // F1.1/F1.2: always query GET /admin/users server-side with
        // role/isApproved/isVerified/page/limit. Never use
        // userService.getByRole or client-side filtering — the server
        // is the source of truth for totals.
        const response = await adminService.getUsers({
          page: currentPage,
          limit,
          ...(role ? { role } : {}),
          ...(isApproved !== undefined ? { isApproved } : {}),
          ...(isVerified !== undefined ? { isVerified } : {}),
          ...(search?.trim() ? { search: search.trim() } : {}),
        });
        if (cancelled) return;
        // Defence in depth: admin accounts are staff identities, not platform
        // users, even if an older server still returns them.
        const platformUsers = response.data.filter(
          (user) => user.role !== "ADMIN"
        );
        setUsers(platformUsers);
        setTotal(response.meta?.total ?? platformUsers.length);
        setTotalPages(response.meta?.totalPages ?? 1);
      } catch (err: unknown) {
        if (cancelled) return;
        setError(getErrorMessage(err, "Failed to fetch users"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [currentPage, limit, role, isApproved, isVerified, search, refreshKey]);

  return {
    users,
    total,
    totalPages,
    loading,
    error,
    refetch: () => setRefreshKey((k) => k + 1),
    setPage: setCurrentPage,
  };
}

interface UseUserActionsReturn {
  approveUser: (id: string) => Promise<boolean>;
  rejectUser: (id: string) => Promise<boolean>;
  verifyUser: (id: string) => Promise<boolean>;
  deleteUser: (id: string) => Promise<boolean>;
  bulkDeleteUsers: (ids: string[]) => Promise<boolean>;
  loading: boolean;
  error: string | null;
}

export function useUserActions(): UseUserActionsReturn {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const approveUser = async (id: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await adminService.approveUser(id);
      return true;
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to approve user"));
      return false;
    } finally {
      setLoading(false);
    }
  };

  const rejectUser = async (id: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await adminService.rejectUser(id);
      return true;
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to reject user"));
      return false;
    } finally {
      setLoading(false);
    }
  };

  const verifyUser = async (id: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await adminService.verifyUser(id);
      return true;
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to verify user"));
      return false;
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (id: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await userService.deleteById(id);
      return true;
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to delete user"));
      return false;
    } finally {
      setLoading(false);
    }
  };

  const bulkDeleteUsers = async (ids: string[]): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      await userService.deleteByIds(ids);
      return true;
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to delete users"));
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    approveUser,
    rejectUser,
    verifyUser,
    deleteUser,
    bulkDeleteUsers,
    loading,
    error,
  };
}

interface DashboardStats {
  totalUsers: number;
  surrogateCount: number;
  intendedParentCount: number;
  agentCount: number;
  pendingApprovals: number;
  totalRevenue?: number;
  openTickets?: number;
  loading: boolean;
  error: string | null;
}

export function useDashboardStats(): DashboardStats {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    surrogateCount: 0,
    intendedParentCount: 0,
    agentCount: 0,
    pendingApprovals: 0,
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;
    const fetchRoleCounts = async () => {
      // Fallback: per-role totals via GET /admin/users (limit:1 keeps
      // payloads small; totals come from the server envelope).
      const [allUsers, surrogates, intendedParents, agents, pending] =
        await Promise.all([
          adminService.getUsers({ limit: 1 }),
          adminService.getUsers({ role: "SURROGATE", limit: 1 }),
          adminService.getUsers({ role: "INTENDED_PARENT", limit: 1 }),
          adminService.getUsers({ role: "AGENT", limit: 1 }),
          adminService.getUsers({ isApproved: false, limit: 1 }),
        ]);
      return {
        totalUsers: allUsers.meta?.total || 0,
        surrogateCount: surrogates.meta?.total || 0,
        intendedParentCount: intendedParents.meta?.total || 0,
        agentCount: agents.meta?.total || 0,
        pendingApprovals: pending.meta?.total || 0,
      };
    };
    const fetchStats = async () => {
      try {
        // F1.3: prefer GET /admin/analytics/overview (single request with
        // revenue + health); fall back to per-role counts if unavailable.
        try {
          const overview = await analyticsService.getOverview();
          if (cancelled) return;
          const roleCounts = await fetchRoleCounts();
          if (cancelled) return;
          setStats({
            ...roleCounts,
            totalUsers: overview.totalUsers ?? roleCounts.totalUsers,
            pendingApprovals:
              overview.pendingApprovals ?? roleCounts.pendingApprovals,
            totalRevenue: overview.totalRevenue,
            openTickets: overview.openTickets,
            loading: false,
            error: null,
          });
          return;
        } catch {
          // Overview unavailable — fall through to role counts.
        }
        const roleCounts = await fetchRoleCounts();
        if (cancelled) return;
        setStats({
          ...roleCounts,
          loading: false,
          error: null,
        });
      } catch (err: unknown) {
        if (cancelled) return;
        setStats((prev) => ({
          ...prev,
          loading: false,
          error: getErrorMessage(err, "Failed to fetch stats"),
        }));
      }
    };

    fetchStats();
    return () => {
      cancelled = true;
    };
  }, []);

  return stats;
}
