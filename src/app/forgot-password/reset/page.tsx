"use client";

import { useState, Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { authService } from "@/lib/api/auth";

function getResetErrorMessage(err: unknown): string {
  if (err && typeof err === "object" && "response" in err) {
    const message = (
      err as { response?: { data?: { message?: unknown } } }
    ).response?.data?.message;
    if (typeof message === "string" && message.trim()) return message;
    if (Array.isArray(message) && message.length > 0)
      return message.join(", ");
  }
  if (err instanceof Error && err.message.trim()) return err.message;
  return "Could not reset password. Please try again.";
}

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const [stored, setStored] = useState<{ email: string; otp: string } | null>(
    null
  );
  const [isReady, setIsReady] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  // F03: OTP arrives via tab-scoped sessionStorage (verify step), never in
  // a fresh URL. Legacy ?email=&otp= links are still honored as a fallback.
  useEffect(() => {
    let email = "";
    let otp = "";
    try {
      const raw = sessionStorage.getItem("surro:pwd-reset");
      if (raw) {
        const parsed = JSON.parse(raw) as { email?: unknown; otp?: unknown };
        if (typeof parsed.email === "string") email = parsed.email;
        if (typeof parsed.otp === "string") otp = parsed.otp;
      }
    } catch {
      // Ignore malformed storage; fall through to URL params.
    }
    if (!email) email = searchParams.get("email") ?? "";
    if (!otp) otp = searchParams.get("otp") ?? "";
    setStored({ email, otp });
    setIsReady(true);
  }, [searchParams]);

  const email = stored?.email ?? "";
  const otp = stored?.otp ?? "";
  const hasCredentials = email.trim() !== "" && otp.trim() !== "";

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasCredentials) {
      toast({
        title: "Code missing",
        description: "Start again from Forgot password — your reset code expired or was opened in another tab.",
        variant: "destructive",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive",
      });
      return;
    }
    if (newPassword.length < 8) {
      toast({
        title: "Error",
        description: "Password must be at least 8 characters",
        variant: "destructive",
      });
      return;
    }
    setIsLoading(true);
    try {
      // F03: the one and only final POST /auth/reset-password — the server
      // validates the six-digit OTP together with the new password.
      await authService.resetPassword({ email, otp, newPassword });
      try {
        sessionStorage.removeItem("surro:pwd-reset");
      } catch {
        // Non-fatal.
      }
      toast({
        title: "Success",
        description: "Your password has been reset",
      });
      router.push("/forgot-password/success");
    } catch (err: unknown) {
      toast({
        title: "Failed",
        description: getResetErrorMessage(err),
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-lg rounded-2xl border-6 border-muted-foreground/5 bg-background shadow-sm p-6 md:p-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight">
            Set new password
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Must be at least 8 characters
          </p>
        </div>

        {!isReady ? (
          <p className="mt-6 text-center text-sm text-muted-foreground">
            Loading...
          </p>
        ) : !hasCredentials ? (
          <div className="mt-6 space-y-4">
            <p className="text-center text-sm text-muted-foreground">
              Your reset code is missing or expired. Request a new one to
              continue.
            </p>
            <Button
              type="button"
              className="w-full h-12 bg-[#080833] hover:bg-[#080833]/90 text-white"
              onClick={() => router.push("/forgot-password")}
            >
              Back to Forgot password
            </Button>
          </div>
        ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new">New password</Label>
            <div className="relative">
              <Input
                id="new"
                type={showNew ? "text" : "password"}
                placeholder="8-digit-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-12 pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground hover:text-foreground"
              >
                {showNew ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm">Confirm password</Label>
            <div className="relative">
              <Input
                id="confirm"
                type={showConfirm ? "text" : "password"}
                placeholder="8-digit-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-12 pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground hover:text-foreground"
              >
                {showConfirm ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={
              isLoading ||
              !hasCredentials ||
              newPassword.length < 8 ||
              newPassword !== confirmPassword
            }
            className="w-full h-12 bg-[#080833] hover:bg-[#080833]/90 text-white"
          >
            {isLoading ? "Saving..." : "Save password"}
          </Button>
        </form>
        )}
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
