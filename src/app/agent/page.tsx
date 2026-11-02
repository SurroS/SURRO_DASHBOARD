"use client";

import ProtectedRoute from "@/components/ProtectedRoute";
import MainLayout from "@/layouts/MainLayout";
import { Badge } from "@/components/ui/badge";

export default function AgentPage() {
  return (
    <ProtectedRoute>
      <MainLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">Agent</h1>
            <Badge variant="secondary">Unavailable</Badge>
          </div>
          <p className="text-muted-foreground mt-2">
            The agent workspace is not available yet and is not linked from
            navigation.
          </p>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
