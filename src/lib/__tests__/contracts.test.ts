// F23: API-contract tests for the fixed wire mismatches (F01/F02/F04–F08).
// These encode the server shapes from ADMIN_DATA_TODO so regressions fail
// here instead of silently emptying screens.
import { describe, it, expect } from "vitest";
import { normalizePaginatedResponse } from "@/lib/api/admin";
import {
  isBulkResult,
  getNotificationMessage,
  isNotificationRead,
  type Notification,
} from "@/lib/api/notifications";
import { hasRouteAccess } from "@/lib/routes";
import {
  mapApiUserToUser,
  getAuthErrorMessage,
} from "@/lib/auth";
import { toValidAdminRole } from "@/lib/permissions";
import { UserRole, type User as ApiUser } from "@/lib/api/types";

function apiUser(overrides: Partial<ApiUser> = {}): ApiUser {
  return {
    id: "u-1",
    email: "admin@surro.com",
    role: UserRole.ADMIN,
    adminRole: "super_admin",
    isVerified: true,
    isApproved: true,
    kycStatus: "APPROVED",
    referralCode: "REF1",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  } as ApiUser;
}

function axiosError(message: unknown) {
  return {
    isAxiosError: true,
    response: { data: { message } },
  };
}

describe("GET /admin/users envelope (F04)", () => {
  it("normalizes top-level server totals", () => {
    const out = normalizePaginatedResponse({
      data: [{ id: "a" }],
      total: 42,
      page: 2,
      limit: 10,
      totalPages: 5,
    } as never);
    expect(out.data).toHaveLength(1);
    expect(out.meta.total).toBe(42);
    expect(out.meta.page).toBe(2);
    expect(out.meta.totalPages).toBe(5);
  });

  it("accepts the legacy meta shape", () => {
    const out = normalizePaginatedResponse({
      data: [{ id: "a" }],
      meta: { total: 7, page: 1, limit: 20, totalPages: 1 },
    } as never);
    expect(out.meta.total).toBe(7);
  });

  it("falls back to the users array when data is missing", () => {
    const out = normalizePaginatedResponse({
      users: [{ id: "a" }, { id: "b" }],
      total: 2,
      page: 1,
      limit: 20,
      totalPages: 1,
    } as never);
    expect(out.data).toHaveLength(2);
  });
});

describe("admin identity mapping (F01)", () => {
  it("maps platform ADMIN + adminRole to the real sub-role", () => {
    const user = mapApiUserToUser(apiUser({ adminRole: "finance_admin" }));
    expect(user.role).toBe("finance_admin");
    expect(user.permissions.length).toBeGreaterThan(0);
  });

  it("defaults bare ADMIN to general_admin", () => {
    const user = mapApiUserToUser(apiUser({ adminRole: null }));
    expect(user.role).toBe("general_admin");
  });

  it("rejects non-admin platform roles instead of granting access", () => {
    expect(() =>
      mapApiUserToUser(
        apiUser({ role: UserRole.SURROGATE, adminRole: null })
      )
    ).toThrow();
    expect(() =>
      mapApiUserToUser(apiUser({ role: "NOPE" as never, adminRole: null }))
    ).toThrow();
  });

  it("validates sub-roles strictly", () => {
    expect(toValidAdminRole("super_admin")).toBe("super_admin");
    expect(toValidAdminRole("SURROGATE")).toBeNull();
    expect(toValidAdminRole("general_admin ")).toBeNull();
    expect(toValidAdminRole(undefined)).toBeNull();
  });
});

describe("auth error messages", () => {
  it("extracts string and array server messages", () => {
    expect(getAuthErrorMessage(axiosError("Email taken"), "fb")).toBe(
      "Email taken"
    );
    expect(
      getAuthErrorMessage(axiosError(["a", "b"]), "fb")
    ).toBe("a, b");
  });

  it("falls back for unknown shapes", () => {
    expect(getAuthErrorMessage(new Error("boom"), "fb")).toBe("boom");
    expect(getAuthErrorMessage(undefined, "fb")).toBe("fb");
  });
});

describe("notification contract (F06/F07)", () => {
  const n = (overrides: Partial<Notification>): Notification =>
    ({
      id: "n-1",
      title: "Hello",
      message: "World",
      isRead: false,
      userId: "u-1",
      createdAt: "2026-01-01T00:00:00.000Z",
      ...overrides,
    }) as Notification;

  it("reads message/isRead and tolerates legacy body/read", () => {
    expect(getNotificationMessage(n({}))).toBe("World");
    expect(isNotificationRead(n({}))).toBe(false);
    expect(
      getNotificationMessage(n({ message: "", body: "legacy" }))
    ).toBe("legacy");
    expect(isNotificationRead(n({ isRead: true }))).toBe(true);
  });

  it("never returns undefined for search", () => {
    expect(typeof getNotificationMessage(n({ message: "" }))).toBe("string");
  });

  it("distinguishes personal sends from bulk {created} results", () => {
    expect(isBulkResult({ created: 12 })).toBe(true);
    expect(isBulkResult(n({}))).toBe(false);
  });
});

describe("route policy (F20)", () => {
  it("grants only explicitly listed routes", () => {
    expect(hasRouteAccess("finance_admin", "/subscriptions")).toBe(true);
    expect(
      hasRouteAccess("finance_admin", "/user-management/approvals")
    ).toBe(false);
  });

  it("does not let a parent entry open sensitive children", () => {
    expect(hasRouteAccess("general_admin", "/user-management")).toBe(true);
    // Not listed for general_admin -> denied even though the parent is.
    expect(hasRouteAccess("general_admin", "/user-management/flagged-accounts")).toBe(
      false
    );
  });

  it("gives super_admin everything and unknown roles nothing", () => {
    expect(hasRouteAccess("super_admin", "/anything/at/all")).toBe(true);
    expect(hasRouteAccess(null, "/dashboard")).toBe(false);
    expect(
      hasRouteAccess("nope" as never, "/dashboard")
    ).toBe(false);
  });

  it("limits resources management to roles that can manage them", () => {
    expect(hasRouteAccess("general_admin", "/resources")).toBe(true);
    expect(hasRouteAccess("security_admin", "/resources")).toBe(true);
    expect(hasRouteAccess("finance_admin", "/resources")).toBe(true);
    expect(hasRouteAccess("compliance_admin", "/resources")).toBe(true);
    // Marketing can see resources but is not in ROLE_ROUTES for management.
    expect(hasRouteAccess("marketing_admin", "/resources")).toBe(true);
    expect(hasRouteAccess("investor_admin", "/resources")).toBe(false);
  });
});
