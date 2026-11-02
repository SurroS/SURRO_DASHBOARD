"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DollarSign,
  TrendingUp,
  CreditCard,
  AlertTriangle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useRevenue, useRecentTransactions } from "@/hooks/useAnalytics";

const getStatusBadgeClass = (status: string) => {
  switch (status.toUpperCase()) {
    case "SUCCESS":
    case "COMPLETED":
      return "bg-green-100 text-green-800 border-green-200";
    case "PENDING":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "FAILED":
    case "CANCELLED":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

function formatTimestamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

export default function FinanceDashboard() {
  const router = useRouter();
  const { revenue, loading, error } = useRevenue();
  const {
    transactions,
    loading: txLoading,
    error: txError,
  } = useRecentTransactions(5);
  const { total: pendingTotal } = useRecentTransactions(1, "PENDING");
  const { total: failedTotal } = useRecentTransactions(1, "FAILED");

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading dashboard...</span>
      </div>
    );
  }

  if (error || !revenue) {
    return (
      <div className="flex items-center justify-center p-12">
        <AlertCircle className="h-6 w-6 text-red-500" />
        <span className="ml-2 text-red-500">
          {error ?? "Failed to load dashboard"}
        </span>
      </div>
    );
  }

  const latestMonth = [...(revenue.monthlyRevenue ?? [])].pop();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1">Finance Dashboard</h1>
        <p className="text-gray-600">
          Monitor revenue, subscriptions, and financial metrics
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${revenue.totalRevenue.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Successful transactions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Latest Month
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {latestMonth
                ? `$${latestMonth.revenue.toLocaleString()}`
                : "—"}
            </div>
            <p className="text-xs text-muted-foreground">
              {latestMonth ? latestMonth.month : "No revenue data yet"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pending Payments
            </CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingTotal}</div>
            <p className="text-xs text-muted-foreground">Awaiting confirmation</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Avg Transaction
            </CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${Math.round(revenue.avgTransaction).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              Successful average
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Financial Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
                <div>
                  <p className="font-medium">Pending Payments</p>
                  <p className="text-sm text-gray-600">
                    {pendingTotal} transactions
                  </p>
                </div>
              </div>
              <Button size="sm" onClick={() => router.push("/subscriptions")}>
                Review
              </Button>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                <div>
                  <p className="font-medium">Failed Transactions</p>
                  <p className="text-sm text-gray-600">
                    {failedTotal} transactions
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push("/subscriptions")}
              >
                Investigate
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {txLoading ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground text-sm">
                  Loading transactions...
                </span>
              </div>
            ) : txError ? (
              <div className="flex items-center justify-center p-8">
                <AlertCircle className="h-5 w-5 text-red-500" />
                <span className="ml-2 text-red-500 text-sm">{txError}</span>
              </div>
            ) : transactions.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground p-8">
                No transactions yet
              </p>
            ) : (
              <div className="space-y-4">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge
                          variant="secondary"
                          className={getStatusBadgeClass(transaction.status)}
                        >
                          {transaction.status}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {transaction.type}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">
                        {transaction.user?.email ?? transaction.walletId}
                      </p>
                      <p className="text-xs text-gray-500">
                        {transaction.reference ?? transaction.id} •{" "}
                        {formatTimestamp(transaction.createdAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">
                        {transaction.amount.toLocaleString()}{" "}
                        {transaction.currency}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Revenue Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Revenue Overview</CardTitle>
        </CardHeader>
        <CardContent>
          {!revenue.monthlyRevenue || revenue.monthlyRevenue.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground p-8">
              No revenue data yet
            </p>
          ) : (
            <div className="flex items-end gap-2 h-64 pt-4">
              {revenue.monthlyRevenue.map((point) => {
                const max = Math.max(
                  ...revenue.monthlyRevenue.map((p) => p.revenue),
                  1
                );
                return (
                  <div
                    key={point.month}
                    className="flex-1 flex flex-col items-center gap-1"
                    title={`${point.month}: $${point.revenue.toLocaleString()}`}
                  >
                    <span className="text-xs text-muted-foreground">
                      ${point.revenue.toLocaleString()}
                    </span>
                    <div
                      className="w-full bg-primary/80 rounded-t-md"
                      style={{
                        height: `${Math.max(
                          4,
                          (point.revenue / max) * 180
                        )}px`,
                      }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {point.month}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
