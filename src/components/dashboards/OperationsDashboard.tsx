"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  Users,
  UserX,
  AlertTriangle,
  UserCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useAnalyticsOverview,
  useModerationStats,
  useRecentModeration,
} from "@/hooks/useAnalytics";

const getSeverityBadgeClass = (severity: string) => {
  switch (severity.toUpperCase()) {
    case "HIGH":
      return "bg-red-100 text-red-800 border-red-200";
    case "MEDIUM":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "LOW":
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function OperationsDashboard() {
  const router = useRouter();
  const { overview, loading: overviewLoading, error: overviewError } =
    useAnalyticsOverview();
  const { stats: modStats } = useModerationStats();
  const {
    events,
    loading: eventsLoading,
    error: eventsError,
  } = useRecentModeration(6);

  if (overviewLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading dashboard...</span>
      </div>
    );
  }

  if (overviewError || !overview) {
    return (
      <div className="flex items-center justify-center p-12">
        <AlertCircle className="h-6 w-6 text-red-500" />
        <span className="ml-2 text-red-500">
          {overviewError ?? "Failed to load dashboard"}
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1">Operations Dashboard</h1>
        <p className="text-gray-600">
          Monitor system operations, user management, and security
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {overview.totalUsers.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {overview.userGrowthPercent >= 0 ? "+" : ""}
              {overview.userGrowthPercent}% growth
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Employees</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {overview.totalEmployees.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">On platform</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Suspended Users
            </CardTitle>
            <UserX className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {modStats?.suspensions.active ?? "—"}
            </div>
            <p className="text-xs text-muted-foreground">Active suspensions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Health</CardTitle>
            <Shield className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {overview.systemHealth}
            </div>
            <p className="text-xs text-muted-foreground">
              All systems operational
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Employee Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Employee Management</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="font-medium">Total Employees</p>
                  <p className="text-sm text-gray-600">
                    {overview.totalEmployees} employees
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() => router.push("/employee-management")}
              >
                Manage
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
                <div>
                  <p className="font-medium">Flagged Accounts</p>
                  <p className="text-sm text-gray-600">
                    {modStats ? `${modStats.flags.total} accounts` : "—"}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  router.push("/user-management/flagged-accounts")
                }
              >
                Review
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Security Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <div>
                  <p className="font-medium">Flagged Accounts</p>
                  <p className="text-sm text-gray-600">
                    {modStats ? `${modStats.flags.total} accounts` : "—"}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                onClick={() =>
                  router.push("/user-management/flagged-accounts")
                }
              >
                Investigate
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <UserX className="h-5 w-5 text-orange-600" />
                <div>
                  <p className="font-medium">Suspended Users</p>
                  <p className="text-sm text-gray-600">
                    {modStats
                      ? `${modStats.suspensions.active} users`
                      : "—"}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push("/user-management/suspensions")}
              >
                Review
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Security Activities</CardTitle>
        </CardHeader>
        <CardContent>
          {eventsLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground text-sm">
                Loading activities...
              </span>
            </div>
          ) : eventsError ? (
            <div className="flex items-center justify-center p-8">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <span className="ml-2 text-red-500 text-sm">{eventsError}</span>
            </div>
          ) : events.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground p-8">
              No recent security activity
            </p>
          ) : (
            <div className="space-y-4">
              {events.map((activity) => (
                <div
                  key={`${activity.kind}-${activity.id}`}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">
                        {activity.kind}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className={getSeverityBadgeClass(activity.severity)}
                      >
                        {activity.severity}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {activity.status.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">
                      {activity.userEmail}
                    </p>
                    <p className="text-xs text-gray-500">
                      {activity.title} • {activity.detail} •{" "}
                      {formatTimestamp(activity.date)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      router.push(
                        activity.kind === "FLAG"
                          ? "/user-management/flagged-accounts"
                          : "/user-management/suspensions"
                      )
                    }
                  >
                    View Details
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
