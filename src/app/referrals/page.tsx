"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Loader2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import ProtectedRoute from "@/components/ProtectedRoute";
import MainLayout from "@/layouts/MainLayout";
import { referralService } from "@/lib/api";
import type {
  Referral,
  ReferralCampaign,
  ReferralStats,
  ReferralStatus,
} from "@/lib/api";
import { subscribeRealtime } from "@/lib/realtime";

const STATUS_STYLE: Record<ReferralStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  QUALIFIED: "bg-blue-100 text-blue-800",
  REWARDED: "bg-green-100 text-green-800",
  INVALID: "bg-red-100 text-red-800",
};

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-2xl font-semibold">{value}</p>
      </CardContent>
    </Card>
  );
}

function ReferralsContent() {
  const router = useRouter();
  const { toast } = useToast();
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [campaigns, setCampaigns] = useState<ReferralCampaign[]>([]);
  const [status, setStatus] = useState<ReferralStatus | "ALL">("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [s, r, c] = await Promise.all([
        referralService.stats(),
        referralService.list({
          page,
          limit: 15,
          status: status === "ALL" ? undefined : status,
        }),
        referralService.campaigns({ limit: 50 }),
      ]);
      setStats(s);
      setReferrals(r.data);
      setTotalPages(r.totalPages || 1);
      setCampaigns(c.data);
    } catch {
      toast({
        title: "Error",
        description: "Failed to load referrals",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [page, status, toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => subscribeRealtime(["referral_update"], load), [load]);

  const setReferralStatus = async (id: string, next: ReferralStatus) => {
    try {
      await referralService.update(id, { status: next });
      toast({ title: `Marked ${next.toLowerCase()}` });
      load();
    } catch {
      toast({
        title: "Error",
        description: "Update failed",
        variant: "destructive",
      });
    }
  };

  const toggleCampaign = async (c: ReferralCampaign) => {
    try {
      await referralService.setCampaignActive(c.id, !c.isActive);
      load();
    } catch {
      toast({
        title: "Error",
        description: "Update failed",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Referrals</h1>
        <Button onClick={() => router.push("/referrals/create-campaign")}>
          <Plus className="mr-2 h-4 w-4" /> New campaign
        </Button>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          <Metric label="Total referrals" value={stats.total} />
          <Metric label="Pending" value={stats.pending} />
          <Metric label="Qualified" value={stats.qualified} />
          <Metric label="Rewarded" value={stats.rewarded} />
          <Metric
            label="Rewards paid"
            value={`${stats.rewardCurrency ?? ""} ${Number(
              stats.totalRewardsPaid ?? 0,
            ).toLocaleString()}`}
          />
        </div>
      )}

      <Tabs defaultValue="referrals">
        <TabsList>
          <TabsTrigger value="referrals">Referrals</TabsTrigger>
          <TabsTrigger value="top">Top referrers</TabsTrigger>
          <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
        </TabsList>

        <TabsContent value="referrals" className="space-y-3">
          <Select
            value={status}
            onValueChange={(v) => {
              setPage(1);
              setStatus(v as ReferralStatus | "ALL");
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["ALL", "PENDING", "QUALIFIED", "REWARDED", "INVALID"].map(
                (s) => (
                  <SelectItem key={s} value={s}>
                    {s === "ALL" ? "All statuses" : s}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Referrer</TableHead>
                <TableHead>Referred user</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Date</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {referrals.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    No referrals
                  </TableCell>
                </TableRow>
              )}
              {referrals.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.referrer.name || r.referrer.email}</TableCell>
                  <TableCell>
                    {r.referredUser.name || r.referredUser.email}
                  </TableCell>
                  <TableCell>
                    <Badge className={STATUS_STYLE[r.status]}>{r.status}</Badge>
                  </TableCell>
                  <TableCell>{r.qualifyingEvent || "—"}</TableCell>
                  <TableCell>
                    {new Date(r.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="space-x-2 text-right">
                    {r.status === "PENDING" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setReferralStatus(r.id, "QUALIFIED")}
                      >
                        Mark qualified
                      </Button>
                    )}
                    {r.status !== "REWARDED" && r.status !== "INVALID" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setReferralStatus(r.id, "INVALID")}
                      >
                        Invalidate
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex items-center justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </Button>
            <span className="text-sm">
              {page} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="top">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Referrals</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(stats?.topReferrers ?? []).map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{t.name}</TableCell>
                  <TableCell>{t.email}</TableCell>
                  <TableCell>{t.referrals}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>

        <TabsContent value="campaigns">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No campaigns
                  </TableCell>
                </TableRow>
              )}
              {campaigns.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.name}</TableCell>
                  <TableCell>{c.type}</TableCell>
                  <TableCell>{c.budget ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={c.isActive ? "default" : "secondary"}>
                      {c.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleCampaign(c)}
                    >
                      {c.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default function ReferralsPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <ReferralsContent />
      </MainLayout>
    </ProtectedRoute>
  );
}
