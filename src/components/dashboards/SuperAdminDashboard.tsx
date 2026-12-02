"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import PressableRow from "@/components/dashboards/PressableRow";
import {
  Crown,
  Users,
  UserPlus,
  CheckCircle,
  Briefcase,
  Building2,
  Scale,
  BarChart3,
  Settings,
  Shield,
  TrendingUp,
  AlertTriangle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAnalyticsOverview, useActivityFeed } from "@/hooks/useAnalytics";
import { useAdminUsers } from "@/hooks/useAdminUsers";

function StatCardLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card className="h-full transition-colors hover:border-primary/50 hover:shadow-md">
        {children}
      </Card>
    </Link>
  );
}

const getTypeBadgeClass = (type: string) => {
  switch (type) {
    case "PAYMENT":
    case "SUBSCRIPTION":
      return "bg-green-100 text-green-800 border-green-200";
    case "KYC":
      return "bg-blue-100 text-blue-800 border-blue-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function SuperAdminDashboard() {
  const router = useRouter();
  const { overview, loading, error } = useAnalyticsOverview();
  const {
    total: totalLawyers,
    loading: lawyersLoading,
    error: lawyersError,
  } = useAdminUsers({ page: 1, limit: 1, role: "LAWYER" });
  const {
    activities,
    loading: activitiesLoading,
    error: activitiesError,
  } = useActivityFeed(10);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading dashboard...</span>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="flex items-center justify-center p-12">
        <AlertCircle className="h-6 w-6 text-red-500" />
        <span className="ml-2 text-red-500">
          {error ?? "Failed to load dashboard"}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Crown className="h-8 w-8 text-yellow-600" />
        <div>
          <h1 className="text-2xl font-bold mb-1">Super Admin Dashboard</h1>
          <p className="text-gray-600">
            Complete system oversight and management
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCardLink href="/user-management?role=all">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Number(overview.totalUsers || 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {overview.userGrowthPercent >= 0 ? "+" : ""}
              {overview.userGrowthPercent}% growth
            </p>
          </CardContent>
        </StatCardLink>

        <StatCardLink href="/user-management?role=parents">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Intended Parents
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Number(overview.totalIntendedParents || 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Registered parents</p>
          </CardContent>
        </StatCardLink>

        <StatCardLink href="/user-management?role=agents">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Agents</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Number(overview.totalAgents || 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Registered agents</p>
          </CardContent>
        </StatCardLink>

        <StatCardLink href="/user-management?role=clinics">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clinics</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Number(overview.totalClinics || 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Registered clinics</p>
          </CardContent>
        </StatCardLink>

        <StatCardLink href="/user-management?role=surrogate">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Surrogates</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Number(overview.totalSurrogates || 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Registered surrogates
            </p>
          </CardContent>
        </StatCardLink>

        <StatCardLink href="/user-management?role=lawyers">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lawyers</CardTitle>
            <Scale className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {lawyersLoading || lawyersError
                ? "—"
                : totalLawyers.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {lawyersError
                ? "Unable to load lawyer count"
                : lawyersLoading
                  ? "Loading count..."
                  : "Registered lawyers"}
            </p>
          </CardContent>
        </StatCardLink>

        <StatCardLink href="/user-management/approvals">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Approvals
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overview.pendingApprovals}</div>
            <p className="text-xs text-muted-foreground">
              Accounts and KYC awaiting review
            </p>
          </CardContent>
        </StatCardLink>

        <StatCardLink href="/analytics">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {overview.systemHealth}
            </div>
            <p className="text-xs text-muted-foreground">
              {overview.totalEmployees} employees on platform
            </p>
          </CardContent>
        </StatCardLink>

        <StatCardLink href="/subscriptions">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${Number(overview.totalRevenue || 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Wallet and subscription payments
            </p>
          </CardContent>
        </StatCardLink>

        <StatCardLink href="/tickets">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Tickets</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overview.openTickets}</div>
            <p className="text-xs text-muted-foreground">Requires attention</p>
          </CardContent>
        </StatCardLink>
      </div>

      {/* System Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>System Metrics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-medium">Users</span>
                <span className="text-sm text-gray-600">
                  Total: {Number(overview.totalUsers || 0).toLocaleString()}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex justify-between">
                  <span>Pending approval:</span>
                  <span className="font-medium text-orange-600">
                    {overview.pendingApprovals}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Growth:</span>
                  <span className="font-medium text-green-600">
                    {overview.userGrowthPercent}%
                  </span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-medium">Employees</span>
                <span className="text-sm text-gray-600">
                  Total: {overview.totalEmployees}
                </span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-medium">Revenue</span>
                <span className="text-sm text-gray-600">
                  Total: ${Number(overview.totalRevenue || 0).toLocaleString()}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <PressableRow onPress={() => router.push("/employee-management")}>
              <Users className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium">Employee Management</p>
                <p className="text-sm text-gray-600">Manage all employees</p>
              </div>
            </PressableRow>

            <PressableRow
              onPress={() => router.push("/employee-management/registration")}
            >
              <UserPlus className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium">Add Employee</p>
                <p className="text-sm text-gray-600">Register a new employee</p>
              </div>
            </PressableRow>

            <PressableRow onPress={() => router.push("/investors/add")}>
              <Briefcase className="h-5 w-5 text-teal-600" />
              <div>
                <p className="font-medium">Add Investor</p>
                <p className="text-sm text-gray-600">
                  Create an investor dashboard login
                </p>
              </div>
            </PressableRow>

            <PressableRow onPress={() => router.push("/user-management/approvals")}>
              <CheckCircle className="h-5 w-5 text-orange-600" />
              <div>
                <p className="font-medium">Approvals</p>
                <p className="text-sm text-gray-600">
                  {overview.pendingApprovals} accounts awaiting review
                </p>
              </div>
            </PressableRow>

            <PressableRow onPress={() => router.push("/analytics")}>
              <BarChart3 className="h-5 w-5 text-purple-600" />
              <div>
                <p className="font-medium">System Analytics</p>
                <p className="text-sm text-gray-600">View detailed metrics</p>
              </div>
            </PressableRow>

            <PressableRow onPress={() => router.push("/settings")}>
              <Settings className="h-5 w-5 text-gray-600" />
              <div>
                <p className="font-medium">System Settings</p>
                <p className="text-sm text-gray-600">Configure system</p>
              </div>
            </PressableRow>
          </CardContent>
        </Card>
      </div>

      {/* Recent System Events */}
      <Card>
        <CardHeader>
          <CardTitle>Recent System Events</CardTitle>
        </CardHeader>
        <CardContent>
          {activitiesLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground text-sm">
                Loading events...
              </span>
            </div>
          ) : activitiesError ? (
            <div className="flex items-center justify-center p-8">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <span className="ml-2 text-red-500 text-sm">{activitiesError}</span>
            </div>
          ) : activities.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground p-8">
              No recent events
            </p>
          ) : (
            <div className="space-y-3">
              {activities.map((event) => (
                <PressableRow
                  key={event.id}
                  className="border"
                  onPress={() => router.push("/audit-logs")}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge
                        variant="outline"
                        className={`text-xs ${getTypeBadgeClass(event.type)}`}
                      >
                        {event.type.replace(/_/g, " ")}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {event.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">{event.action}</p>
                    <p className="text-xs text-gray-500">
                      {event.user} • {formatTimestamp(event.timestamp)}
                    </p>
                  </div>
                </PressableRow>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
