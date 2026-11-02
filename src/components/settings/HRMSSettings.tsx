"use client";

import { useAuth } from "@/lib/auth";
import { authService } from "@/lib/api/auth";
import { notificationService } from "@/lib/api/notifications";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";
import { useState, useEffect } from "react";
import { Loader2, AlertCircle } from "lucide-react";

function getSettingsErrorMessage(err: unknown, fallback: string): string {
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

export default function HRMSSettings() {
  const { user } = useAuth();
  const { toast } = useToast();

  // Notification channel preferences (server-backed).
  const [prefs, setPrefs] = useState({
    emailNotification: false,
    smsNotification: false,
    pushNotification: false,
  });
  const [prefsLoading, setPrefsLoading] = useState(true);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsError, setPrefsError] = useState<string | null>(null);

  // Reminder preferences (server GET returns an array; PATCH one object).
  const [reminders, setReminders] = useState({
    emailReminder: false,
    smsReminder: false,
    pushReminder: false,
  });
  const [remindersLoading, setRemindersLoading] = useState(true);
  const [remindersSaving, setRemindersSaving] = useState(false);
  const [remindersError, setRemindersError] = useState<string | null>(null);

  // Change password (POST /auth/change-password).
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setPrefsLoading(true);
      setPrefsError(null);
      try {
        const data = await notificationService.getPreferences();
        if (!cancelled) {
          setPrefs({
            emailNotification: data.emailNotification,
            smsNotification: data.smsNotification,
            pushNotification: data.pushNotification,
          });
        }
      } catch (err: unknown) {
        if (!cancelled)
          setPrefsError(
            getSettingsErrorMessage(err, "Could not load notification preferences.")
          );
      } finally {
        if (!cancelled) setPrefsLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setRemindersLoading(true);
      setRemindersError(null);
      try {
        const data = await notificationService.getReminders();
        const first = Array.isArray(data) ? data[0] : undefined;
        if (!cancelled && first) {
          setReminders({
            emailReminder: first.emailReminder,
            smsReminder: first.smsReminder,
            pushReminder: first.pushReminder,
          });
        }
      } catch (err: unknown) {
        if (!cancelled)
          setRemindersError(
            getSettingsErrorMessage(err, "Could not load reminder preferences.")
          );
      } finally {
        if (!cancelled) setRemindersLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSavePreferences = async () => {
    setPrefsSaving(true);
    try {
      const updated = await notificationService.updatePreferences(prefs);
      setPrefs({
        emailNotification: updated.emailNotification,
        smsNotification: updated.smsNotification,
        pushNotification: updated.pushNotification,
      });
      toast({ title: "Preferences saved" });
    } catch (err: unknown) {
      toast({
        title: "Save failed",
        description: getSettingsErrorMessage(err, "Could not save preferences. Nothing was changed."),
        variant: "destructive",
      });
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleSaveReminders = async () => {
    setRemindersSaving(true);
    try {
      const updated = await notificationService.updateReminders(reminders);
      setReminders({
        emailReminder: updated.emailReminder,
        smsReminder: updated.smsReminder,
        pushReminder: updated.pushReminder,
      });
      toast({ title: "Reminders saved" });
    } catch (err: unknown) {
      toast({
        title: "Save failed",
        description: getSettingsErrorMessage(err, "Could not save reminders. Nothing was changed."),
        variant: "destructive",
      });
    } finally {
      setRemindersSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match",
        variant: "destructive",
      });
      return;
    }
    if (newPassword.length < 8) {
      toast({
        title: "Error",
        description: "New password must be at least 8 characters",
        variant: "destructive",
      });
      return;
    }
    setChangingPassword(true);
    try {
      await authService.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({ title: "Password changed" });
    } catch (err: unknown) {
      toast({
        title: "Password change failed",
        description: getSettingsErrorMessage(err, "Could not change your password."),
        variant: "destructive",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-600">
          Manage your account settings and preferences
        </p>
      </div>

      {/* F19: identity comes from the verified session (GET /auth/me via
          AuthProvider). Name/email are not editable here — profile updates
          need a dedicated endpoint; contact support to change them. */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Account
          </h2>
          <dl className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="font-medium text-gray-500">Name</dt>
              <dd className="mt-1 text-gray-900">{user?.name || "—"}</dd>
            </div>
            <div>
              <dt className="font-medium text-gray-500">Email</dt>
              <dd className="mt-1 text-gray-900">{user?.email || "—"}</dd>
            </div>
            <div>
              <dt className="font-medium text-gray-500">Role</dt>
              <dd className="mt-1 text-gray-900">{user?.role || "—"}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            To update your name or email, contact support — edits here are
            disabled until profile updates are supported.
          </p>
        </div>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Notification preferences
          </h2>
          {prefsLoading ? (
            <div className="flex items-center text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading preferences...
            </div>
          ) : prefsError ? (
            <div className="flex items-center text-sm text-red-600">
              <AlertCircle className="h-4 w-4 mr-2" /> {prefsError}
            </div>
          ) : (
            <div className="space-y-3">
              {(
                [
                  ["emailNotification", "Email notifications"],
                  ["smsNotification", "SMS notifications"],
                  ["pushNotification", "Push notifications"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300"
                    checked={prefs[key]}
                    onChange={(e) =>
                      setPrefs((p) => ({ ...p, [key]: e.target.checked }))
                    }
                  />
                  {label}
                </label>
              ))}
              <Button onClick={handleSavePreferences} disabled={prefsSaving}>
                {prefsSaving ? "Saving..." : "Save preferences"}
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Reminders
          </h2>
          {remindersLoading ? (
            <div className="flex items-center text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading reminders...
            </div>
          ) : remindersError ? (
            <div className="flex items-center text-sm text-red-600">
              <AlertCircle className="h-4 w-4 mr-2" /> {remindersError}
            </div>
          ) : (
            <div className="space-y-3">
              {(
                [
                  ["emailReminder", "Email reminders"],
                  ["smsReminder", "SMS reminders"],
                  ["pushReminder", "Push reminders"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-gray-300"
                    checked={reminders[key]}
                    onChange={(e) =>
                      setReminders((r) => ({ ...r, [key]: e.target.checked }))
                    }
                  />
                  {label}
                </label>
              ))}
              <Button onClick={handleSaveReminders} disabled={remindersSaving}>
                {remindersSaving ? "Saving..." : "Save reminders"}
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Change password
          </h2>
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="current-password">Current password</Label>
              <PasswordInput
                id="current-password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-password">New password</Label>
              <PasswordInput
                id="new-password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <PasswordInput
                id="confirm-password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="h-11"
              />
            </div>
            <Button type="submit" disabled={changingPassword}>
              {changingPassword ? "Changing..." : "Change password"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
