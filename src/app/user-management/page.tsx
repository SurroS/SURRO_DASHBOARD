"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Search, Loader2, AlertCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { useAdminUsers } from "@/hooks/useAdminUsers";
import type { User } from "@/lib/api/types";
import { getRoleLabel, getUserName, getUserUsername } from "@/lib/userDisplay";

const roleTabs = [
  { value: "all", label: "All Users", apiRole: "" },
  { value: "surrogate", label: "Surrogate", apiRole: "SURROGATE" },
  { value: "parents", label: "Parents", apiRole: "INTENDED_PARENT" },
  { value: "clinics", label: "Clinics", apiRole: "CLINIC" },
  { value: "agents", label: "Agents", apiRole: "AGENT" },
  { value: "lawyers", label: "Lawyers", apiRole: "LAWYER" },
];

const getStatusBadgeClass = (user: User) => {
  if (!user.isApproved) return "bg-orange-100 text-orange-800 border-orange-200";
  if (user.isVerified) return "bg-green-100 text-green-800 border-green-200";
  return "bg-gray-100 text-gray-800 border-gray-200";
};

const getStatusLabel = (user: User) => {
  if (!user.isApproved) return "Pending";
  if (user.isVerified) return "Active";
  return "Inactive";
};

const UserTable = ({
  users,
  loading,
  error,
  selectedIds,
  onToggleSelect,
  onToggleAll,
  allSelected,
  onOpenUser,
}: {
  users: User[];
  loading: boolean;
  error: string | null;
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleAll: () => void;
  allSelected: boolean;
  onOpenUser: (id: string) => void;
}) => (
  <Card>
    <CardContent className="p-0">
      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading users...</span>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center p-12">
          <AlertCircle className="h-6 w-6 text-red-500" />
          <span className="ml-2 text-red-500">{error}</span>
        </div>
      ) : users.length === 0 ? (
        <div className="flex items-center justify-center p-12">
          <span className="text-muted-foreground">No users found</span>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={onToggleAll}
                />
              </TableHead>
              <TableHead>User</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>KYC</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((user) => {
              const username = getUserUsername(user);
              return (
              <TableRow
                key={user.id}
                className="cursor-pointer hover:bg-muted/50"
                tabIndex={0}
                onClick={() => onOpenUser(user.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onOpenUser(user.id);
                  }
                }}
              >
                <TableCell onClick={(event) => event.stopPropagation()}>
                  <Checkbox
                    checked={selectedIds.has(user.id)}
                    onCheckedChange={() => onToggleSelect(user.id)}
                    aria-label={`Select ${getUserName(user)}`}
                  />
                </TableCell>
                <TableCell className="font-medium">
                  <div>{getUserName(user)}</div>
                  {username && (
                    <div className="text-xs font-normal text-muted-foreground">
                      @{username}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <span className="text-primary">
                    {user.email || "N/A"}
                  </span>
                </TableCell>
                <TableCell>{getRoleLabel(user.role)}</TableCell>
                <TableCell>
                  <Badge
                    variant="secondary"
                    className={
                      user.kycStatus === "APPROVED"
                        ? "bg-green-100 text-green-800 border-green-200"
                        : user.kycStatus === "PENDING"
                        ? "bg-orange-100 text-orange-800 border-orange-200"
                        : "bg-gray-100 text-gray-800 border-gray-200"
                    }
                  >
                    {user.kycStatus}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge
                    variant="secondary"
                    className={getStatusBadgeClass(user)}
                  >
                    {getStatusLabel(user)}
                  </Badge>
                </TableCell>
              </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </CardContent>
  </Card>
);

function UserManagementContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");
  const queryParam = (searchParams.get("q") ?? "").trim();
  const initialTab =
    roleTabs.find(
      (tab) =>
        tab.value === roleParam ||
        tab.apiRole.toLowerCase() === roleParam?.toLowerCase()
    )?.value ?? "surrogate";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchInput, setSearchInput] = useState(queryParam);
  const [search, setSearch] = useState(queryParam);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Keep the local search box in sync when a search URL is opened.
  useEffect(() => {
    setSearchInput(queryParam);
    setSearch(queryParam);
  }, [queryParam]);

  // Debounce typing so we issue one server search per pause, not per key.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
      setSelectedIds(new Set());
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const currentTab = roleTabs.find((t) => t.value === activeTab);
  const apiRole = currentTab?.apiRole || "";

  const { users, total, totalPages, loading, error } = useAdminUsers({
    page,
    limit,
    role: apiRole || undefined,
    search: search || undefined,
  });

  useEffect(() => {
    setPage(1);
    setSelectedIds(new Set());
  }, [activeTab]);

  // F22: prune selections that are no longer visible (deleted elsewhere,
  // filtered out, or paged away) so bulk/selection state can't go stale.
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

  const handleToggleAll = useCallback(() => {
    if (selectedIds.size === users.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(users.map((u) => u.id)));
    }
  }, [selectedIds.size, users]);

  const handleOpenUser = useCallback(
    (id: string) => router.push(`/user-management/${id}`),
    [router]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold mb-1">User Management</h1>
          <p className="text-sm text-muted-foreground">
            Click any user row to open their full profile and collected data.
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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-fit grid-cols-6 bg-transparent p-0 h-auto gap-6">
          {roleTabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=inactive]:bg-transparent data-[state=inactive]:text-muted-foreground data-[state=inactive]:shadow-none border-0 rounded-md px-4 py-2"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {roleTabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="mt-6">
            <UserTable
              users={users}
              loading={loading}
              error={error}
              selectedIds={selectedIds}
              onToggleSelect={handleToggleSelect}
              onToggleAll={handleToggleAll}
              allSelected={users.length > 0 && selectedIds.size === users.length}
              onOpenUser={handleOpenUser}
            />
          </TabsContent>
        ))}

        {(
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Showing</span>
              <Select
                value={String(limit)}
                onValueChange={(v) => {
                  setLimit(Number(v));
                  setPage(1);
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
              <span>of {total}</span>
            </div>

            {totalPages > 1 && (
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      size="sm"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page > 1) setPage(page - 1);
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
                        if (page < totalPages) setPage(page + 1);
                      }}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </div>
        )}
      </Tabs>
    </div>
  );
}

export default function UserManagementPage() {
  return (
    <ProtectedRoute>
      <RouteGuard>
        <MainLayout>
          <Suspense fallback={<div className="p-6 text-muted-foreground">Loading users...</div>}>
            <UserManagementContent />
          </Suspense>
        </MainLayout>
      </RouteGuard>
    </ProtectedRoute>
  );
}
