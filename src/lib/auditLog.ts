import { auditService } from "./api/audit";
import type { AuditLogFilters } from "./api/audit";

// Server is the source of truth for audit history (GET /admin/audit-logs).
// The localStorage implementation below is deprecated: two admin browsers
// must see the same persisted history, and server-generated mutation
// events must not be duplicated by client-side logging. `logAuditEvent`
// is a fire-and-forget POST for explicit UI actions only — do NOT call it
// from approve/reject/suspend/flag/delete (the server audit interceptor
// already records those mutations).

export interface AuditEvent {
  id: string;
  action: string;
  userId: string;
  adminId: string;
  adminEmail: string;
  timestamp: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuditFilters {
  startDate?: string;
  endDate?: string;
  adminId?: string;
  action?: string;
  userId?: string;
}

/**
 * Fire-and-forget server audit write. Never throws; never writes to
 * localStorage. Resolves true when the server persisted the event.
 */
export async function logAuditEvent(
  action: string,
  userId: string,
  _adminId: string,
  _adminEmail: string,
  details: Record<string, unknown> = {},
  _ipAddress?: string,
  _userAgent?: string
): Promise<boolean> {
  try {
    await auditService.createAuditLog({ action, userId, details });
    return true;
  } catch (error) {
    console.error("Failed to log audit event:", error);
    return false;
  }
}

/** Server-backed read. Replaces localStorage `getAuditLogs`. */
export async function fetchAuditLogs(filters?: AuditFilters) {
  return auditService.getAuditLogs(filters);
}

/** Server-backed stats. Replaces localStorage `getAuditStats`. */
export async function fetchAuditStats() {
  return auditService.getAuditStats();
}

/**
 * @deprecated — localStorage is not shared between browsers and is lost
 * on refresh. Use `fetchAuditLogs` (GET /admin/audit-logs) instead.
 */
export function getAuditLogs(): AuditEvent[] {
  if (typeof window === "undefined") return [];
  try {
    console.warn(
      "getAuditLogs (localStorage) is deprecated — use fetchAuditLogs instead."
    );
    const logsJson = localStorage.getItem("surro_audit_logs");
    if (!logsJson) return [];
    const logs: AuditEvent[] = JSON.parse(logsJson);
    return logs;
  } catch (error) {
    console.error("Failed to retrieve audit logs:", error);
    return [];
  }
}

/**
 * @deprecated — localStorage is not shared between browsers.
 * Use `fetchAuditLogs({ userId })` instead.
 */
export function getUserAuditLogs(_userId?: string): AuditEvent[] {
  return getAuditLogs();
}

/**
 * @deprecated — localStorage is not shared between browsers.
 * Use `fetchAuditLogs({ adminId })` instead.
 */
export function getAdminAuditLogs(_adminId?: string): AuditEvent[] {
  return getAuditLogs();
}

/**
 * @deprecated — no-op kept for backwards compatibility.
 */
export function clearAuditLogs(): void {
  try {
    localStorage.removeItem("surro_audit_logs");
  } catch {
    // ignore
  }
}

/**
 * @deprecated — localStorage stats are not authoritative.
 * Use `fetchAuditStats` instead.
 */
export function getAuditStats(days: number = 30): {
  totalEvents: number;
  eventsByAction: Record<string, number>;
  eventsByAdmin: Record<string, number>;
  recentEvents: AuditEvent[];
} {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);

  const recentLogs = getAuditLogs().filter(
    (log) => log.timestamp >= cutoffDate.toISOString()
  );

  const eventsByAction: Record<string, number> = {};
  const eventsByAdmin: Record<string, number> = {};

  recentLogs.forEach((log) => {
    eventsByAction[log.action] = (eventsByAction[log.action] || 0) + 1;
    eventsByAdmin[log.adminEmail] = (eventsByAdmin[log.adminEmail] || 0) + 1;
  });

  return {
    totalEvents: recentLogs.length,
    eventsByAction,
    eventsByAdmin,
    recentEvents: recentLogs.slice(0, 10),
  };
}
