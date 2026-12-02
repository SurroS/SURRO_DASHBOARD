"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Loader2, AlertCircle, Search } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import ProtectedRoute from "@/components/ProtectedRoute";
import RouteGuard from "@/components/RouteGuard";
import MainLayout from "@/layouts/MainLayout";
import { useAdminUsers, useUserActions } from "@/hooks/useAdminUsers";
import { useToast } from "@/components/ui/use-toast";
import type { User } from "@/lib/api/types";
import { getUserName } from "@/lib/userDisplay";

const getStatusBadgeClass = (user: User) => {
  if (user.kycStatus === "PENDING") return "bg-blue-100 text-blue-800 border-blue-200";
  if (user.kycStatus === "APPROVED") return "bg-green-100 text-green-800 border-green-200";
  if (user.kycStatus === "REJECTED") return "bg-red-100 text-red-800 border-red-200";
  return "bg-orange-100 text-orange-800 border-orange-200";
};

const getStatusLabel = (user: User) => {
  if (user.kycStatus !== "NOT_STARTED") return user.kycStatus;
  return "Pending";
};

export default function ApprovalsPage() {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkRunning, setIsBulkRunning] = useState(false);
  // F09: server-side pagination instead of a fixed first-50 window.
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
      setSelectedIds(new Set());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { users, total, totalPages, loading, error, refetch } = useAdminUsers({
    isApproved: false,
    page,
    limit,
    search: search || undefined,
  });

  const { approveUser } = useUserActions();

  // Drop ids that are no longer in the pending list (approved elsewhere,
  // filtered out, or refetched away) so bulk actions can't target them.
  useEffect(() => {
    if (selectedIds.size === 0) return;
    const visible = new Set(users.map((u) => u.id));
    let changed = false;
    const next = new Set<string>();
    selectedIds.forEach((id) => {
      if (visible.has(id)) next.add(id);
      else changed = true;
    });
    if (changed) setSelectedIds(next);
  }, [users, selectedIds]);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // F09: report truthful per-row results. Failures stay selected for retry;
  // the button is disabled while running to prevent duplicate submits.
  const handleBulkApprove = async () => {
    if (selectedIds.size === 0 || isBulkRunning) return;
    const ids = Array.from(selectedIds);
    setIsBulkRunning(true);
    let succeeded = 0;
    const failed: string[] = [];
    for (const id of ids) {
      const ok = await approveUser(id);
      if (ok) succeeded += 1;
      else failed.push(id);
    }
    setIsBulkRunning(false);
    if (failed.length === 0) {
      toast({
        title: "Bulk Approval",
        description: `${succeeded} user${succeeded === 1 ? "" : "s"} approved`,
      });
      setSelectedIds(new Set());
    } else if (succeeded === 0) {
      toast({
        title: "Bulk approval failed",
        description: `${failed.length} user${failed.length === 1 ? "" : "s"} could not be approved. They remain selected for retry.`,
        variant: "destructive",
      });
      setSelectedIds(new Set(failed));
    } else {
      toast({
        title: "Bulk approval partially completed",
        description: `${succeeded} approved, ${failed.length} failed. Failed rows remain selected.`,
        variant: "destructive",
      });
      setSelectedIds(new Set(failed));
    }
    refetch();
  };

  return (
    <ProtectedRoute>
      <RouteGuard>
        <MainLayout>
          <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <h1 className="text-2xl font-bold mb-1">
                  Manual Account Approvals
                </h1>
                <p className="text-gray-600">
                  Review and approve pending account applications
                </p>
              </div>
              <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search by name, username or email..."
                  className="pl-10"
                />
              </div>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Pending Approvals</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {loading ? (
                  <div className="flex items-center justify-center p-12">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                    <span className="ml-2 text-muted-foreground">Loading pending approvals...</span>
                  </div>
                ) : error ? (
                  <div className="flex items-center justify-center p-12">
                    <AlertCircle className="h-6 w-6 text-red-500" />
                    <span className="ml-2 text-red-500">{error}</span>
                  </div>
                ) : users.length === 0 ? (
                  <div className="flex items-center justify-center p-12">
                    <span className="text-muted-foreground">No pending approvals</span>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox
                            checked={selectedIds.size === users.length && users.length > 0}
                            onCheckedChange={() => {
                              if (selectedIds.size === users.length) {
                                setSelectedIds(new Set());
                              } else {
                                setSelectedIds(new Set(users.map((u) => u.id)));
                              }
                            }}
                          />
                        </TableHead>
                        <TableHead>User</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Joined</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>KYC</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map((user) => (
                        <TableRow
                          key={user.id}
                          className="cursor-pointer hover:bg-muted/50"
                          tabIndex={0}
                          onClick={() =>
                            router.push(`/user-management/${user.id}`)
                          }
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              router.push(`/user-management/${user.id}`);
                            }
                          }}
                        >
                          <TableCell
                            onClick={(event) => event.stopPropagation()}
                          >
                            <Checkbox
                              checked={selectedIds.has(user.id)}
                              onCheckedChange={() => handleToggleSelect(user.id)}
                            />
                          </TableCell>
                          <TableCell className="font-medium">
                            {getUserName(user)}
                          </TableCell>
                          <TableCell>
                            <span className="text-primary hover:underline cursor-pointer">
                              {user.email || "N/A"}
                            </span>
                          </TableCell>
                          <TableCell>{user.role.replace("_", " ")}</TableCell>
                          <TableCell>
                            {new Date(user.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className={getStatusBadgeClass(user)}
                            >
                              {getStatusLabel(user)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                user.kycStatus === "APPROVED"
                                  ? "bg-green-50 text-green-700 border-green-200"
                                  : "bg-gray-50 text-gray-600 border-gray-200"
                              }
                            >
                              {user.kycStatus}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <div className="flex flex-col gap-4 md:flex-row md:justify-between md:items-center">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span>Showing</span>
                <Select
                  value={String(limit)}
                  onValueChange={(v) => {
                    setLimit(Number(v));
                    setPage(1);
                    setSelectedIds(new Set());
                  }}
                >
                  <SelectTrigger className="h-8 w-16">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
                <span>
                  {users.length} of {total} pending approval{total === 1 ? "" : "s"}
                </span>
              </div>
              <div className="flex gap-2 items-center">
                {totalPages > 1 && (
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          size="sm"
                          onClick={(e) => {
                            e.preventDefault();
                            if (page > 1) {
                              setPage(page - 1);
                              setSelectedIds(new Set());
                            }
                          }}
                        />
                      </PaginationItem>
                      {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(
                        (p) => (
                          <PaginationItem key={p}>
                            <PaginationLink
                              href="#"
                              isActive={p === page}
                              size="sm"
                              onClick={(e) => {
                                e.preventDefault();
                                setPage(p);
                                setSelectedIds(new Set());
                              }}
                            >
                              {p}
                            </PaginationLink>
                          </PaginationItem>
                        )
                      )}
                      <PaginationItem>
                        <PaginationNext
                          href="#"
                          size="sm"
                          onClick={(e) => {
                            e.preventDefault();
                            if (page < totalPages) {
                              setPage(page + 1);
                              setSelectedIds(new Set());
                            }
                          }}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                )}
                <Button
                  variant="outline"
                  disabled={selectedIds.size === 0 || isBulkRunning}
                  onClick={handleBulkApprove}
                >
                  {isBulkRunning
                    ? "Approving..."
                    : `Bulk Approve (${selectedIds.size})`}
                </Button>
              </div>
            </div>
          </div>
        </MainLayout>
      </RouteGuard>
    </ProtectedRoute>
  );
}
