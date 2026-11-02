import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AuditLog } from "@/lib/api/audit";

const AuditLogsModal = ({
  isOpen,
  onClose,
  selectedLog,
}: {
  isOpen: boolean;
  onClose: () => void;
  selectedLog?: AuditLog;
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log Details</DialogTitle>
        </DialogHeader>
        <div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-500">Log ID</p>
                <p className="text-base text-gray-900 font-mono break-all">
                  {selectedLog?.id || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Timestamp</p>
                <p className="text-base text-gray-900">
                  {selectedLog?.timestamp
                    ? new Date(selectedLog.timestamp).toLocaleString()
                    : "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Action</p>
                <p className="text-base text-gray-900">
                  {selectedLog?.action || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Admin Email</p>
                <p className="text-base text-gray-900 break-all">
                  {selectedLog?.adminEmail || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">Admin ID</p>
                <p className="text-base text-gray-900 font-mono break-all">
                  {selectedLog?.adminId || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">
                  Affected User ID
                </p>
                <p className="text-base text-gray-900 font-mono break-all">
                  {selectedLog?.userId || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">IP Address</p>
                <p className="text-base text-gray-900 font-mono">
                  {selectedLog?.ipAddress || "N/A"}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-500">User Agent</p>
                <p className="text-base text-gray-900 break-all">
                  {selectedLog?.userAgent || "N/A"}
                </p>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">Details</p>
              <pre className="text-xs bg-gray-50 border rounded-md p-3 overflow-auto max-h-48">
                {selectedLog?.details
                  ? JSON.stringify(selectedLog.details, null, 2)
                  : "N/A"}
              </pre>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AuditLogsModal;
