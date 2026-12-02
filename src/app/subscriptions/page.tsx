"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { X, Loader2, AlertCircle, Plus, Pencil, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import ProtectedRoute from "@/components/ProtectedRoute";
import MainLayout from "@/layouts/MainLayout";
import { useAuth } from "@/lib/auth";
import { adminService } from "@/lib/api";
import { useToast } from "@/components/ui/use-toast";
import type { SubscriptionPlanWithRegions, PlanFeature } from "@/lib/api/types";
import { SubscribersTab } from "@/components/subscriptions/SubscriptionManager";

function getPlanErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "response" in err) {
    const message = (err as { response?: { data?: { message?: unknown } } })
      .response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
    if (Array.isArray(message) && message.length > 0)
      return message.join(", ");
  }
  if (err instanceof Error && err.message.trim()) return err.message;
  return fallback;
}

interface PlanFormState {
  name: string;
  description: string;
  role: string;
  interval: string;
  intervalCount: string;
  isActive: boolean;
  productId: string;
  features: { key: string; label: string; enabled: boolean }[];
  regions: { region: string; currency: string; price: string }[];
}

const emptyPlanForm = (): PlanFormState => ({
  name: "",
  description: "",
  role: "",
  interval: "MONTHLY",
  intervalCount: "1",
  isActive: true,
  productId: "",
  features: [],
  regions: [{ region: "", currency: "", price: "" }],
});

function PlanFormDialog({
  open,
  mode,
  initialPlan,
  saving,
  serverError,
  onClose,
  onSubmit,
}: {
  open: boolean;
  mode: "create" | "edit";
  initialPlan: SubscriptionPlanWithRegions | null;
  saving: boolean;
  serverError: string | null;
  onClose: () => void;
  onSubmit: (form: PlanFormState) => void;
}) {
  const [form, setForm] = useState<PlanFormState>(emptyPlanForm());
  const [formError, setFormError] = useState<string | null>(null);

  // Reset the form whenever the dialog opens or the target plan changes.
  useEffect(() => {
    if (!open) return;
    setFormError(null);
    if (mode === "edit" && initialPlan) {
      setForm({
        name: initialPlan.name ?? "",
        description: initialPlan.description ?? "",
        role: initialPlan.role ?? "",
        interval: initialPlan.interval ?? "",
        intervalCount:
          initialPlan.intervalCount !== null &&
          initialPlan.intervalCount !== undefined
            ? String(initialPlan.intervalCount)
            : "1",
        isActive: initialPlan.isActive,
        productId: initialPlan.productId ?? "",
        features: (initialPlan.features ?? []).map((f: PlanFeature) => ({
          key: f.key,
          label: f.label,
          enabled: f.enabled,
        })),
        regions: (initialPlan.regions ?? []).map((r) => ({
          region: r.region,
          currency: r.currency,
          price: String(r.price),
        })),
      });
    } else {
      setForm(emptyPlanForm());
    }
  }, [open, mode, initialPlan]);

  const set = (patch: Partial<PlanFormState>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  const handleSubmit = () => {
    if (!form.name.trim() || !form.interval.trim() || !form.productId.trim()) {
      setFormError("Name, interval and product ID are required.");
      return;
    }
    const intervalCount = Number(form.intervalCount);
    if (!Number.isFinite(intervalCount) || intervalCount < 1) {
      setFormError("Interval count must be a number of 1 or more.");
      return;
    }
    const interval = form.interval.trim().toUpperCase();
    if (interval !== "MONTHLY" && interval !== "YEARLY") {
      setFormError("Interval must be Monthly or Yearly.");
      return;
    }
    {
      const regions = form.regions.filter(
        (r) => r.region.trim() || r.currency.trim() || r.price.trim()
      );
      if (regions.length === 0) {
        setFormError("Add at least one region with currency and price.");
        return;
      }
      for (const r of regions) {
        if (!r.region.trim() || !r.currency.trim()) {
          setFormError("Each region needs a name and a currency.");
          return;
        }
        const price = Number(r.price);
        if (!Number.isFinite(price) || price < 0) {
          setFormError(`Price for "${r.region || "region"}" must be 0 or more.`);
          return;
        }
      }
      for (const f of form.features) {
        if ((f.key.trim() || f.label.trim()) && (!f.key.trim() || !f.label.trim())) {
          setFormError("Each feature needs both a key and a label.");
          return;
        }
      }
    }
    setFormError(null);
    onSubmit(form);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !saving) onClose(); }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Create plan" : `Edit ${initialPlan?.name ?? "plan"}`}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {(formError || serverError) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              <p>{formError ?? serverError}</p>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="plan-name">Name *</Label>
              <Input
                id="plan-name"
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="e.g. Surrogate Premium"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="plan-product">Product ID *</Label>
              <Input
                id="plan-product"
                value={form.productId}
                onChange={(e) => set({ productId: e.target.value })}
                placeholder="Stripe/Apple product id"
                disabled={mode === "edit"}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="plan-interval">Interval *</Label>
              <Select
                value={form.interval.toUpperCase()}
                onValueChange={(v) => set({ interval: v })}
              >
                <SelectTrigger id="plan-interval">
                  <SelectValue placeholder="Select interval" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MONTHLY">Monthly</SelectItem>
                  <SelectItem value="YEARLY">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="plan-count">Interval count</Label>
              <Input
                id="plan-count"
                type="number"
                min={1}
                value={form.intervalCount}
                onChange={(e) => set({ intervalCount: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="plan-role">Role</Label>
              <Select
                value={form.role.toUpperCase() || "ALL"}
                onValueChange={(v) => set({ role: v === "ALL" ? "" : v })}
              >
                <SelectTrigger id="plan-role">
                  <SelectValue placeholder="All roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All roles</SelectItem>
                  <SelectItem value="AGENT">Agents</SelectItem>
                  <SelectItem value="SURROGATE">Surrogates</SelectItem>
                  <SelectItem value="INTENDED_PARENT">Intended parents</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2 pb-2">
              <Checkbox
                id="plan-active"
                checked={form.isActive}
                onCheckedChange={(v) => set({ isActive: v === true })}
              />
              <Label htmlFor="plan-active">Active</Label>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="plan-desc">Description</Label>
            <Textarea
              id="plan-desc"
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="What does this plan include?"
            />
          </div>

          {(
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Features</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      set({
                        features: [
                          ...form.features,
                          { key: "", label: "", enabled: true },
                        ],
                      })
                    }
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add feature
                  </Button>
                </div>
                {form.features.length === 0 && (
                  <p className="text-sm text-muted-foreground">No features yet.</p>
                )}
                {form.features.map((f, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      placeholder="key (e.g. priority_matching)"
                      value={f.key}
                      onChange={(e) => {
                        const features = [...form.features];
                        features[i] = { ...f, key: e.target.value };
                        set({ features });
                      }}
                    />
                    <Input
                      placeholder="Label"
                      value={f.label}
                      onChange={(e) => {
                        const features = [...form.features];
                        features[i] = { ...f, label: e.target.value };
                        set({ features });
                      }}
                    />
                    <div className="flex items-center gap-1 shrink-0">
                      <Checkbox
                        checked={f.enabled}
                        onCheckedChange={(v) => {
                          const features = [...form.features];
                          features[i] = { ...f, enabled: v === true };
                          set({ features });
                        }}
                        aria-label="Feature enabled"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        set({ features: form.features.filter((_, j) => j !== i) })
                      }
                      aria-label="Remove feature"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Regions &amp; pricing *</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      set({
                        regions: [
                          ...form.regions,
                          { region: "", currency: "", price: "" },
                        ],
                      })
                    }
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add region
                  </Button>
                </div>
                {form.regions.map((r, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input
                      placeholder="Region"
                      value={r.region}
                      onChange={(e) => {
                        const regions = [...form.regions];
                        regions[i] = { ...r, region: e.target.value };
                        set({ regions });
                      }}
                    />
                    <Input
                      placeholder="Currency (e.g. NGN)"
                      value={r.currency}
                      onChange={(e) => {
                        const regions = [...form.regions];
                        regions[i] = { ...r, currency: e.target.value };
                        set({ regions });
                      }}
                    />
                    <Input
                      placeholder="Price"
                      type="number"
                      min={0}
                      value={r.price}
                      onChange={(e) => {
                        const regions = [...form.regions];
                        regions[i] = { ...r, price: e.target.value };
                        set({ regions });
                      }}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={form.regions.length === 1}
                      onClick={() =>
                        set({ regions: form.regions.filter((_, j) => j !== i) })
                      }
                      aria-label="Remove region"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving
              ? "Saving..."
              : mode === "create"
                ? "Create plan"
                : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SubscriptionsContent() {
  const [activeTab, setActiveTab] = useState("overview");
  const [plans, setPlans] = useState<SubscriptionPlanWithRegions[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);
  // F14: create/edit/delete dialog state. Update only sends fields the
  // service supports; regions/features are create-only.
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [editingPlan, setEditingPlan] =
    useState<SubscriptionPlanWithRegions | null>(null);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<SubscriptionPlanWithRegions | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();
  const { hasPermission } = useAuth();
  const canManagePlans = hasPermission("subscriptions.manage");

  const fetchPlans = useCallback(async () => {
    setPlansLoading(true);
    setPlansError(null);
    try {
      const data = await adminService.getSubscriptionPlans();
      setPlans(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setPlansError(getPlanErrorMessage(err, "Failed to load plans"));
    } finally {
      setPlansLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  const openCreate = () => {
    setDialogMode("create");
    setEditingPlan(null);
    setDialogError(null);
    setDialogOpen(true);
  };

  const openEdit = (plan: SubscriptionPlanWithRegions) => {
    setDialogMode("edit");
    setEditingPlan(plan);
    setDialogError(null);
    setDialogOpen(true);
  };

  const handleDialogSubmit = async (form: PlanFormState) => {
    setSaving(true);
    setDialogError(null);
    try {
      if (dialogMode === "create") {
        await adminService.createSubscriptionPlan({
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          role: form.role.trim().toUpperCase() || undefined,
          interval: form.interval.trim().toUpperCase(),
          intervalCount: Number(form.intervalCount),
          isActive: form.isActive,
          productId: form.productId.trim(),
          features: form.features
            .filter((f) => f.key.trim() && f.label.trim())
            .map((f) => ({
              key: f.key.trim(),
              label: f.label.trim(),
              enabled: f.enabled,
            })),
          regions: form.regions
            .filter((r) => r.region.trim() || r.currency.trim() || r.price.trim())
            .map((r) => ({
              region: r.region.trim().toUpperCase(),
              currency: r.currency.trim().toUpperCase(),
              price: Number(r.price),
            })),
        });
        toast({ title: "Plan created", description: `${form.name.trim()} is now listed.` });
      } else if (editingPlan) {
        await adminService.updateSubscriptionPlan(editingPlan.id, {
          name: form.name.trim(),
          description: form.description.trim() || undefined,
          role: form.role.trim().toUpperCase() || undefined,
          interval: form.interval.trim().toUpperCase(),
          intervalCount: Number(form.intervalCount),
          isActive: form.isActive,
          features: form.features
            .filter((f) => f.key.trim() && f.label.trim())
            .map((f) => ({
              key: f.key.trim(),
              label: f.label.trim(),
              enabled: f.enabled,
            })),
          regions: form.regions
            .filter((r) => r.region.trim() || r.currency.trim() || r.price.trim())
            .map((r) => ({
              region: r.region.trim().toUpperCase(),
              currency: r.currency.trim().toUpperCase(),
              price: Number(r.price),
            })),
        });
        toast({ title: "Plan updated", description: `${form.name.trim()} saved.` });
      }
      setDialogOpen(false);
      setEditingPlan(null);
      fetchPlans();
    } catch (err: unknown) {
      setDialogError(getPlanErrorMessage(err, "Could not save the plan. No changes were applied."));
    } finally {
      setSaving(false);
    }
  };

  // F14: deletion failure preserves the visible plan and reports the error.
  const handleDeletePlan = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await adminService.deleteSubscriptionPlan(deleteTarget.id);
      toast({ title: "Plan deleted", description: `${deleteTarget.name} removed.` });
      setDeleteTarget(null);
      fetchPlans();
    } catch (err: unknown) {
      toast({
        title: "Deletion failed",
        description: getPlanErrorMessage(err, "Could not delete this plan. It is unchanged."),
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const subscriptionStats = [
    { label: "Total plans", value: String(plans.length) },
    { label: "Active", value: String(plans.filter((p) => p.isActive).length) },
    { label: "Inactive", value: String(plans.filter((p) => !p.isActive).length) },
    { label: "Total regions", value: String(plans.reduce((acc, p) => acc + (p.regions?.length || 0), 0)) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1">Subscriptions</h1>
        <p className="text-muted-foreground">Manage plans and user subscriptions</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 border-b">
        <Button
          variant="ghost"
          className={`rounded-none border-b-2 ${
            activeTab === "overview"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground"
          }`}
          onClick={() => setActiveTab("overview")}
        >
          Overview
        </Button>
        <Button
          variant="ghost"
          className={`rounded-none border-b-2 ${
            activeTab === "subscribers"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground"
          }`}
          onClick={() => setActiveTab("subscribers")}
        >
          Subscribers
        </Button>
      </div>

      {/* Overview Tab */}
      {activeTab === "overview" && (
        <>
          <div className="flex items-center justify-between">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 flex-1">
              {subscriptionStats.map((stat, index) => (
                <div key={index} className="text-center">
                  <p className="text-sm text-muted-foreground mb-1">
                    {stat.label}
                  </p>
                  <p className="text-3xl font-bold">{stat.value}</p>
                </div>
              ))}
            </div>
            {canManagePlans && (
              <Button onClick={openCreate} className="ml-4 shrink-0">
                <Plus className="h-4 w-4 mr-2" /> New Plan
              </Button>
            )}
          </div>

          {/* Subscription Plans */}
          {plansLoading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Loading plans...</span>
            </div>
          ) : plansError ? (
            <div className="flex items-center justify-center gap-4 p-12">
              <div className="flex items-center">
                <AlertCircle className="h-6 w-6 text-red-500" />
                <span className="ml-2 text-red-500">{plansError}</span>
              </div>
              <Button variant="outline" size="sm" onClick={fetchPlans}>
                Retry
              </Button>
            </div>
          ) : plans.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 p-12">
              <span className="text-muted-foreground">No subscription plans found</span>
              {canManagePlans && (
                <Button onClick={openCreate}>
                  <Plus className="h-4 w-4 mr-2" /> Create the first plan
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {plans.map((plan) => (
                <Card key={plan.id} className="p-6">
                  <CardContent className="p-0">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <Badge
                          variant="secondary"
                          className="bg-primary text-primary-foreground"
                        >
                          {plan.name}
                        </Badge>
                        <Badge
                          variant={plan.isActive ? "default" : "secondary"}
                          className={plan.isActive ? "bg-green-100 text-green-800" : ""}
                        >
                          {plan.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      {/* F14: show every returned field — description, role,
                          interval count and features were previously hidden. */}
                      {plan.description && (
                        <p className="text-sm text-muted-foreground">{plan.description}</p>
                      )}
                      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                        <span className="rounded bg-muted px-2 py-1">
                          Every {plan.intervalCount ?? 1} {plan.interval}
                        </span>
                        {plan.role && (
                          <span className="rounded bg-muted px-2 py-1">
                            {plan.role}
                          </span>
                        )}
                      </div>
                      {plan.features && plan.features.length > 0 && (
                        <ul className="space-y-1 text-sm">
                          {plan.features.map((f) => (
                            <li
                              key={f.id ?? f.key}
                              className="flex items-center gap-2"
                            >
                              <span
                                className={
                                  f.enabled ? "text-green-600" : "text-muted-foreground"
                                }
                              >
                                {f.enabled ? "✓" : "–"}
                              </span>
                              <span
                                className={
                                  f.enabled ? "" : "text-muted-foreground line-through"
                                }
                              >
                                {f.label}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div>
                        {plan.regions && plan.regions.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {plan.regions.map((region) => (
                              <div key={region.id} className="flex justify-between text-sm">
                                <span className="text-muted-foreground">{region.region}</span>
                                <span className="font-medium">
                                  {region.symbol ?? region.currency} {region.price.toLocaleString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      {canManagePlans && (
                        <div className="flex gap-2 pt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEdit(plan)}
                          >
                            <Pencil className="h-3 w-3 mr-1" /> Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-red-600"
                            onClick={() => setDeleteTarget(plan)}
                          >
                            <Trash2 className="h-3 w-3 mr-1" /> Delete
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <PlanFormDialog
            open={dialogOpen}
            mode={dialogMode}
            initialPlan={editingPlan}
            saving={saving}
            serverError={dialogError}
            onClose={() => {
              if (!saving) {
                setDialogOpen(false);
                setEditingPlan(null);
                setDialogError(null);
              }
            }}
            onSubmit={handleDialogSubmit}
          />

          <AlertDialog
            open={deleteTarget !== null}
            onOpenChange={(open) => {
              if (!open && !deleting) setDeleteTarget(null);
            }}
          >
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {deleteTarget?.name}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently removes the plan and its pricing. This
                  action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeletePlan} disabled={deleting}>
                  {deleting ? "Deleting..." : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}

      {activeTab === "subscribers" && <SubscribersTab />}
    </div>
  );
}

export default function SubscriptionsPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <SubscriptionsContent />
      </MainLayout>
    </ProtectedRoute>
  );
}
