# Backend TODO — Endpoints Needed to Complete the Dashboard

> Base URL: `https://surroserver-production.up.railway.app/api/v1`
> All protected endpoints require `Authorization: Bearer <JWT>` (via `src/lib/api/client.ts:4`).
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
| **Total missing/new endpoints needed** | **51** |

**Single biggest blocker:** `src/lib/auth.ts:40` `mapApiUserToUser()` hardcodes `role:"general_admin"` + `permissions:[]` → entire `src/lib/permissions.ts` RBAC (8 roles, 35 permissions, `src/lib/routes.ts` route guards) is dead code. Backend must ensure `/auth/login` and `/auth/admin/login` return a real `role` field with values `super_admin|general_admin|compliance_admin|support_admin|finance_admin|security_admin|investor_admin|marketing_admin` so the frontend can map it.

---

## 1. CURRENTLY WIRED — WHAT EXISTS (for reference)

### 1a. HTTP Client

| File | Endpoint prefix | Auth | Notes |
|------|----------------|------|-------|
| `src/lib/api/client.ts:4` | `process.env.NEXT_PUBLIC_API_URL` → `https://surroserver-production.up.railway.app/api/v1` | `localStorage.authToken` → `Bearer` header + 401 interceptor clears token → `/login` | No refresh-token flow, 30s timeout hard-coded, no retry |

### 1b. Endpoints Already Implemented and Exercised by UI

| Service (file) | Method | Endpoint | Called From | Status |
|----------------|--------|----------|-------------|--------|
| `authService` `src/lib/api/auth.ts:5` | POST | `/auth/register` | `signup/page.tsx` via `auth.ts:adminRegister` | ✅ WIRED |
| `authService:8` | POST | `/auth/verify-otp` | `forgot-password/verify` | ✅ |
| `authService:11` | POST | `/auth/login` | `login/page.tsx` via `auth.ts:login` | ✅ |
| `authService:14` | POST | `/auth/resend-otp` | `forgot-password/verify` | ✅ |
| `authService:17` | POST | `/auth/forgot-password` | `forgot-password/page.tsx` | ✅ |
| `authService:20` | POST | `/auth/reset-password` | `forgot-password/reset` | ✅ |
| `authService:23` | POST | `/auth/change-password` | **DEFINED but NEVER CALLED** (no UI yet) | ⚠️ exists, needs frontend wiring |
| `authService:26` | POST | `/auth/admin/register` | `signup/page.tsx` | ✅ |
| `authService:29` | POST | `/auth/admin/login` | `login/page.tsx` via `auth.ts:adminLogin` | ✅ |
| `adminService` `src/lib/api/admin.ts:5` | GET | `/admin/users?page,limit,isApproved,role` | `useAdminUsers` (user-management, approvals, GeneralAdminDashboard stats) + `useDashboardStats` (5× parallel `limit:1` to read `meta.total`) | ✅ PARTIAL — pagination broken for `role` branch |
| `adminService:8` | GET | `/admin/users/:id` | Defined, not used in list pages (detail drawer missing) | ⚠️ unused |
| `adminService:11` | PATCH | `/admin/users/:id/approve` | `useUserActions.approveUser` → user-management + approvals | ✅ |
| `adminService:14` | PATCH | `/admin/users/:id/reject` | `useUserActions.rejectUser` | ✅ |
| `adminService:17` | GET | `/admin/kyc` | **DEFINED, never imported in UI** | ⚠️ dead |
| `adminService:20` | PATCH | `/admin/kyc/:id/approve` | dead | ⚠️ |
| `adminService:23` | PATCH | `/admin/kyc/:id/reject` | dead | ⚠️ |
| `adminService:26` | GET | `/admin/subscription-plans` | `subscriptions/page.tsx:121` overview tab with loader/error | ✅ |
| `adminService:39` | POST | `/admin/subscription-plans` | dead (no create UI) | ⚠️ |
| `adminService:41` | PATCH | `/admin/subscription-plans/:id` | dead | ⚠️ |
| `adminService:44` | DELETE | `/admin/subscription-plans/:id` | dead | ⚠️ |
| `userService` `src/lib/api/user.ts:5` | GET | `/users` | dead | ⚠️ |
| `userService:8` | GET | `/users/:id` | dead | ⚠️ |
| `userService:11` | DELETE | `/users/delete/id/:id` | `useUserActions.deleteUser` (user-management row delete) | ✅ but should be `adminService` |
| `userService:17` | DELETE | `/users/delete/ids` | `useUserActions.bulkDeleteUsers` — **never called from UI** (bulk checkbox not wired) | ⚠️ |
| `userService:23` | GET | `/users/by-role/:role` | `useAdminUsers` when `role` tab set (SURROGATE/INTENDED_PARENT/AGENT). Returns `User[]` not `PaginatedResponse` → hook fakes pagination (`totalPages:1`) | ⚠️ BROKEN pagination |
| `notificationService` `src/lib/api/notifications.ts:27` | GET | `/notifications` | `notifications/page.tsx:54` list + search | ✅ BEST wired in app |
| `notificationService:33` | POST | `/notifications` | `notifications/page.tsx:75` `create({title,body,role})` | ✅ |
| `notificationService:36` | POST | `/notifications/:userId` | dead (`sendToUser` unused) | ⚠️ |
| `notificationService:39` | DELETE | `/notifications/:id` | `notifications/page.tsx:97` | ✅ |
| `notificationService:42` | GET/PATCH | `/notifications/preferences/me` | dead (settings uses `console.log`) | ⚠️ |
| `notificationService:48` | GET/PATCH | `/notifications/reminders/me` | dead | ⚠️ |
| `kycService` `src/lib/api/kyc.ts:5` | POST | `/kyc/submit` multipart | dead — zero imports | ⚠️ |

**Summary:** 14 endpoints truly exercised by UI, 14 defined but dead/unused, 0 endpoints for analytics/tickets/audit/flags/suspensions/referrals/employees.

---

## 2. GAPS — WHY NEW ENDPOINTS ARE NEEDED (PAGE BY PAGE)

### A. Auth & Shell (P0 — blocks everything)
- `src/lib/auth.ts:40` discards real `apiUser.role` → RBAC dead. Backend must return correct `AdminRole` values.
- `src/lib/api/types.ts:1` `UserRole` missing `CLINIC`/`HR`/`MARKETER` → clinics tab sends `role=""` unfiltered.
- No `GET /auth/me` for session restore on refresh.

### B. Analytics & Reporting (100% mock)
- `src/app/analytics/page.tsx` + `src/components/dashboards/Analytics/*.tsx` + `src/utils/mockData.ts:14` use `kpiData[8]` (`Total Users 12,458`) static, `Export to CSV` inert. No `GET /analytics/*` exists.

### C. User Lifecycle
- `src/app/user-management/suspensions/page.tsx` — 4 hardcoded `SUS001` rows, no `POST /suspensions`.
- `src/app/user-management/flagged-accounts/page.tsx` — hardcoded `FLAG001 High`, no `POST /flags`.

### D. Employee & HR
- `src/app/employee-management/page.tsx` — 6× `Ivan Bernard #0103` hardcoded, no `GET /employees`.
- `src/app/employee-management/registration/page.tsx` — `console.log` only, no `POST /employees`.

### E. Monetization
- `src/app/subscriptions/page.tsx` payment history — 4 hardcoded `₦200,000` rows, no `GET /transactions`.
- Missing `userCount` per plan (`25 of 750 users`).

### F. Growth
- `src/app/referrals/page.tsx` — duplicate `Benedict Isa #6548` rows, no `GET /referrals`.
- `src/app/referrals/create-campaign/page.tsx` — hardcoded `surrocampaign/e8324BSIwe1`, no `POST /campaigns`.

### G. Support & Tickets
- `src/app/tickets/page.tsx` — Zoho placeholder, no `GET /tickets`.

### H. System
- `src/app/audit-logs/page.tsx` imports `mockData.auditData` static; `src/lib/auditLog.ts:21` is `localStorage`-only (1000 cap, lost on refresh). No `GET /audit-logs`.

---

## 3. BACKEND TODO — ENDPOINTS TO BUILD

### P0 — FIX EXISTING CONTRACTS (ship first, unblocks dashboards & RBAC)

| # | Endpoint | Method | Serves | Request | Response | Notes |
|---|----------|--------|--------|---------|----------|-------|
| B0.1 | `/auth/me` | GET | `auth.ts` session restore, `settings`, `profile` | — | `User` (with real `role`) | Alternatively embed `role` + `permissions` in `/auth/login` JWT payload and return `User.role` correctly. |
| B0.2 | `/auth/admin/login` + `/auth/login` | PATCH (fix) | RBAC | — | `{ accessToken, user: { id, email, role: AdminRole, permissions, ... } }` | Backend currently returns `role`; frontend discards it — fix is frontend but backend must ensure `role` is `super_admin|general_admin|...` not `SURROGATE`. |
| B0.3 | `GET /admin/users` | FIX | Approvals, stats, user-management | Add `?isApproved=true|false` + `?isVerified=true|false` + `?role=SURROGATE|INTENDED_PARENT|AGENT|CLINIC` server-side filters | Frontend `useAdminUsers` must stop client-side filtering once this ships. |
| B0.4 | `PATCH /users/me` | PATCH | Settings, Profile | `{ name, phone, address, avatar }` multipart | `User` | Needed for HRMSSettings save. |
| B0.5 | `POST /auth/change-password` | FIX | Settings | `{ currentPassword, newPassword }` | `MessageResponse` | Already defined `authService:23`, just ensure it works with admin JWT. |

### P1 — ANALYTICS & DASHBOARD STATS (all 8 dashboards show fake data without these)

| # | Endpoint | Method | Serves | Query | Response |
|---|----------|--------|--------|-------|----------|
| B1.1 | `/admin/analytics/overview` | GET | All dashboards stat cards | `?period=day|week|month|year` | `{ totalUsers, totalEmployees, pendingApprovals, openTickets, totalRevenue, userGrowthPercent, systemHealth: "Excellent"|"Good"|"Degraded", systemUptime }` |
| B1.2 | `/admin/analytics/users` | GET | `UserGrowthOverTime`, `UserDistributionByType` charts | `?startDate, endDate, groupBy=day|week|month, role?` | `{ data: [{ date, count, role? }] }` |
| B1.3 | `/admin/analytics/revenue` | GET | `FinanceDashboard`, `RevenueAndFinancial` | `?startDate, endDate` | `{ totalRevenue, monthlyRevenue, avgTransaction, transactions: [] }` |
| B1.4 | `/admin/analytics/geo` | GET | `GeographicDistribution` | `?groupBy=country|state` | `{ data: [{ region, count, percentage }] }` |
| B1.5 | `/admin/analytics/active-users` | GET | `DailyActiveUsers` | `?startDate, endDate` | `{ data: [{ date, count }] }` |
| B1.6 | `/admin/analytics/activity-feed` | GET | Recent Activities on all dashboards | `?limit` | `{ data: [{ id, type, user, action, timestamp, status }] }` |

### P2 — TICKETS / SUPPORT (SupportDashboard + Tickets page are placeholders)

| # | Endpoint | Method | Serves | Request | Response |
|---|----------|--------|--------|---------|----------|
| B2.1 | `/tickets` | GET | SupportDashboard, Tickets | `?page,limit,status,priority` | `PaginatedResponse<Ticket>` |
| B2.2 | `/tickets` | POST | Tickets page | `{ subject, description, priority, userId }` | `Ticket` |
| B2.3 | `/tickets/{id}` | GET | Detail | — | `Ticket` |
| B2.4 | `/tickets/{id}` | PATCH | Update | `{ status, assignedTo, priority }` | `Ticket` |
| B2.5 | `/tickets/{id}/reply` | POST | Conversation | `{ message }` | `TicketReply` |
| B2.6 | `/admin/tickets/stats` | GET | SupportDashboard cards | — | `{ total, open, resolvedToday, avgResponseTime }` |

**Ticket Model**
```prisma
model Ticket { id String @id @default(uuid()); subject String; description String; priority TicketPriority; status TicketStatus; userId String; assignedTo String?; createdAt DateTime @default(now()); updatedAt DateTime @updatedAt; replies TicketReply[] }
model TicketReply { id String @id @default(uuid()); ticketId String; message String; authorId String; createdAt DateTime @default(now()) }
enum TicketPriority { LOW MEDIUM HIGH URGENT }
enum TicketStatus { OPEN IN_PROGRESS RESOLVED CLOSED }
```

### P3 — AUDIT LOGS (compliance black hole — currently localStorage only)

| # | Endpoint | Method | Serves | Query | Response |
|---|----------|--------|--------|-------|----------|
| B3.1 | `/admin/audit-logs` | GET | Audit Logs page, per-employee log-history | `?page,limit,action,userId,adminId,startDate,endDate` | `PaginatedResponse<AuditLog>` |
| B3.2 | `/admin/audit-logs` | POST | All admin actions (approve/reject/suspend/flag) | `{ action, userId, details, ipAddress, userAgent }` | `AuditLog` |
| B3.3 | `/admin/audit-logs/stats` | GET | GeneralAdmin/SuperAdmin dashboards | — | `{ total, today, byAction: {} }` |

```prisma
model AuditLog { id String @id @default(uuid()); action String; userId String; adminId String; adminEmail String; timestamp DateTime @default(now()); details Json?; ipAddress String?; userAgent String? }
```

### P4 — FLAGS / SUSPENSIONS (entire moderation domain missing)

| # | Endpoint | Method | Serves |
|---|----------|--------|--------|
| B4.1 | `GET /admin/flags?page,limit,severity,status` | GET | Flagged Accounts page |
| B4.2 | `POST /admin/flags { userId, reason, severity }` | POST | Flag Account button |
| B4.3 | `PATCH /admin/flags/{id}/resolve { resolution }` | PATCH | Clear flag |
| B4.4 | `PATCH /admin/flags/{id}/escalate { reason }` | PATCH | Escalate |
| B4.5 | `GET /admin/flags/stats` | GET | SupportDashboard |
| B4.6 | `GET /admin/suspensions?page,limit,status` | GET | Suspensions page |
| B4.7 | `POST /admin/suspensions { userId, reason, duration }` | POST | New Suspension |
| B4.8 | `PATCH /admin/suspensions/{id}/lift` | PATCH | Lift |
| B4.9 | `GET /admin/suspensions/stats` | GET | OperationsDashboard |

```prisma
model Flag { id String @id @default(uuid()); userId String; reason String; severity FlagSeverity; status FlagStatus; flags String[]; createdAt DateTime @default(now()); resolvedAt DateTime? }
enum FlagSeverity { LOW MEDIUM HIGH }
enum FlagStatus { UNDER_INVESTIGATION REVIEW_REQUIRED RESOLVED }
model Suspension { id String @id @default(uuid()); userId String; reason String; duration Int?; status SuspensionStatus; suspendedAt DateTime @default(now()); liftedAt DateTime? }
enum SuspensionStatus { ACTIVE PENDING_REVIEW LIFTED }
```

### P5 — REFERRALS & CAMPAIGNS

| # | Endpoint | Method | Serves |
|---|----------|--------|--------|
| B5.1 | `GET /admin/referrals?page,limit,status` | GET | Referrals page |
| B5.2 | `GET /admin/referrals/stats` | GET | GeneralAdminDashboard |
| B5.3 | `GET /admin/referrals/campaigns?page,limit` | GET | Referrals |
| B5.4 | `POST /admin/referrals/campaigns { name, type, budget, targetAudience }` | POST | Create Campaign |

### P6 — EMPLOYEES (no concept exists in backend; `employee-management` is 100% mock)

| # | Endpoint | Method | Serves |
|---|----------|--------|--------|
| B6.1 | `GET /admin/employees?page,limit,role,status` | GET | Employee Management list |
| B6.2 | `POST /admin/employees { name, email, role, address, phone, avatar }` multipart | POST | Registration form |
| B6.3 | `PATCH /admin/employees/{id} { name, email, role, status }` | PATCH | Update |
| B6.4 | `DELETE /admin/employees/{id}` | DELETE | Delete |
| B6.5 | `GET /admin/employees/stats` | GET | Overview cards (`byRole:{}`) |

### P7 — MARKETING / CAMPAIGNS (MarketingDashboard all mock)

| # | Endpoint | Method | Serves |
|---|----------|--------|--------|
| B7.1 | `GET /admin/campaigns?page,limit,status` | GET | MarketingDashboard |
| B7.2 | `POST /admin/campaigns { name, type, content, targetRole }` | POST | Create |
| B7.3 | `PATCH /admin/campaigns/{id}` | PATCH | Update |
| B7.4 | `DELETE /admin/campaigns/{id}` | DELETE | Delete |
| B7.5 | `GET /admin/campaigns/stats` | GET | MarketingDashboard cards |

### P8 — PAYMENTS / WALLETS (only current-user wallet exists; admin view missing)

| # | Endpoint | Method | Serves | Query |
|---|----------|--------|--------|-------|
| B8.1 | `GET /admin/transactions?page,limit,status,type,startDate,endDate` | GET | FinanceDashboard, Subscriptions payment history | paginated |
| B8.2 | `GET /admin/transactions/{id}` | GET | Payment detail modal | — |
| B8.3 | `GET /admin/wallets?page,limit` | GET | Admin wallet overview | paginated |
| B8.4 | `GET /admin/subscription-plans` | FIX | include `userCount` per plan | add `userCount` field |

### P9 — EXISTING ENDPOINT FIXES

| # | Current | Missing | Needed For |
|---|---------|---------|------------|
| B9.1 | `GET /admin/users` | `?role=CLINIC` support + `CLINIC` in `UserRole` enum | User Management Clinics tab |
| B9.2 | `GET /users/by-role/:role` | Should return `PaginatedResponse<User>` not `User[]` | Fix `useAdminUsers` fake pagination |
| B9.3 | `POST /notifications` | `role: ALL|SURROGATE|INTENDED_PARENT|AGENT|ADMIN` targeting already accepted but needs bulk-send + `delayMinute` | Admin broadcast |
| B9.4 | `GET /admin/subscription-plans` | Add `userCount` field | `25 of 750 users` display |

**Backend totals: P0:5 + P1:6 + P2:6 + P3:3 + P4:9 + P5:4 + P6:5 + P7:5 + P8:4 + P9:4 = 51 endpoints/fixes**

---

## 4. SUGGESTED SHIP ORDER (backend)

1. **Sprint 1 (P0):** B0.1-B0.5 — RBAC + session restore + user filters (unblocks all frontend P0).
2. **Sprint 2 (P1+P3):** B1.1-B1.6 + B3.1-B3.3 — dashboards and audit logs stop being fake (exec visibility + compliance).
3. **Sprint 3 (P4+P2):** B4.1-B4.9 + B2.1-B2.6 — moderation + support workflows unblocked.
4. **Sprint 4 (P5-P8):** B5-B8 + B9 — employees, referrals, campaigns, payments, polish.

---

## 5. BACKEND-ONLY TECH DEBT

| # | Task |
|---|------|
| T1 | Add refresh-token flow (`POST /auth/refresh`) so `src/lib/api/client.ts:25` 401 interceptor can retry instead of hard redirect to `/login`. |
| T2 | Ensure `GET /admin/users` supports all `?isApproved`, `?isVerified`, `?role` combos server-side (composite index). |
| T3 | Add `POST /auth/logout` for `src/lib/auth.ts:131` logout to invalidate token server-side. |
| T4 | Return `PaginatedResponse<T>` consistently — `GET /users/by-role/:role` currently returns `User[]` breaking pagination. |
| T5 | Add rate limiting + idempotency keys for `POST /admin/flags|/suspensions|/employees`. |
