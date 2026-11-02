"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import ProtectedRoute from "@/components/ProtectedRoute";
import RouteGuard from "@/components/RouteGuard";
import MainLayout from "@/layouts/MainLayout";
import { adminService } from "@/lib/api";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AddInvestorContent() {
  const router = useRouter();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<{
    email: string;
    temporaryPassword?: string;
  } | null>(null);

  const passwordInvalid = password.length > 0 && password.length < 8;
  const valid =
    name.trim().length >= 2 && EMAIL_RE.test(email.trim()) && !passwordInvalid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    try {
      const res = await adminService.createInvestor({
        name: name.trim(),
        email: email.trim(),
        password: password || undefined,
      });
      setCreated({
        email: res.user.email ?? email.trim(),
        temporaryPassword: res.temporaryPassword,
      });
      toast({ title: "Investor added" });
    } catch (err) {
      const msg = (
        err as { response?: { data?: { message?: string | string[] } } }
      )?.response?.data?.message;
      toast({
        title: "Could not add investor",
        description: Array.isArray(msg)
          ? msg.join(", ")
          : (msg ?? "Please try again."),
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (created) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Investor account created</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm">
              <span className="text-muted-foreground">Login email: </span>
              {created.email}
            </p>
            {created.temporaryPassword ? (
              <div className="space-y-2 rounded-md border border-orange-200 bg-orange-50 p-3">
                <p className="text-sm font-medium text-orange-900">
                  Temporary password (shown only once)
                </p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 rounded bg-white px-2 py-1 text-sm">
                    {created.temporaryPassword}
                  </code>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        created.temporaryPassword ?? "",
                      );
                      toast({ title: "Copied" });
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-orange-900">
                  Share it securely and ask the investor to change it in
                  Settings after signing in.
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                They can sign in with the password you set.
              </p>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setCreated(null);
                  setName("");
                  setEmail("");
                  setPassword("");
                }}
              >
                Add another
              </Button>
              <Button onClick={() => router.push("/dashboard")}>
                Back to dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Add Investor</h1>
        <p className="text-sm text-muted-foreground">
          Creates an investor login with view-only access to the investor
          dashboard.
        </p>
      </div>
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="inv-name">Full name</Label>
              <Input
                id="inv-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Investor"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inv-email">Email</Label>
              <Input
                id="inv-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="investor@example.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="inv-password">Password (optional)</Label>
              <PasswordInput
                id="inv-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Leave empty to generate one"
              />
              {passwordInvalid && (
                <p className="text-xs text-red-600">
                  Use at least 8 characters.
                </p>
              )}
            </div>
            <Button type="submit" disabled={!valid || saving}>
              {saving ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <UserPlus className="mr-2 h-4 w-4" />
              )}
              Add investor
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AddInvestorPage() {
  return (
    <ProtectedRoute>
      <RouteGuard>
        <MainLayout>
          <AddInvestorContent />
        </MainLayout>
      </RouteGuard>
    </ProtectedRoute>
  );
}
