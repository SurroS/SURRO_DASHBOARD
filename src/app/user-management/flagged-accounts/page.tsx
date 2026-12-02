"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Ban, Flag, Loader2, Shield } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import SuspendUserDialog from "@/components/moderation/SuspendUserDialog";
import {
  moderationService,
  moderationUserName,
  type Flag as FlagRecord,
  type FlagStats,
} from "@/lib/api/moderation";
import { subscribeRealtime } from "@/lib/realtime";

const SEVERITY_STYLE: Record<string, string> = {
  HIGH: "bg-red-100 text-red-800 border-red-200",
  MEDIUM: "bg-yellow-100 text-yellow-800 border-yellow-200",
  LOW: "bg-blue-100 text-blue-800 border-blue-200",
};

const STATUS_LABEL: Record<string, string> = {
  UNDER_INVESTIGATION: "Under investigation",
  REVIEW_REQUIRED: "Review required",
  RESOLVED: "Resolved",
};

type Filter = "open" | "resolved";
type Pending =
  | { kind: "resolve" | "escalate"; flag: FlagRecord }
  | null;

function FlaggedAccountsContent() {
  const router = useRouter();
  const { toast } = useToast();
  const [flags, setFlags] = useState<FlagRecord[]>([]);
  const [stats, setStats] = useState<FlagStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("open");
  const [pending, setPending] = useState<Pending>(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [suspendFlag, setSuspendFlag] = useState<FlagRecord | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, s] = await Promise.all([
        moderationService.getFlags({ limit: 100 }),
        moderationService.getFlagStats(),
      ]);
      setFlags(list.data);
      setStats(s);
      setError(null);
    } catch {
      setError("Could not load flagged accounts.");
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
      flags.filter((f) =>
        filter === "open" ? f.status !== "RESOLVED" : f.status === "RESOLVED"
      ),
    [flags, filter]
  );

  const submitNote = async () => {
    if (!pending || !note.trim() || saving) return;
    setSaving(true);
    try {
      if (pending.kind === "resolve") {
        await moderationService.resolveFlag(pending.flag.id, note.trim());
      } else {
        await moderationService.escalateFlag(pending.flag.id, note.trim());
      }
      toast({
        title: pending.kind === "resolve" ? "Flag resolved" : "Flag escalated",
      });
      setPending(null);
      setNote("");
      await load();
    } catch {
      toast({
        title: "Action failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Flagged Accounts</h1>
        <p className="text-sm text-muted-foreground">
          Accounts flagged by admins or reported by users in the mobile app.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Open flags", value: stats?.open, icon: Flag },
          { label: "High severity", value: stats?.high, icon: AlertTriangle },
          { label: "Medium severity", value: stats?.medium, icon: Shield },
          { label: "Low severity", value: stats?.low, icon: Shield },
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
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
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
              No {filter} flags.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Severity</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Flagged</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((f) => (
                  <TableRow key={f.id}>
                    <TableCell>
                      <button
                        className="text-left hover:underline"
                        onClick={() =>
                          router.push(`/user-management/${f.userId}`)
                        }
                      >
                        <div className="font-medium">
                          {moderationUserName(f.user)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {f.user?.email ?? "—"} · {f.user?.role ?? ""}
                        </div>
                      </button>
                      {f.user?.isSuspended && (
                        <Badge
                          variant="secondary"
                          className="mt-1 bg-red-100 text-red-800 border-red-200"
                        >
                          Suspended
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <p className="line-clamp-2">{f.reason}</p>
                      {(f.user?.reportsReceived ?? []).slice(0, 3).map((r) => (
                        <p
                          key={r.id}
                          className="text-xs text-muted-foreground"
                        >
                          • {r.reason}
                          {r.reporter?.name || r.reporter?.email
                            ? ` — ${r.reporter?.name ?? r.reporter?.email}`
                            : ""}
                        </p>
                      ))}
                      {f.resolution && (
                        <p className="mt-1 text-xs text-green-700">
                          Resolution: {f.resolution}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={SEVERITY_STYLE[f.severity]}
                      >
                        {f.severity}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {f.source === "REPORT"
                        ? `User reports (${f.reportCount ?? 0})`
                        : "Admin"}
                    </TableCell>
                    <TableCell>
                      {STATUS_LABEL[f.status] ?? f.status}
                    </TableCell>
                    <TableCell>
                      {new Date(f.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      {f.status !== "RESOLVED" && (
                        <div className="flex justify-end gap-2">
                          {!f.user?.isSuspended && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setSuspendFlag(f)}
                            >
                              <Ban className="mr-1 h-3 w-3" />
                              Suspend
                            </Button>
                          )}
                          {f.status !== "REVIEW_REQUIRED" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setNote("");
                                setPending({ kind: "escalate", flag: f });
                              }}
                            >
                              Escalate
                            </Button>
                          )}
                          <Button
                            size="sm"
                            onClick={() => {
                              setNote("");
                              setPending({ kind: "resolve", flag: f });
                            }}
                          >
                            Resolve
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={pending !== null}
        onOpenChange={(o) => {
          if (!o) setPending(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {pending?.kind === "resolve" ? "Resolve flag" : "Escalate flag"}
            </DialogTitle>
            <DialogDescription>
              {pending?.kind === "resolve"
                ? "Record the outcome. Users who reported this account are notified."
                : "Explain why this needs senior review."}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={4}
            placeholder={
              pending?.kind === "resolve" ? "Resolution..." : "Reason..."
            }
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button onClick={submitNote} disabled={saving || !note.trim()}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {suspendFlag && (
        <SuspendUserDialog
          open
          onOpenChange={(o) => {
            if (!o) setSuspendFlag(null);
          }}
          userId={suspendFlag.userId}
          userName={moderationUserName(suspendFlag.user)}
          defaultReason={suspendFlag.reason}
          onSuspended={() => {
            setSuspendFlag(null);
            load();
          }}
        />
      )}
    </div>
  );
}

export default function FlaggedAccountsPage() {
  return (
    <ProtectedRoute>
      <RouteGuard>
        <MainLayout>
          <FlaggedAccountsContent />
        </MainLayout>
      </RouteGuard>
    </ProtectedRoute>
  );
}
