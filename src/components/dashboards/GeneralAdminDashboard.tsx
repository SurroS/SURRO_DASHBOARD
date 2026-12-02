"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import PressableRow from "@/components/dashboards/PressableRow";
import {
  Users,
  UserPlus,
  BarChart3,
  CheckCircle,
  TrendingUp,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useDashboardStats } from "@/hooks/useAdminUsers";
import { useAnalyticsOverview, useActivityFeed } from "@/hooks/useAnalytics";

const getStatusBadgeClass = (status: string) => {
  switch (status.toLowerCase()) {
    case "completed":
    case "approved":
    case "active":
    case "success":
      return "bg-green-100 text-green-800 border-green-200";
    case "pending":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "open":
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

export default function GeneralAdminDashboard() {
  const router = useRouter();
  const stats = useDashboardStats();
  const { overview } = useAnalyticsOverview();
  const {
    activities,
    loading: activitiesLoading,
    error: activitiesError,
  } = useActivityFeed(10);

  if (stats.loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading dashboard...</span>
      </div>
    );
  }

  if (stats.error) {
    return (
      <div className="flex items-center justify-center p-12">
        <AlertCircle className="h-6 w-6 text-red-500" />
        <span className="ml-2 text-red-500">{stats.error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1">General Admin Dashboard</h1>
        <p className="text-gray-600">
          Comprehensive overview of system operations and user management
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
              {stats.totalUsers.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {stats.intendedParentCount} parents, {stats.agentCount} agents
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Approvals
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.pendingApprovals}
            </div>
            <p className="text-xs text-muted-foreground">Requires attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Agents</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.agentCount}</div>
            <p className="text-xs text-muted-foreground">Active agents</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Intended Parents</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.intendedParentCount.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Registered parents</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <PressableRow onPress={() => router.push("/user-management/approvals")}>
              <CheckCircle className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium">Pending Approvals</p>
                <p className="text-sm text-gray-600">
                  {stats.pendingApprovals} accounts
                </p>
              </div>
            </PressableRow>

            <PressableRow onPress={() => router.push("/user-management")}>
              <Users className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium">User Management</p>
                <p className="text-sm text-gray-600">
                  {stats.totalUsers.toLocaleString()} total users
                </p>
              </div>
            </PressableRow>

            <PressableRow
              onPress={() => router.push("/employee-management/registration")}
            >
              <UserPlus className="h-5 w-5 text-teal-600" />
              <div>
                <p className="font-medium">Add Employee</p>
                <p className="text-sm text-gray-600">Register a new employee</p>
              </div>
            </PressableRow>

            <PressableRow onPress={() => router.push("/analytics")}>
              <BarChart3 className="h-5 w-5 text-purple-600" />
              <div>
                <p className="font-medium">Analytics</p>
                <p className="text-sm text-gray-600">View system metrics</p>
              </div>
            </PressableRow>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">System Health</span>
              <Badge className="bg-green-100 text-green-800 border-green-200">
                {overview?.systemHealth ?? "—"}
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Clinics</span>
              <span className="text-lg font-bold">
                {overview?.totalClinics ?? "—"}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Open Tickets</span>
              <span className="text-lg font-bold">
                {overview?.openTickets ?? "—"}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Agents</span>
              <span className="text-lg font-bold">
                {stats.agentCount}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle>Recent System Activities</CardTitle>
        </CardHeader>
        <CardContent>
          {activitiesLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground text-sm">
                Loading activities...
              </span>
            </div>
          ) : activitiesError ? (
            <div className="flex items-center justify-center p-8">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <span className="ml-2 text-red-500 text-sm">{activitiesError}</span>
            </div>
          ) : activities.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground p-8">
              No recent activity
            </p>
          ) : (
            <div className="space-y-3">
              {activities.map((activity) => (
                <PressableRow
                  key={activity.id}
                  className="border"
                  onPress={() => router.push("/audit-logs")}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs">
                        {activity.type.replace(/_/g, " ")}
                      </Badge>
                      <Badge
                        variant="secondary"
                        className={getStatusBadgeClass(activity.status)}
                      >
                        {activity.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">{activity.user}</p>
                    <p className="text-xs text-gray-500">
                      {activity.action} • {formatTimestamp(activity.timestamp)}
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
