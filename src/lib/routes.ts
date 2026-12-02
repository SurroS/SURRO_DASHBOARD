import { AdminRole } from "./permissions";

export const ROLE_ROUTES: Record<AdminRole, string[]> = {
  support_admin: [
    "/dashboard",
    "/user-management",
    "/user-management/approvals",
    "/user-management/flagged-accounts",
    "/resources",
    "/tickets",
    "/notifications",
  ],
  finance_admin: [
    "/dashboard",
    "/user-management",
    "/subscriptions",
    "/resources",
    "/user-management/flagged-accounts",
    "/tickets",
    "/notifications",
  ],
  security_admin: [
    "/dashboard",
    "/user-management",
    "/subscriptions",
    "/resources",
    "/user-management/flagged-accounts",
    "/employee-management",
    "/employee-management/registration",
    "/employee-management/log-history",
    "/tickets",
    "/notifications",
    "/settings",
  ],
  marketing_admin: [
    "/dashboard",
    "/marketer",
    "/resources",
    "/tickets",
    "/notifications",
    "/settings",
  ],
  general_admin: [
    "/dashboard",
    "/user-management",
    "/user-management/approvals",
    "/user-management/suspensions",
    "/employee-management",
    "/employee-management/registration",
    "/employee-management/log-history",
    "/subscriptions",
    "/resources",
    "/referrals",
    "/tickets",
    "/analytics",
    "/audit-logs",
    "/notifications",
    "/settings",
  ],
  super_admin: ["*"], // All routes
  compliance_admin: [
    "/dashboard",
    "/user-management",
    "/user-management/approvals",
    "/resources",
    "/notifications",
  ],
  investor_admin: ["/dashboard", "/analytics", "/notifications"],
};

/**
 * Check if a user role has access to a specific route.
 *
 * F20: exact-match policy. A parent entry (e.g. "/user-management") does NOT
 * grant its children (e.g. "/user-management/suspensions") — every sensitive
 * child must be listed explicitly in ROLE_ROUTES, otherwise direct links to
 * forbidden children would succeed. Unknown roles are denied.
 */
export function hasRouteAccess(
  userRole: AdminRole | null | undefined,
  route: string
): boolean {
  if (!userRole) return false;

  const allowedRoutes = ROLE_ROUTES[userRole];
  if (!allowedRoutes) return false;

  // Super admin has access to all routes
  if (allowedRoutes.includes("*")) return true;

  const normalized =
    route.length > 1 && route.endsWith("/") ? route.slice(0, -1) : route;

  // Global search is available to every authenticated admin. It only
  // surfaces modules the role can actually open.
  if (normalized === "/search") return true;

  // User detail pages are read-only extensions of the user-management
  // list. Do not let this open the explicit child pages (approvals,
  // suspensions, flagged accounts) for roles that lack them.
  if (
    allowedRoutes.includes("/user-management") &&
    /^\/user-management\/(?!approvals$|suspensions$|flagged-accounts$)[^/]+$/.test(
      normalized
    )
  ) {
    return true;
  }

  return allowedRoutes.includes(normalized);
}

/**
 * Get all accessible routes for a user role
 */
export function getAccessibleRoutes(userRole: AdminRole | null | undefined): string[] {
  if (!userRole) return [];
  const allowedRoutes = ROLE_ROUTES[userRole];
  if (!allowedRoutes) return [];

  // Super admin has access to all routes
  if (allowedRoutes.includes("*")) return ["*"];

  return allowedRoutes;
}