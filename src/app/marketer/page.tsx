"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import MainLayout from "@/layouts/MainLayout";
import { Badge } from "@/components/ui/badge";

export default function MarketerPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">Marketer</h1>
            <Badge variant="secondary">Unavailable</Badge>
          </div>
          <p className="text-muted-foreground mt-2">
            The marketer workspace is not available yet. Campaign work lives
            under Referrals and Notifications.
          </p>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
