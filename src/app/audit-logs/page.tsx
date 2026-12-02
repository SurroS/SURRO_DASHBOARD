"use client";

import DataTable from "@/components/Common/datatable";
import AuditLogsModal from "@/components/dashboards/AuditLogs/AuditLogsModal";
import ProtectedRoute from "@/components/ProtectedRoute";
import RouteGuard from "@/components/RouteGuard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TableCell } from "@/components/ui/table";
import MainLayout from "@/layouts/MainLayout";
import { auditService } from "@/lib/api";
import type { AuditLog } from "@/lib/api/audit";
import { useToast } from "@/components/ui/use-toast";
import {
  ArrowDownToLine,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useState, useEffect, useCallback } from "react";

function getErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "response" in err) {
    const message = (err as { response?: { data?: { message?: unknown } } })
      .response?.data?.message;
    if (typeof message === "string") return message;
    if (Array.isArray(message)) return message.join(", ");
  }
  return fallback;
}

function toCsvCell(value: unknown): string {
  const s =
    value === null || value === undefined
      ? ""
      : typeof value === "object"
        ? JSON.stringify(value)
        : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

export default function AuditLogsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<AuditLog | undefined>(
    undefined
  );
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState("");
  const [userIdFilter, setUserIdFilter] = useState("");
  const [appliedFilters, setAppliedFilters] = useState<{
    action?: string;
    userId?: string;
  }>({});
  const [exporting, setExporting] = useState(false);
  const { toast } = useToast();
  const limit = 20;

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await auditService.getAuditLogs({
        page,
        limit,
        ...appliedFilters,
      });
      setLogs(res.data);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Failed to load audit logs"));
    } finally {
      setLoading(false);
    }
  }, [page, appliedFilters]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const applyFilters = () => {
    setPage(1);
    setAppliedFilters({
      ...(actionFilter.trim() ? { action: actionFilter.trim() } : {}),
      ...(userIdFilter.trim() ? { userId: userIdFilter.trim() } : {}),
    });
  };

  const clearFilters = () => {
    setActionFilter("");
    setUserIdFilter("");
    setPage(1);
    setAppliedFilters({});
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      // Export the full filtered dataset, not just the visible page.
      const res = await auditService.getAuditLogs({
        page: 1,
        limit: Math.max(total, 1),
        ...appliedFilters,
      });
      const header = [
        "id",
        "timestamp",
        "action",
        "adminEmail",
        "adminId",
        "userId",
        "ipAddress",
        "userAgent",
        "details",
      ];
      const rows = res.data.map((log) =>
        [
          log.id,
          log.timestamp,
          log.action,
          log.adminEmail,
          log.adminId,
          log.userId,
          log.ipAddress ?? "",
          log.userAgent ?? "",
          log.details ?? "",
        ]
          .map(toCsvCell)
          .join(",")
      );
      const csv = [header.join(","), ...rows].join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `audit-logs-page-${page}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      toast({
        title: "Export complete",
        description: `${res.data.length} audit log${res.data.length === 1 ? "" : "s"} exported.`,
      });
    } catch (err: unknown) {
      toast({
        title: "Export failed",
        description: getErrorMessage(err, "Failed to export audit logs"),
        variant: "destructive",
      });
    } finally {
      setExporting(false);
    }
  };

  const dataTableHead = [
    "Date/Time",
    "Admin",
    "Action",
    "Affected User",
    "IP Address",
    "Actions",
  ];

  return (
    <ProtectedRoute>
      <RouteGuard>
        <MainLayout>
          <div className="container mx-auto py-6">
            <div className="flex items-center justify-between gap-5">
              <h1 className="text-2xl font-semibold">Audit Logs</h1>
              <Button
                onClick={handleExport}
                disabled={exporting || loading || logs.length === 0}
              >
                {exporting ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <ArrowDownToLine className="h-4 w-4 mr-2" />
                )}
                <div>Export to CSV</div>
              </Button>
            </div>
            <div className="h-5" />
            <div className="flex flex-wrap items-end gap-3 mb-4">
              <div className="space-y-1">
                <label className="text-sm font-medium">Action</label>
                <Input
                  placeholder="e.g. user.approve"
                  value={actionFilter}
                  onChange={(e) => setActionFilter(e.target.value)}
                  className="w-56"
                />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">User ID</label>
                <Input
                  placeholder="Affected user id"
                  value={userIdFilter}
                  onChange={(e) => setUserIdFilter(e.target.value)}
                  className="w-56"
                />
              </div>
              <Button onClick={applyFilters}>Apply</Button>
              <Button variant="outline" onClick={clearFilters}>
                Clear
              </Button>
              <span className="text-sm text-muted-foreground ml-auto">
                {total} log{total === 1 ? "" : "s"}
              </span>
            </div>
            {loading ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="ml-2 text-muted-foreground">
                  Loading audit logs...
                </span>
              </div>
            ) : error ? (
              <div className="flex items-center justify-center p-12">
                <AlertCircle className="h-6 w-6 text-red-500" />
                <span className="ml-2 text-red-500">{error}</span>
              </div>
            ) : (
              <>
                <DataTable
                  datatableBody={logs}
                  datatableHeads={dataTableHead}
                  emptyComponent={
                    <span className="text-gray-500 text-sm font-bold">
                      No data available
                    </span>
                  }
                  renderRow={(item) => (
                    <>
                      <TableCell>
                        {new Date(item.timestamp).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="font-semibold text-md">
                            {item.adminEmail}
                          </p>
                          <p className="text-xs font-light text-gray-600 font-mono">
                            {item.adminId}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="font-semibold text-md">{item.action}</p>
                      </TableCell>
                      <TableCell>
                        <p className="text-gray-600 font-mono text-xs">
                          {item.userId}
                        </p>
                      </TableCell>
                      <TableCell>{item.ipAddress || "—"}</TableCell>
                      <TableCell>
                        <button
                          className="underline"
                          onClick={() => {
                            setIsModalOpen(true);
                            setSelectedRow(item);
                          }}
                        >
                          View
                        </button>
                      </TableCell>
                    </>
                  )}
                />
                <div className="flex items-center justify-between mt-4">
                  <span className="text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Prev
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </>
            )}
            <AuditLogsModal
              isOpen={isModalOpen}
              selectedLog={selectedRow}
              onClose={() => {
                setIsModalOpen(false);
                setSelectedRow(undefined);
              }}
            />
          </div>
        </MainLayout>
      </RouteGuard>
    </ProtectedRoute>
  );
}
