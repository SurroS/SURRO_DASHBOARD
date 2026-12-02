"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import PressableRow from "@/components/dashboards/PressableRow";
import {
  Ticket,
  CheckCircle,
  Clock,
  AlertTriangle,
  MessageSquare,
  UserCheck,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useTicketStats,
  useRecentTickets,
  useAnalyticsOverview,
  useModerationStats,
} from "@/hooks/useAnalytics";

const getPriorityBadgeClass = (priority: string) => {
  switch (priority.toUpperCase()) {
    case "HIGH":
    case "URGENT":
      return "bg-red-100 text-red-800 border-red-200";
    case "MEDIUM":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "LOW":
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

const getStatusBadgeClass = (status: string) => {
  switch (status.toUpperCase().replace(/_/g, " ")) {
    case "OPEN":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "IN PROGRESS":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "RESOLVED":
    case "CLOSED":
      return "bg-green-100 text-green-800 border-green-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

function formatResponseTime(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  return `${Math.round(hours * 10) / 10} hours`;
}

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function SupportDashboard() {
  const router = useRouter();
  const { stats, loading, error } = useTicketStats();
  const {
    tickets,
    loading: ticketsLoading,
    error: ticketsError,
  } = useRecentTickets(5);
  const { overview } = useAnalyticsOverview();
  const { stats: modStats } = useModerationStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading dashboard...</span>
      </div>
    );
  }

  if (error || !stats) {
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
      <div>
        <h1 className="text-2xl font-bold mb-1">Support Dashboard</h1>
        <p className="text-gray-600">
          Manage support tickets and user approvals
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tickets</CardTitle>
            <Ticket className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              {stats.open} currently open
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Open Tickets</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.open}</div>
            <p className="text-xs text-muted-foreground">Requires attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Resolved Today
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.resolvedToday}</div>
            <p className="text-xs text-muted-foreground">In the last 24h</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Response Time
            </CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatResponseTime(stats.avgResponseTime)}
            </div>
            <p className="text-xs text-muted-foreground">First reply average</p>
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
            <PressableRow
              onPress={() => router.push("/user-management/approvals")}
            >
              <UserCheck className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium">Pending Approvals</p>
                <p className="text-sm text-gray-600">
                  {overview ? `${overview.pendingApprovals} accounts` : "—"}
                </p>
              </div>
            </PressableRow>

            <PressableRow
              onPress={() => router.push("/user-management/flagged-accounts")}
            >
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <div>
                <p className="font-medium">Flagged Accounts</p>
                <p className="text-sm text-gray-600">
                  {modStats ? `${modStats.flags.total} accounts` : "—"}
                </p>
              </div>
            </PressableRow>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            {ticketsLoading ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground text-sm">
                  Loading tickets...
                </span>
              </div>
            ) : ticketsError ? (
              <div className="flex items-center justify-center p-8">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <span className="ml-2 text-red-500 text-sm">{ticketsError}</span>
              </div>
            ) : tickets.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground p-8">
                No tickets yet
              </p>
            ) : (
              <div className="space-y-4">
                {tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge
                          variant="secondary"
                          className={getPriorityBadgeClass(ticket.priority)}
                        >
                          {ticket.priority}
                        </Badge>
                        <Badge
                          variant="secondary"
                          className={getStatusBadgeClass(ticket.status)}
                        >
                          {ticket.status.replace(/_/g, " ")}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">{ticket.subject}</p>
                      <p className="text-xs text-gray-500">
                        {ticket.user?.email ?? ticket.userId} •{" "}
                        {formatTimestamp(ticket.createdAt)}
                      </p>
                    </div>
                    <PressableRow
                      className="border rounded-lg p-2"
                      onPress={() => router.push("/tickets")}
                    >
                      <div className="flex-1">
                        <p className="text-sm text-gray-600">Open ticket</p>
                      </div>
                    </PressableRow>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
