"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  TrendingUp,
  Target,
  Send,
  Mail,
  Phone,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useRouter } from "next/navigation";
import { useCampaignStats, useRecentCampaigns } from "@/hooks/useAnalytics";
import type { Campaign } from "@/lib/api/campaigns";

const getStatusBadgeClass = (status: string) => {
  switch (status.toUpperCase()) {
    case "RUNNING":
    case "ACTIVE":
      return "bg-green-100 text-green-800 border-green-200";
    case "COMPLETED":
      return "bg-blue-100 text-blue-800 border-blue-200";
    case "DRAFT":
    case "PAUSED":
      return "bg-gray-100 text-gray-800 border-gray-200";
    case "SCHEDULED":
      return "bg-orange-100 text-orange-800 border-orange-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function MarketingDashboard() {
  const router = useRouter();
  const { stats, loading, error } = useCampaignStats();
  const {
    campaigns,
    loading: campaignsLoading,
    error: campaignsError,
  } = useRecentCampaigns(5);
  const { total: runningTotal } = useRecentCampaigns(1, "RUNNING");
  const [selected, setSelected] = useState<Campaign | null>(null);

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
        <h1 className="text-2xl font-bold mb-1">Marketing Dashboard</h1>
        <p className="text-gray-600">
          Manage marketing campaigns and messaging
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Campaigns
            </CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">
              {runningTotal} currently running
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Messages Sent</CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.messagesSent.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Across all campaigns</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Response Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.responseRate}%</div>
            <p className="text-xs text-muted-foreground">Average response</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Leads Generated
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.leadsGenerated}</div>
            <p className="text-xs text-muted-foreground">Across all campaigns</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="font-medium">Create Email Campaign</p>
                  <p className="text-sm text-gray-600">Send targeted emails</p>
                </div>
              </div>
              <Button size="sm" onClick={() => router.push("/notifications")}>
                Create
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-green-600" />
                <div>
                  <p className="font-medium">Send SMS Campaign</p>
                  <p className="text-sm text-gray-600">Reach users via SMS</p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push("/notifications")}
              >
                Create
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Campaign Performance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Response Rate</span>
                <span className="text-lg font-bold">{stats.responseRate}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Running Campaigns</span>
                <span className="text-lg font-bold">{runningTotal}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium">Messages Sent</span>
                <span className="text-lg font-bold">
                  {stats.messagesSent.toLocaleString()}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Campaigns */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Campaigns</CardTitle>
        </CardHeader>
        <CardContent>
          {campaignsLoading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground text-sm">
                Loading campaigns...
              </span>
            </div>
          ) : campaignsError ? (
            <div className="flex items-center justify-center p-8">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <span className="ml-2 text-red-500 text-sm">{campaignsError}</span>
            </div>
          ) : campaigns.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground p-8">
              No campaigns yet
            </p>
          ) : (
            <div className="space-y-4">
              {campaigns.map((campaign) => (
                <div
                  key={campaign.id}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge
                        variant="secondary"
                        className={getStatusBadgeClass(campaign.status)}
                      >
                        {campaign.status}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        {campaign.type}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600">{campaign.name}</p>
                    <p className="text-xs text-gray-500">
                      Sent: {campaign.messagesSent} • Responses:{" "}
                      {Math.round(
                        (campaign.messagesSent * campaign.responseRate) / 100
                      )}{" "}
                      • {formatTimestamp(campaign.createdAt)}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelected(campaign)}
                  >
                    View
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={selected !== null} onOpenChange={() => setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.name}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3 text-sm">
              <div className="flex gap-2">
                <Badge
                  variant="secondary"
                  className={getStatusBadgeClass(selected.status)}
                >
                  {selected.status}
                </Badge>
                <Badge variant="outline">{selected.type}</Badge>
              </div>
              <p className="text-gray-600">{selected.content}</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-muted-foreground text-xs">Target role</p>
                  <p className="font-medium">{selected.targetRole ?? "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Messages sent</p>
                  <p className="font-medium">
                    {selected.messagesSent.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Response rate</p>
                  <p className="font-medium">{selected.responseRate}%</p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Leads</p>
                  <p className="font-medium">{selected.leadsGenerated}</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
