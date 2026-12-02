"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import ProtectedRoute from "@/components/ProtectedRoute";
import RouteGuard from "@/components/RouteGuard";
import MainLayout from "@/layouts/MainLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/use-toast";
import {
  ticketService,
  type Ticket,
  type TicketStatus,
} from "@/lib/api/tickets";
import { subscribeRealtime } from "@/lib/realtime";

const POLL_MS = 60000;
const STATUSES: TicketStatus[] = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];

const statusStyle: Record<TicketStatus, string> = {
  OPEN: "bg-orange-100 text-orange-800 border-orange-200",
  IN_PROGRESS: "bg-blue-100 text-blue-800 border-blue-200",
  RESOLVED: "bg-green-100 text-green-800 border-green-200",
  CLOSED: "bg-gray-100 text-gray-700 border-gray-200",
};

function formatTime(value: string) {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const SLA_MS = 3 * 60 * 60 * 1000;

// Unread = user messages staff haven't opened yet.
function unreadCount(t: Ticket) {
  return (t.replies ?? []).filter((r) => r.authorId === t.userId && !r.readAt)
    .length;
}

// The user is owed a reply when the latest message is theirs (or none from staff).
function slaState(t: Ticket): { label: string; overdue: boolean } | null {
  if (t.status === "RESOLVED" || t.status === "CLOSED") return null;
  const replies = t.replies ?? [];
  const last = replies[replies.length - 1];
  if (last && last.authorId !== t.userId) return null;
  const since = new Date(last?.createdAt ?? t.createdAt).getTime();
  const left = since + SLA_MS - Date.now();
  if (left <= 0) return { label: "Overdue", overdue: true };
  const mins = Math.ceil(left / 60000);
  return {
    label: mins >= 60 ? `Due in ${Math.floor(mins / 60)}h ${mins % 60}m` : `Due in ${mins}m`,
    overdue: false,
  };
}

function TicketsInbox() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(
    searchParams.get("ticket")
  );
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [threadLoading, setThreadLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadList = useCallback(async () => {
    try {
      const res = await ticketService.getTickets({ limit: 50 });
      setTickets(res.data);
    } catch {
      // keep the last known list on transient failures
    } finally {
      setListLoading(false);
    }
  }, []);

  const loadThread = useCallback(async (id: string, quiet = false) => {
    if (!quiet) setThreadLoading(true);
    try {
      setSelected(await ticketService.getTicket(id));
    } catch {
      if (!quiet) setSelected(null);
    } finally {
      setThreadLoading(false);
    }
  }, []);

  useEffect(() => {
    loadList();
    const timer = setInterval(loadList, POLL_MS);
    return () => clearInterval(timer);
  }, [loadList]);

  // Live updates; polling above is only a fallback.
  const selectedRef = useRef<string | null>(selectedId);
  selectedRef.current = selectedId;
  useEffect(() => {
    return subscribeRealtime(["ticket_update", "new_message"], () => {
      loadList();
      if (selectedRef.current) loadThread(selectedRef.current, true);
    });
  }, [loadList, loadThread]);

  useEffect(() => {
    if (!selectedId) return;
    loadThread(selectedId);
    const timer = setInterval(() => loadThread(selectedId, true), POLL_MS);
    return () => clearInterval(timer);
  }, [selectedId, loadThread]);

  const replyCount = selected?.replies?.length ?? 0;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [replyCount, selected?.id]);

  const handleSend = async () => {
    const text = reply.trim();
    if (!selected || !text || sending) return;
    setSending(true);
    try {
      await ticketService.replyToTicket(selected.id, text);
      setReply("");
      await Promise.all([loadThread(selected.id, true), loadList()]);
    } catch {
      toast({
        title: "Could not send reply",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const handleStatus = async (status: TicketStatus) => {
    if (!selected) return;
    try {
      await ticketService.updateTicket(selected.id, { status });
      await Promise.all([loadThread(selected.id, true), loadList()]);
    } catch {
      toast({
        title: "Could not update status",
        variant: "destructive",
      });
    }
  };

  const ownerLabel = (t: Ticket) => t.user?.email ?? "User";

  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-semibold">Support Tickets</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Two-way conversations with users. Replies notify the other side.
      </p>

      <div className="mt-4 grid min-h-[560px] gap-4 lg:grid-cols-[340px_1fr]">
        <div className="overflow-y-auto rounded-lg border bg-white lg:max-h-[70vh]">
          {listLoading ? (
            <div className="flex items-center justify-center p-8 text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading...
            </div>
          ) : tickets.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No tickets yet.
            </p>
          ) : (
            tickets.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full border-b p-3 text-left transition-colors hover:bg-muted/50 ${
                  selectedId === t.id ? "bg-muted" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`truncate text-sm ${
                      unreadCount(t) > 0 ? "font-bold" : "font-medium"
                    }`}
                  >
                    {t.subject}
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    {unreadCount(t) > 0 && (
                      <span
                        aria-label={`${unreadCount(t)} unread`}
                        className="rounded-full bg-red-600 px-1.5 text-[10px] font-semibold text-white"
                      >
                        {unreadCount(t)}
                      </span>
                    )}
                    <Badge variant="secondary" className={statusStyle[t.status]}>
                      {t.status.replace("_", " ")}
                    </Badge>
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {ownerLabel(t)} · {formatTime(t.updatedAt)}
                  {t.escalatedAt && (
                    <span className="font-semibold text-red-600">
                      {" · Escalated"}
                    </span>
                  )}
                  {slaState(t) && (
                    <span
                      className={
                        slaState(t)!.overdue
                          ? " font-semibold text-red-600"
                          : " text-orange-600"
                      }
                    >
                      {" · "}
                      {slaState(t)!.label}
                    </span>
                  )}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="flex flex-col rounded-lg border bg-white lg:max-h-[70vh]">
          {!selectedId ? (
            <p className="m-auto p-8 text-sm text-muted-foreground">
              Select a ticket to view the conversation.
            </p>
          ) : threadLoading && !selected ? (
            <div className="m-auto flex items-center p-8 text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading...
            </div>
          ) : !selected ? (
            <p className="m-auto p-8 text-sm text-red-600">
              Could not load this ticket.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4">
                <div className="min-w-0">
                  <h2 className="truncate font-semibold">{selected.subject}</h2>
                  <p className="text-xs text-muted-foreground">
                    {ownerLabel(selected)}
                  </p>
                </div>
                <select
                  aria-label="Ticket status"
                  value={selected.status}
                  onChange={(e) => handleStatus(e.target.value as TicketStatus)}
                  className="rounded-md border px-2 py-1 text-sm"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s.replace("_", " ")}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {!selected.replies?.some(
                  (r) => r.message === selected.description
                ) && (
                  <Bubble
                    mine={false}
                    text={selected.description}
                    meta={`${ownerLabel(selected)} · ${formatTime(selected.createdAt)}`}
                  />
                )}
                {selected.replies?.map((r) => (
                  <Bubble
                    key={r.id}
                    mine={r.authorId !== selected.userId}
                    text={r.message}
                    meta={`${
                      r.authorId === selected.userId
                        ? ownerLabel(selected)
                        : (r.author?.email ?? "Staff")
                    } · ${formatTime(r.createdAt)}${
                      r.authorId !== selected.userId
                        ? r.readAt
                          ? " · Seen"
                          : " · Delivered"
                        : ""
                    }`}
                  />
                ))}
                <div ref={bottomRef} />
              </div>

              <div className="flex items-end gap-2 border-t p-3">
                <Textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  rows={2}
                  placeholder="Write a reply... (Ctrl+Enter to send)"
                  aria-label="Reply"
                />
                <Button
                  onClick={handleSend}
                  disabled={sending || !reply.trim()}
                  aria-label="Send reply"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Bubble({
  mine,
  text,
  meta,
}: {
  mine: boolean;
  text: string;
  meta: string;
}) {
  return (
    <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
          mine ? "bg-primary text-primary-foreground" : "bg-muted"
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{text}</p>
        <p
          className={`mt-1 text-[11px] ${
            mine ? "text-primary-foreground/70" : "text-muted-foreground"
          }`}
        >
          {meta}
        </p>
      </div>
    </div>
  );
}

export default function TicketsPage() {
  return (
    <ProtectedRoute>
      <RouteGuard>
        <MainLayout>
          <Suspense fallback={null}>
            <TicketsInbox />
          </Suspense>
        </MainLayout>
      </RouteGuard>
    </ProtectedRoute>
  );
}
