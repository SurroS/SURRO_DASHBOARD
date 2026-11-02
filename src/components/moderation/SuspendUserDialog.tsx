"use client";

import { useEffect, useState } from "react";
import { Loader2, Ban } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import { moderationService } from "@/lib/api/moderation";

interface SuspendUserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  userName: string;
  defaultReason?: string;
  onSuspended?: () => void;
}

export default function SuspendUserDialog({
  open,
  onOpenChange,
  userId,
  userName,
  defaultReason = "",
  onSuspended,
}: SuspendUserDialogProps) {
  const { toast } = useToast();
  const [reason, setReason] = useState(defaultReason);
  const [days, setDays] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setReason(defaultReason);
      setDays("");
    }
  }, [open, defaultReason]);

  const parsedDays = days.trim() === "" ? undefined : Number(days);
  const daysInvalid =
    parsedDays !== undefined &&
    (!Number.isInteger(parsedDays) || parsedDays < 1);

  const handleSubmit = async () => {
    if (!reason.trim() || daysInvalid || saving) return;
    setSaving(true);
    try {
      await moderationService.createSuspension({
        userId,
        reason: reason.trim(),
        duration: parsedDays,
      });
      toast({
        title: "Account suspended",
        description: `${userName} has been signed out and notified.`,
      });
      onOpenChange(false);
      onSuspended?.();
    } catch (err) {
      const message =
        (err as { response?: { data?: { message?: string | string[] } } })
          ?.response?.data?.message ?? "Could not suspend this account.";
      toast({
        title: "Suspension failed",
        description: Array.isArray(message) ? message.join(", ") : message,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Suspend {userName}</DialogTitle>
          <DialogDescription>
            They are signed out immediately and cannot log in until the
            suspension ends or an admin reinstates them. The reason is shown to
            the user.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          placeholder="Reason for suspension..."
          aria-label="Suspension reason"
        />
        <div className="space-y-1">
          <label className="text-sm font-medium" htmlFor="suspend-days">
            Duration in days (leave empty for indefinite)
          </label>
          <Input
            id="suspend-days"
            type="number"
            min={1}
            value={days}
            onChange={(e) => setDays(e.target.value)}
            placeholder="e.g. 7"
          />
          {daysInvalid && (
            <p className="text-xs text-red-600">
              Enter a whole number of days, 1 or more.
            </p>
          )}
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleSubmit}
            disabled={saving || !reason.trim() || daysInvalid}
          >
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Ban className="mr-2 h-4 w-4" />
            )}
            Suspend
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
