"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/components/ui/use-toast";
import { adminService } from "@/lib/api";
import {
  subscriptionService,
  type SubscriptionStatusFilter,
  type UserSubscription,
} from "@/lib/api/subscriptions";
import type { SubscriptionPlanWithRegions } from "@/lib/api/types";

function errMessage(err: unknown, fallback: string) {
  const m = (err as { response?: { data?: { message?: unknown } } })?.response
    ?.data?.message;
  if (Array.isArray(m)) return m.join(", ");
  return typeof m === "string" && m ? m : fallback;
}

const toDateInput = (iso: string) => iso.slice(0, 10);

export function subscriptionState(s: UserSubscription) {
  if (!s.isActive) return "cancelled";
  return new Date(s.expiresAt) > new Date() ? "active" : "expired";
}

const STATE_STYLES: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  expired: "bg-amber-100 text-amber-700",
  cancelled: "bg-gray-200 text-gray-700",
};

export function SubscriptionStateBadge({ sub }: { sub: UserSubscription }) {
  const state = subscriptionState(sub);
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${STATE_STYLES[state]}`}
    >
      {state}
    </span>
  );
}

export function GrantSubscriptionDialog({
  open,
  userId,
  onClose,
  onDone,
}: {
  open: boolean;
  userId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const [plans, setPlans] = useState<SubscriptionPlanWithRegions[]>([]);
  const [planId, setPlanId] = useState("");
  const [days, setDays] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPlanId("");
    setDays("");
    setNote("");
    setError(null);
    adminService
      .getSubscriptionPlans()
      .then((p) => setPlans((Array.isArray(p) ? p : []).filter((x) => x.isActive)))
      .catch((e) => setError(errMessage(e, "Could not load plans")));
  }, [open]);

  const submit = async () => {
    if (!planId) {
      setError("Choose a plan.");
      return;
    }
    const d = days.trim() ? Number(days) : undefined;
    if (d !== undefined && (!Number.isInteger(d) || d < 1)) {
      setError("Duration must be a whole number of days.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await subscriptionService.grant({
        userId,
        planId,
        durationDays: d,
        note: note.trim() || undefined,
      });
      toast({ title: "Subscription granted" });
      onDone();
      onClose();
    } catch (e) {
      setError(errMessage(e, "Could not grant the subscription."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Grant subscription</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="space-y-2">
            <Label>Plan</Label>
            <Select value={planId} onValueChange={setPlanId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a plan" />
              </SelectTrigger>
              <SelectContent>
                {plans.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} ({p.interval}
                    {p.role ? ` · ${p.role}` : ""})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="grant-days">Duration in days (optional)</Label>
            <Input
              id="grant-days"
              type="number"
              min={1}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              placeholder="Defaults to the plan interval"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="grant-note">Note (optional)</Label>
            <Textarea
              id="grant-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Any current active subscription is replaced. The user is notified
            and sees the plan in the mobile app.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Granting..." : "Grant"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EditSubscriptionDialog({
  sub,
  onClose,
  onDone,
}: {
  sub: UserSubscription | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const { toast } = useToast();
  const [expiresAt, setExpiresAt] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sub) return;
    setExpiresAt(toDateInput(sub.expiresAt));
    setIsActive(sub.isActive);
    setNote(sub.note ?? "");
    setError(null);
  }, [sub]);

  const submit = async () => {
    if (!sub) return;
    if (!expiresAt) {
      setError("Expiry date is required.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await subscriptionService.update(sub.id, {
        expiresAt: new Date(`${expiresAt}T23:59:59`).toISOString(),
        isActive,
        note,
      });
      toast({ title: "Subscription updated" });
      onDone();
      onClose();
    } catch (e) {
      setError(errMessage(e, "Could not update the subscription."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!sub} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit {sub?.plan.name} subscription</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="space-y-2">
            <Label htmlFor="edit-exp">Expires on</Label>
            <Input
              id="edit-exp"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label htmlFor="edit-active">Active</Label>
            <Switch
              id="edit-active"
              checked={isActive}
              onCheckedChange={setIsActive}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-note">Note</Label>
            <Textarea
              id="edit-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={saving}>
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function SubscribersTab() {
  const [rows, setRows] = useState<UserSubscription[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<SubscriptionStatusFilter>("all");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<UserSubscription | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await subscriptionService.list({
        page,
        limit: 15,
        status,
        search: debounced || undefined,
      });
      setRows(res.data);
      setTotal(res.total);
      setTotalPages(Math.max(1, res.totalPages));
    } catch (e) {
      setError(errMessage(e, "Failed to load subscriptions"));
    } finally {
      setLoading(false);
    }
  }, [page, status, debounced]);

  useEffect(() => {
    setLoading(true);
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by user email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v as SubscriptionStatusFilter);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="expired">Expired</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-sm text-muted-foreground ml-auto">
          To grant a plan, open a user in User Management.
        </p>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Started</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center">
                    <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="py-8 text-center text-muted-foreground"
                  >
                    No subscriptions found.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Link
                        href={`/user-management/${s.userId}`}
                        className="font-medium hover:underline"
                      >
                        {s.user?.name || s.user?.email || s.userId}
                      </Link>
                      {s.user?.name && (
                        <p className="text-xs text-muted-foreground">
                          {s.user.email}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>{s.plan.name}</TableCell>
                    <TableCell className="capitalize">
                      {s.source.toLowerCase()}
                    </TableCell>
                    <TableCell>
                      {new Date(s.startedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {new Date(s.expiresAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <SubscriptionStateBadge sub={s} />
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditing(s)}
                      >
                        Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {total} subscription{total === 1 ? "" : "s"}
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span>
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <EditSubscriptionDialog
        sub={editing}
        onClose={() => setEditing(null)}
        onDone={load}
      />
    </div>
  );
}

export function UserSubscriptionCard({
  userId,
  canManage,
}: {
  userId: string;
  canManage: boolean;
}) {
  const [subs, setSubs] = useState<UserSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [grantOpen, setGrantOpen] = useState(false);
  const [editing, setEditing] = useState<UserSubscription | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await subscriptionService.forUser(userId);
      setSubs(res.subscriptions);
    } catch {
      setSubs([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const current = subs.find((s) => subscriptionState(s) === "active");

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Subscription</p>
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : current ? (
              <p className="text-sm font-medium">
                {current.plan.name} · until{" "}
                {new Date(current.expiresAt).toLocaleDateString()}
              </p>
            ) : (
              <p className="text-sm">No active subscription</p>
            )}
          </div>
          {canManage && (
            <div className="flex gap-2">
              {current && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEditing(current)}
                >
                  Edit
                </Button>
              )}
              <Button size="sm" onClick={() => setGrantOpen(true)}>
                {current ? "Change plan" : "Grant plan"}
              </Button>
            </div>
          )}
        </div>
        {subs.length > 1 && (
          <ul className="space-y-1 text-xs text-muted-foreground">
            {subs.slice(0, 5).map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <SubscriptionStateBadge sub={s} />
                {s.plan.name} · {s.source.toLowerCase()} ·{" "}
                {new Date(s.startedAt).toLocaleDateString()} →{" "}
                {new Date(s.expiresAt).toLocaleDateString()}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      <GrantSubscriptionDialog
        open={grantOpen}
        userId={userId}
        onClose={() => setGrantOpen(false)}
        onDone={load}
      />
      <EditSubscriptionDialog
        sub={editing}
        onClose={() => setEditing(null)}
        onDone={load}
      />
    </Card>
  );
}
