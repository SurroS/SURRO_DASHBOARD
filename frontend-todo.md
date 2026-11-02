# Frontend TODO — Wiring Needed to Complete the Dashboard

> Base URL: `https://surroserver-production.up.railway.app/api/v1`
> HTTP client: `src/lib/api/client.ts:4` (`axios`, `Bearer ${localStorage.authToken}`, 401 → `/login`)
> Last audited: 2026-09-24 via full `src/app/**/page.tsx` + `src/components/dashboards/*` + `src/lib/api/*` + `src/hooks/*` + `src/utils/mockData.ts` scan.

## 0. EXECUTIVE SUMMARY

| Metric | Count |
|--------|-------|
| Pages under `src/app` | 30 |
| Fully wired pages | 2 (`notifications`, `approvals` partial) |
| Partially wired | 3 (`user-management`, `subscriptions`, `dashboard→GeneralAdmin` header) |
| Mock / hardcoded / no backend call | 17 |
| Placeholder `"Coming soon"` | 5 (`hr`, `agent`, `marketer`, `profile`, `HRMSDashboard` fallback) |
| Dashboards (8 roles) | 1 partially wired, 7 completely mock |
| API service modules | 7 (`auth` wired, `admin` 60% wired, `notifications` 70% wired, `user` split, `kyc` 0% used) |
| **Total frontend wiring tasks** | **~36 tasks + 7 tech-debt items** |

**Single biggest blocker:** `src/lib/auth.ts:40` `mapApiUserToUser()` hardcodes `role:"general_admin"` + `permissions:[]` → entire `src/lib/permissions.ts` RBAC (8 roles, 35 permissions, `src/lib/routes.ts` route guards) is dead code. Every admin lands on the same dashboard regardless of real role.

---

## 1. CURRENTLY WIRED — WHAT ALREADY WORKS (do not regress)

| Service (file) | Method | Endpoint | Called From | Status |
|----------------|--------|----------|-------------|--------|
| `authService` `src/lib/api/auth.ts:5` | POST | `/auth/register` | `signup/page.tsx` via `auth.ts:adminRegister` | ✅ |
| `authService:8` | POST | `/auth/verify-otp` | `forgot-password/verify` | ✅ |
| `authService:11` | POST | `/auth/login` | `login/page.tsx` via `auth.ts:login` | ✅ |
| `authService:14` | POST | `/auth/resend-otp` | `forgot-password/verify` | ✅ |
| `authService:17` | POST | `/auth/forgot-password` | `forgot-password/page.tsx` | ✅ |
| `authService:20` | POST | `/auth/reset-password` | `forgot-password/reset` | ✅ |
| `authService:26` | POST | `/auth/admin/register` | `signup/page.tsx` | ✅ |
| `authService:29` | POST | `/auth/admin/login` | `login/page.tsx` via `auth.ts:adminLogin` | ✅ |
| `adminService` `src/lib/api/admin.ts:5` | GET | `/admin/users?page,limit,isApproved,role` | `useAdminUsers` (user-management, approvals, GeneralAdminDashboard stats) + `useDashboardStats` | ✅ PARTIAL — pagination broken for `role` branch |
| `adminService:11` | PATCH | `/admin/users/:id/approve` | `useUserActions.approveUser` → user-management + approvals | ✅ |
| `adminService:14` | PATCH | `/admin/users/:id/reject` | `useUserActions.rejectUser` | ✅ |
| `adminService:26` | GET | `/admin/subscription-plans` | `subscriptions/page.tsx:121` overview tab | ✅ |
| `userService` `src/lib/api/user.ts:11` | DELETE | `/users/delete/id/:id` | `useUserActions.deleteUser` | ✅ but should be `adminService` |
| `notificationService` `src/lib/api/notifications.ts:27` | GET | `/notifications` | `notifications/page.tsx:54` | ✅ BEST wired |
| `notificationService:33` | POST | `/notifications` | `notifications/page.tsx:75` | ✅ |
| `notificationService:39` | DELETE | `/notifications/:id` | `notifications/page.tsx:97` | ✅ |

**Dead/unused but defined (wire or delete):** `authService:23` `POST /auth/change-password`, `adminService:17` `GET /admin/kyc`, `adminService:20-23` KYC approve/reject, `adminService:39-44` create/update/delete plans, `userService:17` `bulkDeleteUsers`, `notificationService:42-48` preferences/reminders, `kycService:5` `POST /kyc/submit`.

---

## 2. GAPS — PAGE BY PAGE (why wiring is needed)

### A. Auth & Shell (P0 — blocks everything)
- `src/lib/auth.ts:40` hardcodes role → RBAC dead, `src/app/dashboard/page.tsx` always renders GeneralAdmin, `investor_admin` can hit `/user-management`.
- `src/lib/api/types.ts:1` missing `CLINIC` → clinics tab sends `role=""`.
- `src/hooks/useAdminUsers.ts:39` fakes pagination, `src/hooks/useAdminUsers.ts:54` client-side `isApproved` filter miscounts totals.
- Login `Remember me` is UI-only; no `GET /auth/me` on refresh.

### B. Analytics & Reporting (100% mock)
- `src/app/analytics/page.tsx` + `src/components/dashboards/Analytics/*.tsx` import `src/utils/mockData.ts:14` `kpiData[8]` (`Total Users 12,458`) static, `Export to CSV` inert.

### C. User Lifecycle
- `src/app/user-management/page.tsx` — `MoreHorizontal` menu dummy, bulk `selectedIds` not sent, clinics placeholder.
- `src/app/user-management/suspensions/page.tsx` — 4 hardcoded `SUS001` rows, buttons inert.
- `src/app/user-management/flagged-accounts/page.tsx` — hardcoded `FLAG001 High`, buttons inert.

### D. Employee & HR
- `src/app/employee-management/page.tsx` — 6× `Ivan Bernard #0103` hardcoded, metrics `1,300` hardcoded.
- `src/app/employee-management/registration/page.tsx` — `console.log` only.
- `src/app/employee-management/log-history/page.tsx` — duplicate mock, never imports `src/lib/auditLog.ts:getUserAuditLogs`.

### E. Monetization
- `src/app/subscriptions/page.tsx` payment history — 4 hardcoded `₦200,000` rows, pagination `10 of 50` fake.
- `src/components/dashboards/FinanceDashboard.tsx` — `BarChart3` placeholder.

### F. Growth
- `src/app/referrals/page.tsx` — duplicate `Benedict Isa #6548` rows, `visitTrendData[12]` hardcoded, `Filters/Sort By` no-ops.
- `src/app/referrals/create-campaign/page.tsx` — hardcoded `surrocampaign/e8324BSIwe1`.

### G-H. System
- `src/app/audit-logs/page.tsx` — `mockData.auditData` static, never imports `src/lib/auditLog.ts` (which itself is `localStorage`-only).
- `src/app/notifications/page.tsx` — missing `mark as read`, `alert()` not `toast`, preferences panel not wired.
- `src/app/settings/page.tsx` (`HRMSSettings.tsx` + `InvestorSettings.tsx`) — `console.log("Saving settings:")` only.
- `src/app/profile/page.tsx` — `Coming soon`.

### I. Misc
- `src/lib/api/kyc.ts` zero imports; `src/hooks/useUsers.ts` dead `setTimeout` mock.

---

## 3. FRONTEND TODO — WIRES TO BUILD / FIX

### P0 — Auth & Client (do first — unblocks RBAC)

| # | File | Task | Backend dep | Acceptance |
|---|------|------|-------------|------------|
| F0.1 | `src/lib/auth.ts:40` | Fix `mapApiUserToUser` to map `apiUser.role` → `AdminRole` (add mapping table; handle `SURROGATE|INTENDED_PARENT|AGENT` → no dashboard access) + set real `permissions` via `getRolePermissions(role)` (`src/lib/permissions.ts:100`) | B0.2 | Login as `super_admin` lands on SuperAdminDashboard; `investor_admin` cannot hit `/user-management` |
| F0.2 | `src/lib/api/types.ts:1` | Add `CLINIC` to `UserRole`, add `AdminUser` type with `role: AdminRole` distinct from `UserRole` | B9.1 | `user-management` Clinics tab sends `role=CLINIC` not empty string |
| F0.3 | `src/lib/auth.ts:57` | Hydrate on refresh via `GET /auth/me` (or validate JWT) instead of trusting `localStorage.userData` | B0.1 | Refresh on `/dashboard` does not lose role; 401 clears state |
| F0.4 | `src/lib/api/client.ts:4` | Add refresh-token flow (or at least `retry` once on 401 with stored refresh token) + configurable timeout | — | — |
| F0.5 | `src/lib/auth.ts:131` `logout` | Also call `POST /auth/logout` if backend supports it | — | — |

### P1 — Hooks & Data Layer

| # | File | Task | Backend dep | Acceptance |
|---|------|------|-------------|------------|
| F1.1 | `src/hooks/useAdminUsers.ts:39` | When `role` set, call `adminService.getUsers({ role, page, limit, isApproved })` not `userService.getByRole`. Remove fake `PaginatedResponse` wrapper once backend B9.2 ships. | B0.3, B9.2 | Per-role pagination shows correct `total/totalPages` |
| F1.2 | `src/hooks/useAdminUsers.ts:54` | Remove client-side `isApproved` filter; always send `isApproved` as query param to `adminService.getUsers` | B0.3 | `approvals` page `total` equals server count, not filtered page length |
| F1.3 | `src/hooks/useAdminUsers.ts:186` `useDashboardStats` | Replace 5× `getUsers(limit:1)` with `GET /admin/analytics/overview` once B1.1 ships; keep fallback | B1.1 | Header stats show revenue + activeUsers + health, not just role counts |
| F1.4 | `src/lib/api/admin.ts` | Add methods: `suspendUser`, `flagUser`, `getFlags`, `getSuspensions`, `getEmployees`, `createEmployee`, `getReferrals`, `createCampaign`, `getAuditLogs`, `getTransactions`, `getAnalytics*` | all B* | One file, one service per domain |
| F1.5 | `src/lib/api/admin.ts` + `src/lib/api/notifications.ts` | Wire `GET /admin/kyc` to a new `useKycDocuments` hook; add `approveKyc/rejectKyc` to approval UI | — | KYC queue shows real docs |
| F1.6 | Delete `src/hooks/useUsers.ts` | Dead hook (`setTimeout` mock) | — | No imports break |

### P2 — User Management

| # | File | Task | Backend dep | Acceptance |
|---|------|------|-------------|------------|
| F2.1 | `src/app/user-management/page.tsx` | Fix `clinics` tab `apiRole:"CLINIC"` (after F0.2). Wire `MoreHorizontal` menu → Approve/Reject/Suspend/Flag/Delete + `Bulk Actions` → `bulkDeleteUsers` + search input | B4.*, B0.3 | Row menu actually suspends/flags |
| F2.2 | `src/app/user-management/approvals/page.tsx` | Add server-side `?isApproved=false` (F1.2), add search, pagination controls, reject-reason modal, bulk reject | B0.3 | Can approve 20 pending in one click |
| F2.3 | `src/app/user-management/suspensions/page.tsx` | Replace hardcoded `suspensionData` with `GET /admin/suspensions` + `Lift` → `PATCH /admin/suspensions/:id/lift` + `New Suspension` modal → `POST /admin/suspensions` | B4.6-B4.8 | Suspension lifecycle works |
| F2.4 | `src/app/user-management/flagged-accounts/page.tsx` | Same as suspensions: `GET /admin/flags` + `resolve/escalate` + `Flag Account` modal | B4.1-B4.4 | Flagged table is live |

### P3 — Employee & HR

| # | File | Task |
|---|------|------|
| F3.1 | `src/app/employee-management/page.tsx` | Replace hardcoded `employeeData` with `GET /admin/employees` + paginated `DataTable` + `Filters` + `Update/Delete` wired to `PATCH/DELETE /admin/employees/:id` |
| F3.2 | `src/app/employee-management/registration/page.tsx` | Wire `handleSubmit` → `POST /admin/employees` multipart (avatar) + validation + toast + redirect; countries list from backend or static |
| F3.3 | `src/app/employee-management/log-history/page.tsx` | Import `getAuditLogs({ userId })` or `GET /admin/audit-logs?userId=` per-employee; remove duplicate `employeeLogData` mock |
| F3.4 | `src/app/hr/page.tsx` | Decide scope (leave/payroll/attendance) or remove route from `ROLE_ROUTES` (`src/lib/routes.ts:3`); currently `Coming soon` dead route |

### P4 — Subscriptions & Finance

| # | File | Task |
|---|------|------|
| F4.1 | `src/app/subscriptions/page.tsx` overview | Add Create/Edit/Delete plan UI calling existing `createSubscriptionPlan/update/delete` (`src/lib/api/admin.ts:39`); show `userCount` per plan once B8.4 ships |
| F4.2 | `src/app/subscriptions/page.tsx` payment history | Replace hardcoded `paymentHistory[4]` with `GET /admin/transactions` + search+filters+pagin + billing modal with real `Transaction` |
| F4.3 | `src/components/dashboards/FinanceDashboard.tsx` | Replace hardcoded `financeStats` + `recentTransactions` + `BarChart3` placeholder with `GET /admin/transactions` + `GET /admin/analytics/revenue` |

### P5 — Referrals & Marketing

| # | File | Task |
|---|------|------|
| F5.1 | `src/app/referrals/page.tsx` | Replace hardcoded rows+metrics+`visitTrendData` with `GET /admin/referrals` + `GET /admin/referrals/stats` + `GET /admin/referrals/campaigns`; wire `Filters/Sort By/Search` client+server; pagination |
| F5.2 | `src/app/referrals/create-campaign/page.tsx` | Generate `referralCode` via `POST /admin/referrals/campaigns` response, not hardcoded `surrocampaign/e8324BSIwe1` |
| F5.3 | `src/app/agent/page.tsx` + `src/app/marketer/page.tsx` | Implement real Agent/Marketer dashboards or remove `Coming soon` and restrict `ROLE_ROUTES` |
| F5.4 | `src/components/dashboards/MarketingDashboard.tsx` | Replace hardcoded `marketingStats` + `recentCampaigns` with `GET /admin/campaigns` + `GET /admin/campaigns/stats` |

### P6 — Analytics & Dashboards

| # | File | Task |
|---|------|------|
| F6.1 | `src/app/analytics/page.tsx` | Replace all `mockData.*` imports with `GET /admin/analytics/*` hooks; add date-range picker + `Export to CSV` (call `GET /admin/analytics/activity-feed` + client CSV) |
| F6.2 | `src/components/dashboards/Analytics/*.tsx` | Make each chart accept `data` prop from B1.* instead of hardcoded arrays |
| F6.3 | `src/components/dashboards/*Dashboard.tsx` (7 files) | Replace each hardcoded `*Stats` + `recentActivities` with real hooks: `GeneralAdminDashboard` already partially does (extend), `SuperAdminDashboard/Operations/Support/Finance/Marketing/Investor` each get `useAnalyticsOverview` + `useActivityFeed` |
| F6.4 | `src/components/dashboards/HRMSDashboard.tsx` | Currently `Coming soon` blank — decide if it is default for `general_admin` and populate with `employeeActivity + complianceReports` live data or merge into `GeneralAdminDashboard` |
| F6.5 | `src/utils/mockData.ts` | Keep as Storybook/fallback mock only; add `// TODO: remove once B1.* live` guard; update stale Oct 2025 dates if kept |

### P7 — Audit & Notifications

| # | File | Task |
|---|------|------|
| F7.1 | `src/app/audit-logs/page.tsx` | Replace `mockData.auditData` with `GET /admin/audit-logs` paginated + filters + `Export to CSV` + detail modal with real `AuditLog` |
| F7.2 | `src/lib/auditLog.ts` | Deprecate localStorage impl: make `logAuditEvent` → `POST /admin/audit-logs` (fire-and-forget) with localStorage fallback; call it from `approveUser/rejectUser/suspend/flag/delete` |
| F7.3 | `src/app/notifications/page.tsx` | Add `mark as read` (needs `PATCH /notifications/:id`), bulk delete, fix `alert()` → `toast` (`src/components/ui/toast.tsx`), wire `getPreferences/updatePreferences` to a preferences panel |
| F7.4 | `src/app/settings/page.tsx` (`HRMSSettings.tsx` + `InvestorSettings.tsx`) | Wire Save → `PATCH /users/me` + checkboxes → `PATCH /notifications/preferences/me` + `PATCH /notifications/reminders/me` + `Change Password` → `POST /auth/change-password` |

### P8 — Tickets

| # | File | Task |
|---|------|------|
| F8.1 | `src/app/tickets/page.tsx` | Replace Zoho placeholder with real `GET /tickets` table + `POST /tickets` create + `PATCH /tickets/:id` status + `POST /tickets/:id/reply` thread — or implement Zoho proxy `GET /admin/tickets` if Zoho is required |

### P9 — Profile / Misc

| # | File | Task |
|---|------|------|
| F9.1 | `src/app/profile/page.tsx` | Implement `GET /users/me` + avatar + edit form → `PATCH /users/me` |
| F9.2 | `src/app/settings/page.tsx` | Add `InvestorSettings` ↔ `HRMSSettings` split logic test: `investor_admin` should not see HRMS form |
| F9.3 | `src/lib/permissions.ts` + `src/lib/routes.ts` + `src/components/RouteGuard.tsx` + `src/components/ProtectedRoute.tsx` | Add integration test: each `AdminRole` can only access its `ROLE_ROUTES` after F0.1 fix |
| F9.4 | `src/lib/api/kyc.ts` | Wire `POST /kyc/submit` to a real upload flow (or delete if admin-only) |

---

## 4. CROSS-CUTTING / TECH DEBT (frontend)

| # | Task | Files |
|---|------|-------|
| T1 | Centralize pagination: `PaginatedResponse<T>` (`src/lib/api/types.ts:153`) is correct type — make `userService.getByRole` return it and delete fake wrapper | `src/hooks/useAdminUsers.ts:39` |
| T2 | Toast consistency: `src/app/notifications/page.tsx:97` uses `alert()` for errors, others use `sonner` — standardize to `toast` | `src/app/notifications/page.tsx:97` |
| T3 | `DataTable` (`src/components/Common/datatable.tsx`) — ensure it supports server-side pagination, sorting, loading skeleton for every migrated page | — |
| T4 | Add `src/lib/api/analytics.ts`, `tickets.ts`, `audit.ts`, `flags.ts`, `employees.ts`, `referrals.ts` service modules (keep `src/lib/api/admin.ts` from growing to 400 lines) | `src/lib/api/` |
| T5 | Env: `NEXT_PUBLIC_API_URL` (`src/lib/api/client.ts:5`) — add `NEXT_PUBLIC_ZOHO_PROXY_URL` if Zoho path chosen | `.env.local` |
| T6 | Remove `src/utils/mockData.ts` stale dates (Oct 2025) once B1.* live; keep only for tests | — |
| T7 | Add MSW or mock server for local dev so frontend can be built before backend ships | — |

---

## 5. SUGGESTED SHIP ORDER (frontend, aligned to backend)

1. **Sprint 1 (P0):** F0.1-F0.5 + F1.1-F1.2 → RBAC actually works, pagination correct, settings can save. Depends on B0.1-B0.5.
2. **Sprint 2 (P1+P6+P7):** F6.1-F6.4 + F1.3 + F7.1-F7.2 → dashboards and audit logs stop being fake (exec visibility + compliance). Depends on B1+B3.
3. **Sprint 3 (P2+P8):** F2.3-F2.4 + F8.1 → moderation + support workflows unblocked. Depends on B4+B2.
4. **Sprint 4 (P3-P5):** F3-F5 + F4 → employees, referrals, campaigns, payments — growth & monetization. Depends on B5-B8.

---

## 6. BACKEND DEPS QUICK REF (so frontend knows what to wait for)

| Frontend tasks | Needs backend |
|----------------|---------------|
| F0.3 | B0.1 `GET /auth/me` |
| F0.1-F0.2 | B0.2 role fix + B9.1 `CLINIC` |
| F1.1-F1.2 | B0.3 `?isApproved/?isVerified/?role` |
| F1.3, F4.3, F6.1-F6.4 | B1.1-B1.6 analytics |
| F2.3-F2.4 | B4.1-B4.9 flags/suspensions |
| F3.1-F3.3 | B6.1-B6.5 employees |
| F4.2 | B8.1-B8.4 transactions/wallets |
| F5.1-F5.2, F5.4 | B5.1-B5.4 referrals + B7.1-B7.5 campaigns |
| F7.1-F7.2 | B3.1-B3.3 audit logs |
| F7.3 | `PATCH /notifications/:id` read toggle (add to B9) |
| F7.4, F9.1 | B0.4 `PATCH /users/me` + B0.5 change-password |
| F8.1 | B2.1-B2.6 tickets |

