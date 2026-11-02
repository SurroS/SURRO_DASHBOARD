"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import MainLayout from "@/layouts/MainLayout";
import { Badge } from "@/components/ui/badge";

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">Profile</h1>
            <Badge variant="secondary">Unavailable</Badge>
          </div>
          <p className="text-muted-foreground mt-2">
            Profile management is not available yet. Your account details are
            shown under Settings.
          </p>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
