"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/lib/auth";
import { authService } from "@/lib/api/auth";
import { notificationService } from "@/lib/api/notifications";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function getInvestorSettingsError(err: unknown, fallback: string): string {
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

const DISPLAY_PREFS_KEY = "surro:investor-display-prefs";

export default function InvestorSettings() {
  const router = useRouter();
  const { toast } = useToast();
  // F24: identity and logout come from the verified session — never
  // hardcoded sample values or hand-rolled storage clearing.
  const { user, logout } = useAuth();
  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [securityData, setSecurityData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [changingPassword, setChangingPassword] = useState(false);

  const [notifications, setNotifications] = useState({
    email: false,
    push: false,
    sms: false,
  });
  const [notifLoading, setNotifLoading] = useState(true);
  const [notifSaving, setNotifSaving] = useState(false);
  const [notifError, setNotifError] = useState<string | null>(null);

  // Display prefs are device-local (no server field exists for them).
  const [display, setDisplay] = useState({
    compactView: false,
    animatedCharts: true,
  });

  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DISPLAY_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<typeof display>;
        setDisplay((prev) => ({
          compactView:
            typeof parsed.compactView === "boolean"
              ? parsed.compactView
              : prev.compactView,
          animatedCharts:
            typeof parsed.animatedCharts === "boolean"
              ? parsed.animatedCharts
              : prev.animatedCharts,
        }));
      }
    } catch {
      // Corrupt local value — keep defaults.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setNotifLoading(true);
      setNotifError(null);
      try {
        const prefs = await notificationService.getPreferences();
        if (!cancelled) {
          setNotifications({
            email: prefs.emailNotification,
            push: prefs.pushNotification,
            sms: prefs.smsNotification,
          });
        }
      } catch (err: unknown) {
        if (!cancelled)
          setNotifError(
            getInvestorSettingsError(err, "Could not load notification preferences.")
          );
      } finally {
        if (!cancelled) setNotifLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const togglePasswordVisibility = (field: keyof typeof showPassword) => {
    setShowPassword((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const handleSecurityChange = (field: string, value: string) => {
    setSecurityData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleDisplayChange = (field: keyof typeof display) => {
    setDisplay((prev) => {
      const next = { ...prev, [field]: !prev[field] };
      try {
        localStorage.setItem(DISPLAY_PREFS_KEY, JSON.stringify(next));
      } catch {
        // Private mode — state still applies for this session.
      }
      return next;
    });
  };

  const handleChangePassword = async () => {
    if (securityData.newPassword !== securityData.confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match",
        variant: "destructive",
      });
      return;
    }
    if (securityData.newPassword.length < 8) {
      toast({
        title: "Error",
        description: "New password must be at least 8 characters",
        variant: "destructive",
      });
      return;
    }
    setChangingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: securityData.currentPassword,
        newPassword: securityData.newPassword,
      });
      setSecurityData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      toast({ title: "Password changed" });
    } catch (err: unknown) {
      toast({
        title: "Password change failed",
        description: getInvestorSettingsError(err, "Could not change your password."),
        variant: "destructive",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleSaveNotifications = async () => {
    setNotifSaving(true);
    try {
      const updated = await notificationService.updatePreferences({
        emailNotification: notifications.email,
        smsNotification: notifications.sms,
        pushNotification: notifications.push,
      });
      setNotifications({
        email: updated.emailNotification,
        push: updated.pushNotification,
        sms: updated.smsNotification,
      });
      toast({ title: "Notifications saved" });
    } catch (err: unknown) {
      toast({
        title: "Save failed",
        description: getInvestorSettingsError(
          err,
          "Could not save notifications. Nothing was changed."
        ),
        variant: "destructive",
      });
    } finally {
      setNotifSaving(false);
    }
  };

  return (
    <div className="container mx-auto px-6 py-8">
      {/* Page Header */}
      <div className="text-center mb-8 relative">
        <h1 className="text-4xl font-bold text-blue-900 mb-2">Settings</h1>
        <p className="text-gray-600">
          Manage your account preferences and security settings
        </p>
        <button
          onClick={() => setShowLogoutModal(true)}
          className="absolute top-0 right-0 text-red-500 hover:text-red-600 flex items-center text-lg font-medium underline decoration-red-500 underline-offset-2"
        >
          Logout
          <Image
            src="/icons/Logout.svg"
            alt="Logout"
            width={20}
            height={20}
            className="ml-1"
          />
        </button>
      </div>

      {/* Settings Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Security Card */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-blue-900">Security</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Current Password */}
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current password</Label>
              <div className="relative">
                <Input
                  id="currentPassword"
                  type={showPassword.current ? "text" : "password"}
                  placeholder="8-digit-password"
                  value={securityData.currentPassword}
                  onChange={(e) =>
                    handleSecurityChange("currentPassword", e.target.value)
                  }
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility("current")}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword.current ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="space-y-2">
              <Label htmlFor="newPassword">New password</Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showPassword.new ? "text" : "password"}
                  placeholder="8-digit-password"
                  value={securityData.newPassword}
                  onChange={(e) =>
                    handleSecurityChange("newPassword", e.target.value)
                  }
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility("new")}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword.new ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showPassword.confirm ? "text" : "password"}
                  placeholder="8-digit-password"
                  value={securityData.confirmPassword}
                  onChange={(e) =>
                    handleSecurityChange("confirmPassword", e.target.value)
                  }
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility("confirm")}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPassword.confirm ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              className="w-full bg-blue-900 hover:bg-blue-800"
              onClick={handleChangePassword}
              disabled={changingPassword}
            >
              {changingPassword ? "Changing password..." : "Change password"}
            </Button>
          </CardContent>
        </Card>

        {/* Profile Card — read-only session identity. There is no profile
            update endpoint, so editable fields that pretend to persist are
            removed rather than faked. */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-blue-900">Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullname">Fullname</Label>
              <Input id="fullname" value={user?.name || "—"} disabled readOnly />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={user?.email || "—"}
                disabled
                readOnly
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Input id="role" value={user?.role || "—"} disabled readOnly />
            </div>

            <p className="text-xs text-muted-foreground">
              To update your profile, contact support.
            </p>
          </CardContent>
        </Card>

        {/* Notifications Card */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-blue-900">Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {notifLoading ? (
              <div className="flex items-center text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading...
              </div>
            ) : notifError ? (
              <div className="flex items-center text-sm text-red-600">
                <AlertCircle className="h-4 w-4 mr-2" /> {notifError}
              </div>
            ) : (
              <>
                {/* Email Notifications */}
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">Email notifications</p>
                    <p className="text-sm text-gray-600">
                      Receive updates via email
                    </p>
                  </div>
                  <Switch
                    checked={notifications.email}
                    onCheckedChange={() =>
                      setNotifications((p) => ({ ...p, email: !p.email }))
                    }
                    className="data-[state=checked]:bg-blue-900"
                  />
                </div>

                {/* Push Notifications */}
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">Push notifications</p>
                    <p className="text-sm text-gray-600">
                      Receive instant notifications
                    </p>
                  </div>
                  <Switch
                    checked={notifications.push}
                    onCheckedChange={() =>
                      setNotifications((p) => ({ ...p, push: !p.push }))
                    }
                    className="data-[state=checked]:bg-blue-900"
                  />
                </div>

                {/* SMS Notifications */}
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">SMS notifications</p>
                    <p className="text-sm text-gray-600">
                      Receive updates via SMS
                    </p>
                  </div>
                  <Switch
                    checked={notifications.sms}
                    onCheckedChange={() =>
                      setNotifications((p) => ({ ...p, sms: !p.sms }))
                    }
                    className="data-[state=checked]:bg-blue-900"
                  />
                </div>

                <Button
                  className="w-full bg-blue-900 hover:bg-blue-800"
                  onClick={handleSaveNotifications}
                  disabled={notifSaving}
                >
                  {notifSaving ? "Saving..." : "Save notifications"}
                </Button>
              </>
            )}
          </CardContent>
        </Card>

        {/* Display Card — device-local only; no server field exists. */}
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-blue-900">Display</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Compact View */}
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="font-medium text-gray-900">Compact view</p>
                <p className="text-sm text-gray-600">
                  Show more data in less space
                </p>
              </div>
              <Switch
                checked={display.compactView}
                onCheckedChange={() => handleDisplayChange("compactView")}
                className="data-[state=checked]:bg-blue-900"
              />
            </div>

            {/* Animated Charts */}
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="font-medium text-gray-900">Animated charts</p>
                <p className="text-sm text-gray-600">Enable chart animations</p>
              </div>
              <Switch
                checked={display.animatedCharts}
                onCheckedChange={() => handleDisplayChange("animatedCharts")}
                className="data-[state=checked]:bg-blue-900"
              />
            </div>

            <p className="text-xs text-muted-foreground">
              Display choices apply to this device only.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Logout Confirmation Modal */}
      <Dialog open={showLogoutModal} onOpenChange={setShowLogoutModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-gray-900">
              Are you sure you want to logout?
            </DialogTitle>
          </DialogHeader>
          <div className="flex justify-center space-x-4 pt-4">
            <Button
              variant="outline"
              onClick={() => setShowLogoutModal(false)}
              className="bg-blue-900 text-white hover:bg-blue-800"
            >
              Back
            </Button>
            <Button
              variant="destructive"
              className="bg-red-600 hover:bg-red-700"
              onClick={() => {
                setShowLogoutModal(false);
                handleLogout();
              }}
            >
              Logout
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
