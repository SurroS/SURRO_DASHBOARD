"use client";

import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, ChevronDown } from "lucide-react";
import GlobalSearch from "@/components/Header/GlobalSearch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getNotificationMessage,
  isNotificationRead,
  notificationService,
  type Notification,
} from "@/lib/api/notifications";
import { subscribeRealtime } from "@/lib/realtime";

function notificationTarget(n: Notification): string {
  const data = (n.data ?? {}) as Record<string, unknown>;
  if (data.kind === "report" || data.kind === "moderation") {
    return "/user-management/flagged-accounts";
  }
  if (typeof data.ticketId === "string") {
    return `/tickets?ticket=${data.ticketId}`;
  }
  return "/notifications";
}

export default function Header() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const loadNotifications = useCallback(async () => {
    try {
      const all = await notificationService.getAll();
      setNotifications(Array.isArray(all) ? all : []);
    } catch {
      // Notifications are best-effort; the bell simply stays empty.
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadNotifications();
    return subscribeRealtime(
      ["notification", "report_update", "moderation_update", "ticket_update"],
      () => {
        void loadNotifications();
      }
    );
  }, [user, loadNotifications]);

  const unread = notifications.filter((n) => !isNotificationRead(n));
  const recent = notifications.slice(0, 6);

  const handleNotificationClick = async (notification: Notification) => {
    if (!isNotificationRead(notification)) {
      try {
        await notificationService.markAsRead(notification.id);
        setNotifications((current) =>
          current.map((item) =>
            item.id === notification.id ? { ...item, isRead: true, read: true } : item
          )
        );
      } catch {
        // Navigation should still work if marking the notification fails.
      }
    }
    router.push(notificationTarget(notification));
  };

  const handleMarkAllRead = async () => {
    if (unread.length === 0) return;
    try {
      await notificationService.markAllAsRead();
      setNotifications((current) =>
        current.map((notification) => ({ ...notification, isRead: true, read: true }))
      );
    } catch {
      // Keep the unread badge when the server update fails.
    }
  };

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  return (
    <header className="h-16 bg-card flex items-center justify-between px-6">
      <div className="flex-1 max-w-md">
        <GlobalSearch />
      </div>

      <div className="flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={`Notifications${unread.length ? ` (${unread.length} unread)` : ""}`}
            >
              <Bell className="h-5 w-5" />
              {unread.length > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 min-w-5 w-auto px-1 p-0 flex items-center justify-center text-[10px] leading-none bg-primary">
                  {unread.length > 99 ? "99+" : unread.length}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
           <DropdownMenuContent align="end" className="w-80">
            <div className="flex items-center justify-between px-2 py-1.5">
              <DropdownMenuLabel className="p-0">Notifications</DropdownMenuLabel>
              {unread.length > 0 && (
                <button
                  type="button"
                  className="text-xs text-primary hover:underline"
                  onClick={() => void handleMarkAllRead()}
                >
                  Mark all read
                </button>
              )}
            </div>
            <DropdownMenuSeparator />
            {recent.length === 0 ? (
              <div className="px-2 py-3 text-sm text-muted-foreground">
                No notifications yet
              </div>
            ) : (
              recent.map((n) => (
                <DropdownMenuItem
                  key={n.id}
                  className="flex flex-col items-start gap-0.5"
                  onClick={() => void handleNotificationClick(n)}
                >
                  <span className="text-sm font-medium">
                    {isNotificationRead(n) ? n.title : `• ${n.title}`}
                  </span>
                  <span className="text-xs text-muted-foreground line-clamp-2">
                    {getNotificationMessage(n)}
                  </span>
                </DropdownMenuItem>
              ))
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/notifications")}>
              View all notifications
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 outline-none">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-primary-foreground text-sm font-medium">
                  {user?.name?.charAt(0).toUpperCase() || "U"}
                </span>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/profile")}>
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/settings")}>
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-red-600">
              Logout
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
