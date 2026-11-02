"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import ProtectedRoute from "@/components/ProtectedRoute";
import MainLayout from "@/layouts/MainLayout";
import { referralService } from "@/lib/api";

function CreateCampaignContent() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [type, setType] = useState("USER_REFERRAL");
  const [budget, setBudget] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "Please enter a campaign title",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      await referralService.createCampaign({
        name: name.trim(),
        type: type.trim() || "USER_REFERRAL",
        budget: budget ? Number(budget) : undefined,
        targetAudience: targetAudience.trim() || undefined,
      });
      toast({ title: "Campaign created" });
      router.push("/referrals");
    } catch (e: unknown) {
      const msg =
        (e as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Could not create campaign";
      toast({ title: "Error", description: msg, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold">Create A Campaign</h1>
      <div className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="campaign-title">Campaign title</Label>
          <Input
            id="campaign-title"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="campaign-type">Type</Label>
          <Input
            id="campaign-type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="campaign-budget">Budget (optional)</Label>
          <Input
            id="campaign-budget"
            type="number"
            min={0}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="campaign-audience">Target audience (optional)</Label>
          <Textarea
            id="campaign-audience"
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            className="min-h-24 resize-none"
          />
        </div>
        <div className="flex justify-end gap-2 pt-6">
          <Button variant="outline" onClick={() => router.push("/referrals")}>
            Back to referrals
          </Button>
          <Button onClick={submit} disabled={saving} className="px-8">
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create campaign
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function CreateCampaignPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <CreateCampaignContent />
      </MainLayout>
    </ProtectedRoute>
  );
}
