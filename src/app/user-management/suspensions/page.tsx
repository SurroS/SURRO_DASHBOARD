"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/use-toast";
import ProtectedRoute from "@/components/ProtectedRoute";
import RouteGuard from "@/components/RouteGuard";
import MainLayout from "@/layouts/MainLayout";
import {
  moderationService,
  moderationUserName,
  type Suspension,
  type SuspensionStats,
} from "@/lib/api/moderation";
import { subscribeRealtime } from "@/lib/realtime";

type Filter = "ACTIVE" | "LIFTED";

function SuspensionsContent() {
  const router = useRouter();
  const { toast } = useToast();
  const [items, setItems] = useState<Suspension[]>([]);
  const [stats, setStats] = useState<SuspensionStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("ACTIVE");
  const [liftingId, setLiftingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, s] = await Promise.all([
        moderationService.getSuspensions({ limit: 100 }),
        moderationService.getSuspensionStats(),
      ]);
      setItems(list.data);
      setStats(s);
      setError(null);
    } catch {
      setError("Could not load suspensions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const unsubscribe = subscribeRealtime(["moderation_update"], () => {
      load();
    });
    const timer = setInterval(load, 60000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [load]);

  const visible = useMemo(
    () =>
      items.filter((s) =>
        filter === "ACTIVE" ? s.status !== "LIFTED" : s.status === "LIFTED"
      ),
    [items, filter]
  );

  const lift = async (s: Suspension) => {
    if (liftingId) return;
    setLiftingId(s.id);
    try {
      await moderationService.liftSuspension(s.id);
      toast({
        title: "Account reinstated",
        description: `${moderationUserName(s.user)} was notified.`,
      });
      await load();
    } catch {
      toast({
        title: "Could not reinstate",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setLiftingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Suspensions</h1>
        <p className="text-sm text-muted-foreground">
          Suspended users are signed out and blocked from logging in. To
          suspend someone, open their profile in User Management or use a
          flagged account.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: "Active", value: stats?.active, icon: Ban },
          { label: "Pending review", value: stats?.pending, icon: Clock },
          { label: "Lifted", value: stats?.lifted, icon: CheckCircle2 },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <p className="text-2xl font-bold">{s.value ?? "—"}</p>
              </div>
              <s.icon className="h-6 w-6 text-muted-foreground" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
        <TabsList>
          <TabsTrigger value="ACTIVE">Active</TabsTrigger>
          <TabsTrigger value="LIFTED">Lifted</TabsTrigger>
        </TabsList>
      </Tabs>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center p-10 text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Loading...
            </div>
          ) : error ? (
            <div className="p-10 text-center text-red-600">{error}</div>
          ) : visible.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">
              No {filter === "ACTIVE" ? "active" : "lifted"} suspensions.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Suspended</TableHead>
                  <TableHead>Ends</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <button
                        className="text-left hover:underline"
                        onClick={() =>
                          router.push(`/user-management/${s.userId}`)
                        }
                      >
                        <div className="font-medium">
                          {moderationUserName(s.user)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {s.user?.email ?? "—"} · {s.user?.role ?? ""}
                        </div>
                      </button>
                    </TableCell>
                    <TableCell className="max-w-xs">{s.reason}</TableCell>
                    <TableCell>
                      {new Date(s.suspendedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {s.status === "LIFTED" ? (
                        <Badge variant="secondary">
                          Lifted
                          {s.liftedAt
                            ? ` ${new Date(s.liftedAt).toLocaleDateString()}`
                            : ""}
                        </Badge>
                      ) : s.endsAt ? (
                        new Date(s.endsAt).toLocaleDateString()
                      ) : (
                        <Badge
                          variant="secondary"
                          className="bg-red-100 text-red-800 border-red-200"
                        >
                          Indefinite
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {s.status !== "LIFTED" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={liftingId !== null}
                          onClick={() => lift(s)}
                        >
                          {liftingId === s.id && (
                            <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                          )}
                          Reinstate
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function SuspensionsPage() {
  return (
    <ProtectedRoute>
      <RouteGuard>
        <MainLayout>
          <SuspensionsContent />
        </MainLayout>
      </RouteGuard>
    </ProtectedRoute>
  );
}
