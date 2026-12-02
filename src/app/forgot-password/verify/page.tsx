"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { ArrowLeft } from "lucide-react";
import { useState, Suspense } from "react";
import { useToast } from "@/components/ui/use-toast";
import { authService } from "@/lib/api/auth";

function VerifyCodeContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const router = useRouter();
  const [code, setCode] = useState("");
  const [isResending, setIsResending] = useState(false);
  const { toast } = useToast();

  // F03: no server call here. The single POST /auth/reset-password on the
  // next screen is what validates the OTP — a premature reset call with an
  // empty password is rejected by the server, and resendOtp belongs to the
  // signup flow. The code is kept in tab-scoped sessionStorage (never in
  // the URL) until the final reset request.
  const onContinue = () => {
    if (code.length !== 6 || !email) return;
    try {
      sessionStorage.setItem(
        "surro:pwd-reset",
        JSON.stringify({ email, otp: code })
      );
    } catch {
      // Storage unavailable (private mode) — fall back to query param.
      router.push(
        `/forgot-password/reset?email=${encodeURIComponent(email)}&otp=${encodeURIComponent(code)}`
      );
      return;
    }
    router.push("/forgot-password/reset");
  };

  const resendCode = async () => {
    if (!email || isResending) return;
    setIsResending(true);
    try {
      // F03: resend via the forgot-password endpoint, not the signup
      // resend-otp flow.
      await authService.forgotPassword({ email });
      toast({ title: "Code Resent", description: "Check your email" });
    } catch {
      toast({
        title: "Failed",
        description: "Could not resend code",
        variant: "destructive",
      });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-lg rounded-2xl border-6 border-muted-foreground/5 bg-background shadow-sm p-6 md:p-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight">
            Check Your Email
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Please enter the code we have sent to your email
          </p>
        </div>

        <div className="mt-2 space-y-6">
          <div className="text-center text-sm font-medium">
            {email && <span className="text-foreground">{email}</span>}
          </div>

          <div className="flex w-full justify-center">
            <InputOTP maxLength={6} value={code} onChange={setCode}>
              <InputOTPGroup className="gap-4">
                <InputOTPSlot
                  index={0}
                  className="w-14 h-14 rounded-lg border-2 border-gray-300 text-center text-lg font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <InputOTPSlot
                  index={1}
                  className="w-14 h-14 rounded-lg border-2 border-gray-300 text-center text-lg font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <InputOTPSlot
                  index={2}
                  className="w-14 h-14 rounded-lg border-2 border-gray-300 text-center text-lg font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <InputOTPSlot
                  index={3}
                  className="w-14 h-14 rounded-lg border-2 border-gray-300 text-center text-lg font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <InputOTPSlot
                  index={4}
                  className="w-14 h-14 rounded-lg border-2 border-gray-300 text-center text-lg font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
                <InputOTPSlot
                  index={5}
                  className="w-14 h-14 rounded-lg border-2 border-gray-300 text-center text-lg font-semibold focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
                />
              </InputOTPGroup>
            </InputOTP>
          </div>

          <Button
            onClick={onContinue}
            disabled={code.length !== 6 || !email}
            className="w-full h-12 bg-[#080833] hover:bg-[#080833]/90 text-white"
          >
            Continue
          </Button>

          <div className="text-center text-sm">
            Didn&apos;t receive the email?{" "}
            <button
              type="button"
              onClick={resendCode}
              disabled={!email || isResending}
              className="font-semibold underline-offset-2 hover:underline disabled:opacity-50"
            >
              {isResending ? "Resending..." : "Click to resend"}
            </button>
          </div>

          <Button
            type="button"
            variant="secondary"
            className="w-full h-12 bg-[#EBF4FE]"
            onClick={() => router.push("/login")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Log in
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function VerifyCodePage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VerifyCodeContent />
    </Suspense>
  );
}
